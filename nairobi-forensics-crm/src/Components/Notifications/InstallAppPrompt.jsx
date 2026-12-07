// src/Components/Notifications/InstallAppPrompt.jsx
import { useState, useEffect } from 'react';
import { FaDownload, FaTimes, FaMobileAlt, FaSpinner } from 'react-icons/fa';
import { useNotifications } from '../../context/NotificationContext';
import { useAuth } from '../../context/AuthContext';
import './InstallAppPrompt.css';

const InstallAppPrompt = () => {
    const [show, setShow] = useState(false);
    const [deferredPrompt, setDeferredPrompt] = useState(null);
    const isIOS =
        (/iPad|iPhone|iPod/.test(navigator.userAgent) ||
            (navigator.platform === 'MacIntel' && navigator.maxTouchPoints > 1)) &&
        !window.MSStream;
    const [isInstalled, setIsInstalled] = useState(
        () =>
            window.matchMedia('(display-mode: standalone)').matches ||
            window.navigator.standalone === true
    );
    const [installing, setInstalling] = useState(false);
    const { showToast } = useNotifications();
    const { isAuthenticated } = useAuth();

    useEffect(() => {
        let promptTimer = null;

        // Check if already installed (running as standalone PWA)
        const standalone =
            window.matchMedia('(display-mode: standalone)').matches ||
            window.navigator.standalone === true;
        if (standalone) return;

        // Check if dismissed recently (only 3 days)
        const dismissed = localStorage.getItem('install_prompt_dismissed_v4');
        const recentlyDismissed = dismissed && (Date.now() - Number(dismissed)) < 3 * 24 * 60 * 60 * 1000;

        // Listen for the native install prompt event
        const beforeInstallHandler = (e) => {
            console.log(' beforeinstallprompt fired! App is installable.');
            e.preventDefault(); // Prevent Chrome's mini-infobar
            setDeferredPrompt(e);
        };
        window.addEventListener('beforeinstallprompt', beforeInstallHandler);

        // Detect successful install
        const installedHandler = () => {
            console.log('App installed successfully');
            setIsInstalled(true);
            setShow(false);
            setDeferredPrompt(null);
            showToast({
                type: 'ui_success',
                title: 'App installed',
                message: 'Nairobi Forensics CRM is installed on this device.'
            });
        };
        window.addEventListener('appinstalled', installedHandler);

        // Show manual installation instructions when the browser has no native prompt.
        if (isAuthenticated && !recentlyDismissed) {
            promptTimer = window.setTimeout(() => setShow(true), 3000);
        }

        return () => {
            if (promptTimer) {
                window.clearTimeout(promptTimer);
            }
            window.removeEventListener('beforeinstallprompt', beforeInstallHandler);
            window.removeEventListener('appinstalled', installedHandler);
        };
    }, [isAuthenticated, showToast]);

    const handleInstallClick = async () => {
        // iOS: no native prompt — show native OS instructions
        if (isIOS) {
            setShow(false);
            showToast({
                type: 'ui_info',
                title: 'Install on iPhone or iPad',
                message: 'Tap Share, choose “Add to Home Screen”, then tap Add.'
            });
            return;
        }

        // Have the native prompt — trigger it
        if (deferredPrompt) {
            try {
                setInstalling(true);
                deferredPrompt.prompt();
                const { outcome } = await deferredPrompt.userChoice;
                console.log('Install choice:', outcome);

                if (outcome === 'accepted') {
                    setIsInstalled(true);
                    setShow(false);
                } else {
                    // User declined — allow retry later
                    setShow(false);
                }
            } catch (err) {
                console.error('Install error:', err);
                showToast({
                    type: 'ui_error',
                    title: 'Install failed',
                    message: err.message || 'The app could not be installed. Please try again.'
                });
            } finally {
                setInstalling(false);
                setDeferredPrompt(null);
            }
            return;
        }

        setShow(false);
        showToast({
            type: 'ui_info',
            title: 'Install from your browser menu',
            message: 'Open the browser menu and choose “Install app” or “Add to Home Screen”.'
        });
    };

    const handleDismiss = () => {
        localStorage.setItem('install_prompt_dismissed_v4', Date.now());
        setShow(false);
    };

    if (!show || isInstalled || !isAuthenticated) return null;

    return (
        <div className="nf-install-card">
            <div className="nf-install-inner">
                <button
                    className="nf-install-x"
                    onClick={handleDismiss}
                    aria-label="Dismiss"
                >
                    <FaTimes />
                </button>

                <div className="nf-install-row">
                    <div className="nf-install-icon">
                        <FaMobileAlt />
                    </div>
                    <div className="nf-install-body">
                        <h4>Install the app</h4>
                        <p>
                            {isIOS
                                ? 'Tap Share, choose “Add to Home Screen”, then tap Add.'
                                : deferredPrompt
                                    ? 'Get faster access and instant notifications.'
                                    : 'Open your browser menu to install or add this app to your home screen.'}
                        </p>
                    </div>
                </div>

                <div className="nf-install-buttons">
                    <button
                        className="nf-install-btn-ghost"
                        onClick={handleDismiss}
                        disabled={installing}
                    >
                        Not now
                    </button>
                    <button
                        className="nf-install-btn-solid"
                        onClick={handleInstallClick}
                        disabled={installing}
                    >
                        {installing ? (
                            <>
                                <FaSpinner className="spin" /> Installing...
                            </>
                        ) : (
                            <>
                                <FaDownload /> Install
                            </>
                        )}
                    </button>
                </div>
            </div>
        </div>
    );
};

export default InstallAppPrompt;