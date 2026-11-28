// ProtectedRoute.jsx: Redirects unauthenticated users to /login and preserves return path.
import { Navigate, useLocation } from 'react-router-dom';
import { Loader2 } from 'lucide-react';
import { useApp } from '../context/AppContext.jsx';

export default function ProtectedRoute({ children }) {
  const { user, authLoading } = useApp();
  const location = useLocation();

  if (authLoading) {
    return (
      <div className="min-h-[50vh] flex items-center justify-center gap-2 text-sm text-[#4A5B78]">
        <Loader2 className="w-5 h-5 animate-spin text-[#1D4ED8]" aria-hidden="true" />
        <span>Checking login status...</span>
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
          message: 'Please log in to continue.',
        }}
      />
    );
  }

  return children;
}
