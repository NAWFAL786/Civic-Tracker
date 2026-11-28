// AdminRoute.jsx: Allows only profiles.role === 'admin' into /admin.
import { Navigate, useLocation } from 'react-router-dom';
import { Loader2 } from 'lucide-react';
import { useApp } from '../context/AppContext.jsx';

export default function AdminRoute({ children }) {
  const { user, isAdmin, authLoading } = useApp();
  const location = useLocation();

  if (authLoading) {
    return (
      <div className="min-h-[50vh] flex items-center justify-center gap-2 text-sm text-[#4A5B78]">
        <Loader2 className="w-5 h-5 animate-spin text-[#1D4ED8]" aria-hidden="true" />
        <span>Checking admin permissions...</span>
      </div>
    );
  }

  if (!user) {
    return (
      <Navigate
        to="/login"
        replace
        state={{
          from: location.pathname,
          message: 'Please log in with an admin account to access /admin.',
        }}
      />
    );
  }

  if (!isAdmin) {
    return <Navigate to="/app" replace />;
  }

  return children;
}
