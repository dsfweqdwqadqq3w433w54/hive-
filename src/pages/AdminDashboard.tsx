import { useEffect, useState } from 'react';
import { Navigate } from 'react-router-dom';
import { Button } from "@/components/ui/button";
import { LogOut } from 'lucide-react';
import { useAuth } from '@/contexts/AuthContext';
import Index from './Index';

const AdminDashboard = () => {
  const { user, signOut, loading: authLoading } = useAuth();
  const [appLoading, setAppLoading] = useState(true);
  const [signOutLoading, setSignOutLoading] = useState(false);

  // Initialize app loading
  useEffect(() => {
    const initializeApp = async () => {
      try {
        // Wait for auth to be ready
        await new Promise(resolve => setTimeout(resolve, 500));
        setAppLoading(false);
      } catch (error) {
        console.error('App initialization error:', error);
        setAppLoading(false);
      }
    };

    initializeApp();
  }, []);

  // Handle sign out with loading state
  const handleSignOut = async () => {
    setSignOutLoading(true);
    try {
      await signOut();
    } catch (error) {
      console.error('Sign out error:', error);
      setSignOutLoading(false);
    }
  };

  // Check if user is admin
  const isAdmin = user?.user_metadata?.role === 'admin';

  // Show loading state while app initializes
  if (appLoading || authLoading) {
    return (
      <div className="min-h-screen bg-gradient-to-br from-blue-50 via-indigo-50 to-purple-50 flex items-center justify-center">
        <div className="text-center">
          <div className="animate-spin rounded-full h-16 w-16 border-b-2 border-blue-600 mx-auto mb-6"></div>
          <h2 className="text-2xl font-bold text-gray-900 mb-2">Hive Attendance</h2>
          <p className="text-gray-600">Loading admin dashboard...</p>
        </div>
      </div>
    );
  }

  if (!isAdmin) {
    return <Navigate to="/employee" replace />;
  }

  return (
    <div className="min-h-screen bg-gradient-to-br from-blue-50 via-indigo-50 to-purple-50">
      {/* Admin Header */}
      <div className="bg-white/80 backdrop-blur-sm border-b border-gray-200/50 sticky top-0 z-50">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="flex justify-between items-center h-16">
            <div>
              <h1 className="text-xl font-bold text-gray-900">Admin Dashboard</h1>
              <p className="text-sm text-gray-500">Welcome, {user?.user_metadata?.name || user?.email}</p>
            </div>
            <Button 
              variant="outline" 
              size="sm" 
              onClick={handleSignOut}
              disabled={signOutLoading}
              className="flex items-center gap-2"
            >
              {signOutLoading ? (
                <div className="animate-spin rounded-full h-4 w-4 border-b-2 border-blue-600"></div>
              ) : (
                <LogOut className="w-4 h-4" />
              )}
              {signOutLoading ? 'Signing Out...' : 'Sign Out'}
            </Button>
          </div>
        </div>
      </div>

      {/* Admin Content - Reuse the existing Index component */}
      <Index />
    </div>
  );
};

export default AdminDashboard;