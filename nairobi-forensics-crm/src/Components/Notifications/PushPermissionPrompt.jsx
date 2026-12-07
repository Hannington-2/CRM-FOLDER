// src/Components/Notifications/PushPermissionPrompt.jsx
import { useState, useEffect } from 'react';
import { FaBell, FaTimes, FaCheck } from 'react-icons/fa';
import {
    getPermissionState,
    isPushSupported,
    requestNotificationPermission,
    subscribeToPush
} from '../../utils/pushNotifications';
import { useNotifications } from '../../context/NotificationContext';
import './PushPermissionPrompt.css';

const PushPermissionPrompt = () => {
    const [show, setShow] = useState(false);
    const [loading, setLoading] = useState(false);
    const [done, setDone] = useState(false);
    const [error, setError] = useState('');
    const { showToast } = useNotifications();

    useEffect(() => {
        let promptTimer = null;
        let cancelled = false;

        const permission = getPermissionState();
        const dismissed = localStorage.getItem('push_prompt_dismissed_v7');

        console.log(' Initial permission:', permission);

        // Denied (browser blocked) → don't show anything
        // (the user must reset in browser settings themselves)
        if (!isPushSupported() || permission === 'denied') return;

        const schedulePrompt = () => {
            if (dismissed || cancelled) return;
            promptTimer = window.setTimeout(() => setShow(true), 3000);
        };

        if (permission === 'granted') {
            navigator.serviceWorker.getRegistration()
                .then(registration => registration?.pushManager.getSubscription() ?? null)
                .then(subscription => {
                    if (!subscription) schedulePrompt();
                })
                .catch(err => {
                    console.error('Could not check the push subscription:', err);
                    schedulePrompt();
                });
        } else {
            schedulePrompt();
        }

        return () => {
            cancelled = true;
            if (promptTimer) {
                window.clearTimeout(promptTimer);
            }
        };
    }, []);

    const handleEnable = async () => {
        setLoading(true);
        setError('');

        try {
            // 1. Ask the browser — this shows the native Allow/Block dialog
            console.log(' Requesting permission — browser dialog should appear...');
            const permission = await requestNotificationPermission();
            console.log(' Result:', permission);

            if (permission === 'granted') {
                // 2. Browser said yes — subscribe + save to backend
                await subscribeToPush();
                setDone(true);
                showToast({
                    type: 'ui_success',
                    title: 'Notifications enabled',
                    message: 'Push notifications are active on this device.'
                });
                setTimeout(() => setShow(false), 2500);
            } else {
                // User clicked Block or closed the dialog — just close quietly
                setShow(false);
                localStorage.setItem('push_prompt_dismissed_v7', Date.now());
            }
        } catch (err) {
            console.error(' Enable failed:', err);
            setError(err.message || 'Something went wrong. Please try again.');
        } finally {
            setLoading(false);
        }
    };

    const handleDismiss = () => {
        localStorage.setItem('push_prompt_dismissed_v7', Date.now());
        setShow(false);
    };

    if (!show) return null;

    return (
        <div className="nf-push-card">
            <div className="nf-push-inner">

                {done ? (
                    /* ===== SUCCESS ===== */
                    <div className="nf-push-row">
                        <div className="nf-push-icon nf-push-icon-success">
                            <FaCheck />
                        </div>
                        <div className="nf-push-body">
                            <h4>Notifications enabled </h4>
                            <p>You'll get alerts on this device.</p>
                        </div>
                    </div>
                ) : (
                    /* ===== ASK STATE ===== */
                    <>
                        <button
                            className="nf-push-x"
                            onClick={handleDismiss}
                            aria-label="Dismiss"
                        >
                            <FaTimes />
                        </button>

                        <div className="nf-push-row">
                            <div className="nf-push-icon">
                                <FaBell />
                            </div>
                            <div className="nf-push-body">
                                <h4>Stay in the loop</h4>
                                <p>Get alerts when clients pay — even when CRM is closed.</p>
                            </div>
                        </div>

                        {error && (
                            <div className="nf-push-error">{error}</div>
                        )}

                        <div className="nf-push-buttons">
                            <button
                                className="nf-push-btn-ghost"
                                onClick={handleDismiss}
                                disabled={loading}
                            >
                                Not now
                            </button>
                            <button
                                className="nf-push-btn-solid"
                                onClick={handleEnable}
                                disabled={loading}
                            >
                                {loading ? 'Enabling...' : 'Enable Notification'}
                            </button>
                        </div>
                    </>
                )}
            </div>
        </div>
    );
};

export default PushPermissionPrompt;