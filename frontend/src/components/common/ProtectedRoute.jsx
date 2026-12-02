import { Navigate, useLocation } from 'react-router-dom';
import { ShieldAlert, Loader2 } from 'lucide-react';
import { useAuth } from '../../context/AuthContext';
import { Button } from './UI';
import { Link } from 'react-router-dom';

export function ProtectedRoute({ children, allowedRoles }) {
  const { user, loading, isAuthenticated } = useAuth();
  const location = useLocation();

  if (loading) {
    return (
      <div className="min-h-[60vh] flex items-center justify-center">
        <div className="flex items-center gap-2 text-sm text-[#94A3B8]">
          <Loader2 className="h-5 w-5 animate-spin text-[#8B5CF6]" />
          Verifying session...
        </div>
      </div>
    );
  }

  if (!isAuthenticated) {
    return <Navigate to="/login" state={{ from: location.pathname }} replace />;
  }

  if (allowedRoles && !allowedRoles.includes(user.role)) {
    return (
      <div className="max-w-lg mx-auto px-4 py-16 text-center">
        <div className="rounded-2xl bg-[#141824] border border-[#30384A] p-8 space-y-4">
          <ShieldAlert className="h-10 w-10 text-[#EC4899] mx-auto" />
          <h1 className="text-xl font-bold text-[#F8FAFC]">Access Restricted</h1>
          <p className="text-sm text-[#94A3B8]">
            Your account role ({user.role}) does not have permission to view this page.
          </p>
          <Link to="/">
            <Button variant="secondary">Return Home</Button>
          </Link>
        </div>
      </div>
    );
  }

  return children;
}
