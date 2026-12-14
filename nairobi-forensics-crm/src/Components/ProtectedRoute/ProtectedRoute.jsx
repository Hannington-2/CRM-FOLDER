// src/Components/ProtectedRoute/ProtectedRoute.jsx
import { Navigate } from 'react-router-dom';
import { useAuth } from '../../hooks/useAuth';
import LoadingSpinner from '../LoadingSpinner/LoadingSpinner';

const ProtectedRoute = ({ children }) => {
    const { isAuthenticated, loading, logoutReason } = useAuth();

    if (loading) {
        return <LoadingSpinner label="Checking your session..." fullScreen />;
    }

    if (!isAuthenticated) {
        return <Navigate to={logoutReason === 'timeout' ? '/' : '/login'} replace />;
    }

    return children;
};

export default ProtectedRoute;