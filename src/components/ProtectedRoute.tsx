import { Navigate, Outlet } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';

export function ProtectedRoute() {
  const { session, isAdmin, loading } = useAuth();

  if (loading) {
    return (
      <div className="login-page">
        <p className="page-sub">Loading…</p>
      </div>
    );
  }

  if (!session || !isAdmin) return <Navigate to="/login" replace />;
  return <Outlet />;
}
