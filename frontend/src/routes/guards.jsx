import { Navigate, Outlet, useLocation } from 'react-router-dom';
import { useAuthStore } from '../store/authStore';
import { PageLoader } from '../components/ui';

/** Client-side guard for UX only. Every protected API endpoint is also checked on the server. */
export function ProtectedRoute() {
  const { user, initialized } = useAuthStore();
  const location = useLocation();
  if (!initialized) return <PageLoader />;
  if (!user) return <Navigate to="/login" replace state={{ from: location.pathname + location.search }} />;
  return <Outlet />;
}

export function AdminRoute() {
  const { user, initialized } = useAuthStore();
  const location = useLocation();
  if (!initialized) return <PageLoader />;
  if (!user) return <Navigate to="/login" replace state={{ from: location.pathname }} />;
  if (user.role !== 'ADMIN') return <Navigate to="/" replace />;
  return <Outlet />;
}

export function GuestOnlyRoute() {
  const { user, initialized } = useAuthStore();
  const location = useLocation();
  if (!initialized) return <PageLoader />;
  if (user) return <Navigate to={location.state?.from || (user.role === 'ADMIN' ? '/admin' : '/account')} replace />;
  return <Outlet />;
}
