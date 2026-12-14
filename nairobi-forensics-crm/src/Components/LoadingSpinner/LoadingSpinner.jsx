import './LoadingSpinner.css';

const LoadingSpinner = ({ label = 'Loading...', fullScreen = false }) => (
    <div
        className={`loading-state${fullScreen ? ' loading-state-fullscreen' : ''}`}
        role="status"
        aria-live="polite"
    >
        <span className="loading-spinner" aria-hidden="true" />
        <span>{label}</span>
    </div>
);

export default LoadingSpinner;
