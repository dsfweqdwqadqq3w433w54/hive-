import { Navigate } from 'react-router-dom';
import { useAuth } from '@/contexts/AuthContext';

interface ProtectedRouteProps {
  children: React.ReactNode;
  requiredRole?: 'admin' | 'employee';
}

const ProtectedRoute = ({ children, requiredRole }: ProtectedRouteProps) => {
  const { user, loading } = useAuth();

  if (loading) {
    return (
      <div className="min-h-screen bg-gradient-to-br from-blue-50 via-indigo-50 to-purple-50 flex items-center justify-center">
        <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-blue-600"></div>
      </div>
    );
  }

  if (!user) {
    return <Navigate to="/auth" replace />;
  }

  // Check role if specified
  if (requiredRole) {
    const userRole = user.user_metadata?.role;
    
    if (requiredRole === 'admin' && userRole !== 'admin') {
      return <Navigate to="/employee" replace />;
    }
    
    if (requiredRole === 'employee' && userRole === 'admin') {
      return <Navigate to="/admin" replace />;
    }
  }

  // Route based on user role if no specific role required
  if (!requiredRole) {
    const userRole = user.user_metadata?.role;
    if (userRole === 'admin') {
      return <Navigate to="/admin" replace />;
    } else {
      return <Navigate to="/employee" replace />;
    }
  }

  return <>{children}</>;
};

export default ProtectedRoute;