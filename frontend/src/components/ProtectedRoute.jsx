import { Navigate, Outlet, useLocation } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';

/**
 * Guards a whole area (/admin, /company, /employee).
 *  - no session for that role  -> that role's login page
 *  - company/employee that still has a temporary password -> forced password change
 */
export default function ProtectedRoute({ role }) {
  const { sessions } = useAuth();
  const { pathname } = useLocation();
  const session = sessions[role];

  if (!session) {
    return <Navigate to={`/${role}/login`} replace state={{ from: pathname }} />;
  }

  if (role !== 'admin' && session.user?.mustChangePassword && !pathname.endsWith('/change-password')) {
    return <Navigate to={`/${role}/change-password`} replace />;
  }

  return <Outlet />;
}
