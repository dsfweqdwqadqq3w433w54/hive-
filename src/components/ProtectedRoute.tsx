import { Navigate } from 'react-router-dom';
import { useAuth } from '@/contexts/AuthContext';

interface ProtectedRouteProps {
  children: React.ReactNode;
  requiredRole?: 'admin' | 'employee';
}

const ProtectedRoute = ({ children, requiredRole }: ProtectedRouteProps) => {
  const { user, loading } = useAuth();

  console.log('🔍 ProtectedRoute check:', { 
    loading, 
    user: user?.email, 
    role: user?.user_metadata?.role, 
    requiredRole 
  });

  if (loading) {
    return (
      <div className="min-h-screen bg-gradient-to-br from-blue-50 via-indigo-50 to-purple-50 flex items-center justify-center">
        <div className="text-center">
          <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-blue-600 mx-auto mb-4"></div>
          <p className="text-gray-600">Loading...</p>
        </div>
      </div>
    );
  }

  if (!user) {
    console.log('❌ No user, redirecting to auth');
    return <Navigate to="/auth" replace />;
  }

  const userRole = user.user_metadata?.role;
  console.log('✅ User authenticated:', userRole);

  // If specific role is required, check it
  if (requiredRole) {
    if (requiredRole === 'admin' && userRole !== 'admin') {
      console.log('❌ Admin required but user is not admin, redirecting to employee');
      return <Navigate to="/employee" replace />;
    }
    
    if (requiredRole === 'employee' && userRole === 'admin') {
      console.log('❌ Employee route but user is admin, redirecting to admin');
      return <Navigate to="/admin" replace />;
    }
    
    console.log('✅ Role check passed, showing component');
    return <>{children}</>;
  }

  // Default routing based on role
  if (userRole === 'admin') {
    console.log('🔄 Redirecting admin to /admin');
    return <Navigate to="/admin" replace />;
  } else {
    console.log('🔄 Redirecting employee to /employee');
    return <Navigate to="/employee" replace />;
  }
};

export default ProtectedRoute;