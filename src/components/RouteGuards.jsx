import { Navigate, Outlet, useLocation } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';

/**
 * Protects routes that require an authenticated local session.
 * Optionally enforces that freelancer onboarding has been completed.
 */
export function ProtectedRoute({ requireCompleteProfile = false, children }) {
  const { isAuthenticated, isProfileComplete } = useAuth();
  const location = useLocation();

  if (!isAuthenticated) {
    return <Navigate to="/login" replace state={{ from: location.pathname }} />;
  }

  if (requireCompleteProfile && !isProfileComplete) {
    return <Navigate to="/onboarding" replace />;
  }

  return children || <Outlet />;
}

/**
 * Redirects already logged-in users away from Login / Register pages
 * straight to onboarding (if incomplete) or the dashboard (if complete).
 */
export function GuestRoute({ children }) {
  const { isAuthenticated, isProfileComplete } = useAuth();

  if (isAuthenticated) {
    return (
      <Navigate to={isProfileComplete ? '/dashboard' : '/onboarding'} replace />
    );
  }

  return children || <Outlet />;
}
