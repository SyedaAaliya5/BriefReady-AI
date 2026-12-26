import { Navigate, Outlet, useLocation } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';

function AuthLoadingScreen() {
  return (
    <div className="flex min-h-screen items-center justify-center bg-surface-canvas p-8">
      <div className="flex items-center gap-3 rounded-xl border border-slate-200 bg-white px-5 py-3 text-sm font-medium text-navy-900 shadow-[var(--shadow-card)]">
        <span
          className="h-4 w-4 animate-spin rounded-full border-2 border-teal-600 border-t-transparent"
          aria-hidden="true"
        />
        Checking session...
      </div>
    </div>
  );
}

/**
 * Protects routes that require an authenticated Firebase session.
 * Waits for asynchronous auth state resolution before redirecting.
 * Optionally enforces that freelancer onboarding has been completed.
 */
export function ProtectedRoute({ requireCompleteProfile = false, children }) {
  const { isAuthenticated, isProfileComplete, isLoading } = useAuth();
  const location = useLocation();

  if (isLoading) {
    return <AuthLoadingScreen />;
  }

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
  const { isAuthenticated, isProfileComplete, isLoading } = useAuth();

  if (isLoading) {
    return <AuthLoadingScreen />;
  }

  if (isAuthenticated) {
    return (
      <Navigate to={isProfileComplete ? '/dashboard' : '/onboarding'} replace />
    );
  }

  return children || <Outlet />;
}
