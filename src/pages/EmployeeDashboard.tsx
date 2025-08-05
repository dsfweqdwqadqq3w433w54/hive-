import { useState, useEffect, useCallback } from 'react';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Avatar, AvatarFallback, AvatarImage } from "@/components/ui/avatar";
import { Clock, MapPin, Wifi, QrCode, LogOut, CheckCircle, AlertTriangle, XCircle, Globe, Camera, Upload, Menu, X } from 'lucide-react';
import { useAuth } from '@/contexts/AuthContext';
import { useGeofence } from '@/hooks/useGeofence';
import { useMultiLocation } from '@/hooks/useMultiLocation';
import { supabase } from '@/integrations/supabase/client';
import { useToast } from '@/hooks/use-toast';
import QRCodeLocation from '@/components/QRCodeLocation';

const EmployeeDashboard = () => {
  const { user, signOut, loading: authLoading } = useAuth();
  const geofence = useGeofence();
  const { location, methods, loading: locationLoading } = useMultiLocation();
  const { toast } = useToast();
  const [currentTime, setCurrentTime] = useState(new Date());
  const [isSignedIn, setIsSignedIn] = useState(false);
  const [signInTime, setSignInTime] = useState<string | null>(null);
  const [signOutTime, setSignOutTime] = useState<string | null>(null);
  const [isLoading, setIsLoading] = useState(false);
  const [appLoading, setAppLoading] = useState(true);
  const [logoutLoading, setLogoutLoading] = useState(false);
  const [profilePicture, setProfilePicture] = useState<string | null>(null);
  const [isUploadingPicture, setIsUploadingPicture] = useState(false);
  const [isProfilePictureModalOpen, setIsProfilePictureModalOpen] = useState(false);
  const [isMobileMenuOpen, setIsMobileMenuOpen] = useState(false);
  const [activeSection, setActiveSection] = useState<string>('');
  const [locationStatus, setLocationStatus] = useState<{
    withinGeofence: boolean;
    distance: number | null;
    error: string | null;
  }>({
    withinGeofence: false,
    distance: null,
    error: null
  });

  console.log('🔍 EmployeeDashboard render:', {
    user: user?.email,
    authLoading,
    appLoading,
    locationLoading,
    isSignedIn,
    signInTime,
    currentTime: currentTime.toLocaleTimeString()
  });

  useEffect(() => {
    const timer = setInterval(() => {
      setCurrentTime(new Date());
    }, 1000);
    return () => clearInterval(timer);
  }, []);

  // Initialize app loading
  useEffect(() => {
    const initializeApp = async () => {
      try {
        console.log('🔍 Initializing employee dashboard...');
        console.log('Auth loading:', authLoading);
        console.log('Location loading:', locationLoading);
        console.log('User:', user?.email);
        
        // Wait for auth to be ready, but don't wait too long
        if (!authLoading) {
          console.log('✅ Auth ready, initializing dashboard');
          setAppLoading(false);
        } else {
          // Wait a bit more for auth to complete
          await new Promise(resolve => setTimeout(resolve, 2000));
          console.log('✅ Employee dashboard initialized after wait');
          setAppLoading(false);
        }
      } catch (error) {
        console.error('App initialization error:', error);
        setAppLoading(false);
      }
    };

    // Force timeout after 10 seconds to ensure dashboard shows
    const timeoutId = setTimeout(() => {
      console.log('⚠️ Forcing dashboard to show after 10 second timeout');
      setAppLoading(false);
    }, 10000);

    initializeApp();

    return () => clearTimeout(timeoutId);
  }, [authLoading, locationLoading, user]);

  // Check session persistence and handle authentication
  useEffect(() => {
    const checkSessionPersistence = async () => {
      try {
        // Check if we have a valid session
        const { data: { session } } = await supabase.auth.getSession();
        
        if (session && session.user) {
          console.log('✅ Valid session found for:', session.user.email);
          // Session is valid, user should stay logged in
        } else {
          console.log('⚠️ No valid session found, user may need to log in again');
          // If no session and we're not loading, redirect to auth
          if (!authLoading && !user) {
            console.log('🔄 Redirecting to auth page');
            window.location.href = '/auth';
          }
        }
      } catch (error) {
        console.error('Session check error:', error);
      }
    };

    // Check session every 5 minutes to ensure persistence
    const sessionCheckInterval = setInterval(checkSessionPersistence, 5 * 60 * 1000);
    
    // Initial check
    checkSessionPersistence();

    return () => clearInterval(sessionCheckInterval);
  }, [authLoading, user]);

  // Handle logout with loading state
  const handleLogout = async () => {
    setLogoutLoading(true);
    try {
      await signOut();
    } catch (error) {
      console.error('Logout error:', error);
      setLogoutLoading(false);
    }
  };

  // Handle profile picture upload
  const handleProfilePictureUpload = async (event: React.ChangeEvent<HTMLInputElement>) => {
    const file = event.target.files?.[0];
    if (!file || !user) return;

    // Validate file type
    if (!file.type.startsWith('image/')) {
      toast({
        title: "Invalid File",
        description: "Please select an image file",
        variant: "destructive",
      });
      return;
    }

    // Validate file size (max 5MB)
    if (file.size > 5 * 1024 * 1024) {
      toast({
        title: "File Too Large",
        description: "Please select an image smaller than 5MB",
        variant: "destructive",
      });
      return;
    }

    setIsUploadingPicture(true);

    try {
      // Create a unique filename
      const fileExt = file.name.split('.').pop();
      const fileName = `${user.id}-${Date.now()}.${fileExt}`;
      const filePath = `profile-pictures/${fileName}`;

      // First check if the bucket exists
      const { data: buckets, error: bucketError } = await supabase.storage.listBuckets();
      
      if (bucketError) {
        console.error('Error checking buckets:', bucketError);
        toast({
          title: "Storage Error",
          description: "Unable to access file storage",
          variant: "destructive",
        });
        return;
      }

      // Check if avatars bucket exists
      const avatarsBucket = buckets?.find(bucket => bucket.name === 'avatars');
      
      if (!avatarsBucket) {
        console.warn('Avatars bucket not found, using fallback method...');
        // Use fallback method directly without trying to create bucket
        const reader = new FileReader();
        reader.onload = async (e) => {
          const dataUrl = e.target?.result as string;
          
          // Update user profile with data URL
          const { error: updateError } = await supabase
            .from('profiles')
            .update({ avatar_url: dataUrl })
            .eq('user_id', user.id);

          if (updateError) {
            console.error('Profile update error:', updateError);
            toast({
              title: "Update Failed",
              description: "Failed to update profile",
              variant: "destructive",
            });
            setIsUploadingPicture(false);
            return;
          }

          setProfilePicture(dataUrl);
          toast({
            title: "Success",
            description: "Profile picture updated successfully",
          });
          setIsUploadingPicture(false);
        };
        reader.readAsDataURL(file);
        return;
      }

      // Upload to Supabase Storage
      const { error: uploadError } = await supabase.storage
        .from('avatars')
        .upload(filePath, file);

      if (uploadError) {
        console.error('Upload error:', uploadError);
        
        // Provide more specific error messages
        let errorMessage = "Failed to upload profile picture";
        if (uploadError.message?.includes('bucket')) {
          errorMessage = "Storage bucket not configured. Please contact administrator.";
        } else if (uploadError.message?.includes('permission')) {
          errorMessage = "Permission denied. Please contact administrator.";
        }
        
        toast({
          title: "Upload Failed",
          description: errorMessage,
          variant: "destructive",
        });
        return;
      }

      // Get public URL
      const { data: { publicUrl } } = supabase.storage
        .from('avatars')
        .getPublicUrl(filePath);

      // Update user profile with new picture URL
      const { error: updateError } = await supabase
        .from('profiles')
        .update({ avatar_url: publicUrl })
        .eq('user_id', user.id);

      if (updateError) {
        console.error('Profile update error:', updateError);
        toast({
          title: "Update Failed",
          description: "Failed to update profile",
          variant: "destructive",
        });
        return;
      }

      setProfilePicture(publicUrl);
      toast({
        title: "Success",
        description: "Profile picture updated successfully",
      });
    } catch (error) {
      console.error('Profile picture upload error:', error);
      toast({
        title: "Error",
        description: "Failed to upload profile picture",
        variant: "destructive",
      });
    } finally {
      setIsUploadingPicture(false);
    }
  };

  const handleProfilePictureClick = () => {
    if (profilePicture) {
      setIsProfilePictureModalOpen(true);
    }
  };

  // Load profile picture on component mount
  useEffect(() => {
    const loadProfilePicture = async () => {
      if (!user) return;

      try {
        const { data, error } = await supabase
          .from('profiles')
          .select('avatar_url')
          .eq('user_id', user.id)
          .single();

        if (!error && data?.avatar_url) {
          setProfilePicture(data.avatar_url);
        }
      } catch (error) {
        console.error('Error loading profile picture:', error);
      }
    };

    loadProfilePicture();
  }, [user]);

  useEffect(() => {
    if (location && geofence.settings) {
      checkGeofenceStatus(location);
    }
  }, [location, geofence.settings, checkGeofenceStatus]);

  const checkGeofenceStatus = useCallback(async (userLocation: { lat: number; lng: number }) => {
    if (!geofence.settings) return;

    console.log('🔍 Geofence check:', {
      userLocation,
      geofenceSettings: geofence.settings,
      geofenceLat: geofence.settings.latitude,
      geofenceLng: geofence.settings.longitude,
      geofenceRadius: geofence.settings.radius
    });

    try {
      // Calculate distance manually (RPC function doesn't exist)
      const distance = calculateDistance(
        geofence.settings.latitude,
        geofence.settings.longitude,
        userLocation.lat,
        userLocation.lng
      );

      console.log('🔍 Manual distance calculation:', {
        from: { lat: geofence.settings.latitude, lng: geofence.settings.longitude },
        to: userLocation,
        distance: distance,
        withinGeofence: distance <= 100
      });

      // Check if within geofence (100m radius)
      const withinGeofence = distance <= 100;

      setLocationStatus({
        withinGeofence: withinGeofence,
        distance: distance,
        error: null
      });
    } catch (err) {
      console.error('Geofence check error:', err);
      
      setLocationStatus({
        withinGeofence: false,
        distance: null,
        error: 'Failed to verify location'
      });
    }
  }, [geofence.settings]);

  // Helper function to calculate distance (Haversine formula)
  const calculateDistance = (lat1: number, lng1: number, lat2: number, lng2: number): number => {
    const R = 6371000; // Earth's radius in meters
    const dLat = (lat2 - lat1) * Math.PI / 180;
    const dLng = (lng2 - lng1) * Math.PI / 180;
    const a = Math.sin(dLat/2) * Math.sin(dLat/2) + 
              Math.cos(lat1 * Math.PI / 180) * Math.cos(lat2 * Math.PI / 180) * 
              Math.sin(dLng/2) * Math.sin(dLng/2);
    const c = 2 * Math.atan2(Math.sqrt(a), Math.sqrt(1-a));
    return R * c;
  };

  // Helper function to get Ghana date
  const getGhanaDate = () => {
    const now = new Date();
    const ghanaTime = new Date(now.toLocaleString("en-US", {timeZone: "Africa/Accra"}));
    return ghanaTime.toISOString().split('T')[0];
  };

  const checkSignInStatus = useCallback(async () => {
    if (!user) return;

    const today = getGhanaDate();
    console.log('🔍 Checking sign-in status for user:', user.id, 'date:', today);
    
    const { data, error } = await supabase
      .from('attendance')
      .select('*')
      .eq('user_id', user.id)
      .eq('date', today)
      .maybeSingle();

    console.log('🔍 Attendance query result:', { data, error });

    if (!error && data) {
      // User is signed in if they have a sign_in_time but no sign_out_time
      const isCurrentlySignedIn = data.sign_in_time && !data.sign_out_time;
      setIsSignedIn(isCurrentlySignedIn);
      setSignInTime(data.sign_in_time);
      setSignOutTime(data.sign_out_time);
      
      console.log('✅ Sign-in status updated:', {
        signInTime: data.sign_in_time,
        signOutTime: data.sign_out_time,
        isSignedIn: isCurrentlySignedIn,
        hasSignInTime: !!data.sign_in_time,
        hasSignOutTime: !!data.sign_out_time
      });
    } else {
      // No attendance record found for today
      setIsSignedIn(false);
      setSignInTime(null);
      setSignOutTime(null);
      console.log('❌ No attendance record found for today');
    }
  }, [user]);

  useEffect(() => {
    checkSignInStatus();
  }, [checkSignInStatus]);

  // Periodically refresh sign-in status to keep UI in sync
  useEffect(() => {
    if (!user) return;

    const refreshInterval = setInterval(() => {
      checkSignInStatus();
    }, 30000); // Refresh every 30 seconds

    return () => clearInterval(refreshInterval);
  }, [user, checkSignInStatus]);

  // Show loading state while app initializes
  if (appLoading || authLoading) {
    return (
      <div className="min-h-screen bg-gradient-to-br from-blue-50 via-indigo-50 to-purple-50 flex items-center justify-center">
        <div className="text-center">
          <div className="animate-spin rounded-full h-16 w-16 border-b-2 border-blue-600 mx-auto mb-6"></div>
          <h2 className="text-2xl font-bold text-gray-900 mb-2">Hive Attendance</h2>
          <p className="text-gray-600">Initializing your dashboard...</p>
          <p className="text-sm text-gray-500 mt-2">
            Auth: {authLoading ? 'Loading...' : 'Ready'} | 
            App: {appLoading ? 'Loading...' : 'Ready'}
          </p>
          <p className="text-xs text-gray-400 mt-4">
            If this takes too long, please refresh the page
          </p>
          <div className="space-y-2 mt-4">
            <Button 
              onClick={() => window.location.reload()} 
              variant="outline"
              size="sm"
              className="w-full sm:w-auto"
            >
              Refresh Page
            </Button>
            <Button 
              onClick={() => {
                console.log('🔍 Force bypass loading state');
                setAppLoading(false);
                toast({
                  title: "Force Bypass",
                  description: "Loading state bypassed. If dashboard doesn't work properly, refresh the page.",
                });
              }}
              variant="outline"
              size="sm"
              className="w-full sm:w-auto bg-yellow-100 hover:bg-yellow-200 text-yellow-800 border-yellow-300"
            >
              Force Open Dashboard
            </Button>
            <Button 
              onClick={async () => {
                console.log('🔍 Debug: Checking authentication state...');
                console.log('🔍 Current state:', { 
                  appLoading, 
                  authLoading, 
                  user: user?.email,
                  session: !!user
                });
                
                // Check authentication status
                const { data: { session } } = await supabase.auth.getSession();
                console.log('🔍 Supabase session:', session);
                
                // Check if user profile exists
                if (user) {
                  const { data: profile, error } = await supabase
                    .from('profiles')
                    .select('*')
                    .eq('user_id', user.id)
                    .single();
                  
                  console.log('🔍 User profile:', { profile, error });
                }
                
                toast({
                  title: "Debug Info",
                  description: "Check console for authentication details",
                });
              }}
              variant="outline"
              size="sm"
              className="w-full sm:w-auto bg-blue-100 hover:bg-blue-200 text-blue-800 border-blue-300"
            >
              Debug Auth State
            </Button>
          </div>
        </div>
      </div>
    );
  }

  // Show error if no user
  if (!user) {
    return (
      <div className="min-h-screen bg-gradient-to-br from-blue-50 via-indigo-50 to-purple-50 flex items-center justify-center">
        <div className="text-center">
          <AlertTriangle className="w-16 h-16 text-red-500 mx-auto mb-4" />
          <h2 className="text-2xl font-bold text-gray-900 mb-2">Authentication Required</h2>
          <p className="text-gray-600 mb-4">Please sign in to access the employee dashboard.</p>
          <p className="text-sm text-gray-500 mb-6">
            If you were previously logged in, your session may have expired. Please sign in again.
          </p>
          <div className="space-y-2">
            <Button 
              onClick={() => window.location.href = '/auth'} 
              className="w-full sm:w-auto"
            >
              Go to Sign In
            </Button>
            <Button 
              onClick={() => window.location.reload()} 
              variant="outline"
              size="sm"
              className="w-full sm:w-auto ml-2"
            >
              Refresh Page
            </Button>
          </div>
        </div>
      </div>
    );
  }

  const handleSignIn = async () => {
    if (!user) {
      toast({
        title: "Error", 
        description: "User not authenticated.",
        variant: "destructive",
      });
      return;
    }

    // Check if any location method is available
    const availableMethods = methods.filter(m => m.available);
    if (availableMethods.length === 0) {
      toast({
        title: "Location Required",
        description: "No location method available. Please enable GPS or connect to office WiFi.",
        variant: "destructive",
      });
      return;
    }

    // Check if within geofence (if geofencing is enabled)
    if (geofence.settings?.is_active && !locationStatus.withinGeofence) {
      toast({
        title: "Location Outside Geofence",
        description: `You must be within ${geofence.settings.radius}m of ${geofence.settings.name} to sign in. Current distance: ${Math.round(locationStatus.distance || 0)}m`,
        variant: "destructive",
      });
      return;
    }

    setIsLoading(true);

    try {
      const today = getGhanaDate();
      
      // Use the server-side function for sign-in with Ghana timezone
      const { data, error } = await supabase.rpc('sign_in_with_server_time', {
        p_user_id: user.id,
        p_date: today,
        p_location_lat: location?.lat || null,
        p_location_lng: location?.lng || null,
        p_verification_method: getVerificationMethod(),
        p_status: 'present'
      });

      if (error) throw error;

      if (data && data.length > 0) {
        const result = data[0];
        
        if (result.success) {
          setIsSignedIn(true);
          setSignInTime(result.sign_in_time);
          
          // Immediately refresh the sign-in status to ensure UI consistency
          await checkSignInStatus();
        
          toast({
            title: "Signed In Successfully",
            description: `Welcome to work! Signed in using ${getVerificationMethod()} verification.`,
          });
        } else {
          toast({
            title: "Sign In Failed",
            description: result.message || "You have already signed in today.",
            variant: "destructive",
          });
        }
      }
    } catch (error) {
      console.error('Sign in error:', error);
      toast({
        title: "Sign In Failed",
        description: "Failed to sign in. Please try again.",
        variant: "destructive",
      });
    }

    setIsLoading(false);
  };

  const getVerificationMethod = () => {
    const availableMethods = methods.filter(m => m.available);
    if (availableMethods.some(m => m.name === 'GPS Location')) return 'gps';
    if (availableMethods.some(m => m.name === 'WiFi Network')) return 'wifi';
    if (availableMethods.some(m => m.name === 'IP Geolocation')) return 'ip';
    return 'manual';
  };

  const handleSignOut = async () => {
    if (!user) {
      console.error('No user found for sign out');
      return;
    }

    setIsLoading(true);

    try {
      const today = getGhanaDate();

      console.log('🔍 Attempting to sign out for user:', user.id, 'on date:', today);
      console.log('🔍 Current user state:', { isSignedIn, signInTime, signOutTime });

      // First, let's check if there's an active attendance record
      const { data: checkData, error: checkError } = await supabase
        .from('attendance')
        .select('*')
        .eq('user_id', user.id)
        .eq('date', today)
        .is('sign_out_time', null)
        .maybeSingle();

      console.log('🔍 Current attendance record:', checkData, 'Error:', checkError);

      const { data, error } = await supabase.rpc('sign_out_with_server_time', {
        p_user_id: user.id,
        p_date: today
      });

      console.log('🔍 Sign out RPC response:', { data, error });

      if (error) {
        console.error('❌ Sign out RPC error:', error);
        throw error;
      }

      if (data && data.length > 0 && data[0].success) {
        // Immediately update local state
        setIsSignedIn(false);
        setSignInTime(null);
        setSignOutTime(data[0].sign_out_time);
        
        console.log('✅ Successfully signed out, updating local state');
        console.log('✅ Sign out time:', data[0].sign_out_time);
        console.log('✅ Total hours:', data[0].total_hours);
        
        // Refresh the status to ensure UI is consistent
        await checkSignInStatus();
        
        toast({
          title: "Signed Out Successfully",
          description: `Have a great day! You worked ${data[0].total_hours.toFixed(1)} hours using Ghana time.`,
        });
      } else {
        console.log('❌ Sign out RPC failed, trying direct update...');
        
        // Fallback: Try direct database update
        const now = new Date();
        const { data: updateData, error: updateError } = await supabase
          .from('attendance')
          .update({ 
            sign_out_time: now.toISOString(),
            updated_at: now.toISOString()
          })
          .eq('user_id', user.id)
          .eq('date', today)
          .is('sign_out_time', null)
          .select();

        console.log('🔍 Direct update result:', { updateData, updateError });

        if (updateError) {
          console.error('❌ Direct update failed:', updateError);
          toast({
            title: "Sign Out Failed",
            description: "Failed to update attendance record.",
            variant: "destructive",
          });
        } else if (updateData && updateData.length > 0) {
          // Success with direct update
          setIsSignedIn(false);
          setSignInTime(null);
          setSignOutTime(now.toISOString());
          
          console.log('✅ Successfully signed out using direct update');
          
          await checkSignInStatus();
          
          toast({
            title: "Signed Out Successfully",
            description: "Have a great day!",
          });
        } else {
          console.log('❌ Sign out failed - no active record or unsuccessful');
          console.log('❌ RPC response data:', data);
          toast({
            title: "Sign Out Failed",
            description: "No active attendance record found for today.",
            variant: "destructive",
          });
        }
      }
    } catch (error) {
      console.error('❌ Sign out error:', error);
      toast({
        title: "Sign Out Failed",
        description: error instanceof Error ? error.message : "Failed to sign out. Please try again.",
        variant: "destructive",
      });
    }

    setIsLoading(false);
  };

  const getLocationStatus = () => {
    const availableMethods = methods.filter(m => m.available);
    
    if (availableMethods.length === 0) {
      return (
        <div className="flex items-center space-x-2 text-red-700">
          <XCircle className="w-5 h-5" />
          <span>No location method available</span>
        </div>
      );
    }

    if (locationStatus.withinGeofence) {
      return (
        <div className="flex items-center space-x-2 text-green-700">
          <CheckCircle className="w-5 h-5" />
          <span>Location verified ({availableMethods.length} methods)</span>
        </div>
      );
    } else {
      return (
        <div className="flex items-center space-x-2 text-orange-700">
          <AlertTriangle className="w-5 h-5" />
          <span>Location detected but outside geofence</span>
        </div>
      );
    }
  };

  const getSignInButtonStatus = () => {
    const availableMethods = methods.filter(m => m.available);
    
    // If user is already signed in for today, disable sign-in button
    if (isSignedIn) {
      return {
        disabled: true,
        text: "Already Signed In",
        description: `You signed in at ${signInTime ? new Date(signInTime).toLocaleTimeString() : '--:--'}`
      };
    }
    
    // If user has signed out today, allow them to sign in again
    if (signOutTime) {
      return {
        disabled: false,
        text: "Sign In Again",
        description: `You signed out at ${new Date(signOutTime).toLocaleTimeString()}. Sign in for a new session.`
      };
    }
    
    if (availableMethods.length === 0) {
      return {
        disabled: true,
        text: "No Location Available",
        description: "Enable GPS or connect to office network"
      };
    }

    // TEMPORARY: Allow check-in even if outside geofence for debugging
    if (geofence.settings?.is_active && !locationStatus.withinGeofence) {
      console.log('🔍 Geofence issue detected:', {
        userLocation: location,
        geofenceSettings: geofence.settings,
        distance: locationStatus.distance,
        withinGeofence: locationStatus.withinGeofence
      });
      
      // For now, allow check-in even if outside geofence
      return {
        disabled: false,
        text: "Sign In (Geofence Override)",
        description: `Location detected but outside geofence. Distance: ${Math.round(locationStatus.distance || 0)}m. Click to sign in anyway.`
      };
    }

    return {
      disabled: false,
      text: "Sign In",
      description: `Sign in using ${getVerificationMethod()} verification`
    };
  };

  const buttonStatus = getSignInButtonStatus();

  return (
    <div className="min-h-screen bg-gradient-to-br from-blue-50 via-indigo-50 to-purple-50">
      {/* Header */}
      <div className="bg-white/90 backdrop-blur-md border-b border-gray-200/60 sticky top-0 z-60 shadow-sm">
        <div className="w-full px-4 sm:px-6 lg:px-8">
          <div className="flex items-center justify-between h-16">
            {/* Left side - Menu Button and Logo */}
            <div className="flex items-center space-x-4">
              {/* Menu Button */}
              <Button
                variant={isMobileMenuOpen ? "default" : "outline"}
                size="sm"
                onClick={() => setIsMobileMenuOpen(!isMobileMenuOpen)}
                className="flex items-center gap-2 transition-all duration-200"
              >
                {isMobileMenuOpen ? (
                  <X className="w-4 h-4 text-white" />
                ) : (
                  <Menu className="w-4 h-4" />
                )}
              </Button>
              
              {/* Logo and Title */}
              <div className="flex items-center space-x-3">
                <div className="w-8 h-8 bg-gradient-to-br from-blue-500 to-purple-600 rounded-lg flex items-center justify-center">
                  <span className="text-white font-bold text-sm">H</span>
                </div>
                <div className="hidden sm:block">
                  <h1 className="text-lg font-semibold text-gray-900">Hive Attendance</h1>
                  <p className="text-xs text-gray-500">Smart Check System</p>
                </div>
              </div>
            </div>

            {/* Right side - Time and Sign Out */}
            <div className="flex items-center space-x-4">
              <div className="hidden sm:block text-right">
                <p className="text-sm font-medium text-gray-900">{currentTime.toLocaleTimeString()}</p>
                <p className="text-xs text-gray-500">{getGhanaDate()}</p>
              </div>
              <Button 
                variant="outline" 
                size="sm" 
                onClick={handleLogout}
                disabled={logoutLoading}
                className="flex items-center gap-2"
              >
                {logoutLoading ? (
                  <div className="animate-spin rounded-full h-4 w-4 border-b-2 border-blue-600"></div>
                ) : (
                  <LogOut className="w-4 h-4" />
                )}
                {logoutLoading ? 'Signing Out...' : 'Sign Out'}
              </Button>
            </div>
          </div>
        </div>
      </div>

      {/* Sidebar Overlay */}
      {isMobileMenuOpen && (
        <div className="fixed inset-0 bg-black/50 z-40 lg:hidden" onClick={() => setIsMobileMenuOpen(false)} />
      )}

      {/* Sidebar */}
      <div className={`fixed left-0 w-80 bg-white shadow-xl z-40 transform transition-transform duration-300 ease-in-out ${
        isMobileMenuOpen ? 'translate-x-0' : '-translate-x-full'
      } top-0 h-full lg:top-16 lg:h-[calc(100vh-4rem)]`}>
        <div className="flex flex-col h-full">
          {/* Sidebar Header */}
          <div className="flex items-center justify-between p-4 border-b border-gray-200">
            <h2 className="text-lg font-semibold text-gray-900">Menu</h2>
            <Button
              variant="ghost"
              size="sm"
              onClick={() => setIsMobileMenuOpen(false)}
              className="p-2 lg:hidden"
            >
              <X className="w-5 h-5" />
            </Button>
          </div>

          {/* Sidebar Content */}
          <div className="flex-1 p-4 space-y-2">
            <Button 
              variant={activeSection === 'status' ? 'default' : 'outline'} 
              className="w-full justify-start h-12" 
              onClick={() => { setActiveSection('status'); setIsMobileMenuOpen(false); }}
            >
              <Clock className="w-5 h-5 mr-3" />
              Current Status
            </Button>
            <Button 
              variant={activeSection === 'location' ? 'default' : 'outline'} 
              className="w-full justify-start h-12" 
              onClick={() => { setActiveSection('location'); setIsMobileMenuOpen(false); }}
            >
              <MapPin className="w-5 h-5 mr-3" />
              Location Verification
            </Button>
            <Button 
              variant={activeSection === 'qr' ? 'default' : 'outline'} 
              className="w-full justify-start h-12" 
              onClick={() => { setActiveSection('qr'); setIsMobileMenuOpen(false); }}
            >
              <QrCode className="w-5 h-5 mr-3" />
              QR Code Verification
            </Button>
            <Button 
              variant={activeSection === 'profile' ? 'default' : 'outline'} 
              className="w-full justify-start h-12" 
              onClick={() => { setActiveSection('profile'); setIsMobileMenuOpen(false); }}
            >
              <Camera className="w-5 h-5 mr-3" />
              My Profile
            </Button>
          </div>

          {/* Sidebar Footer */}
          <div className="p-4 border-t border-gray-200">
            <div className="text-sm text-gray-500">
              <p className="font-medium">{user?.user_metadata?.name || 'Employee User'}</p>
              <p>{user?.email}</p>
              <p className="mt-2">{currentTime.toLocaleDateString()} • {currentTime.toLocaleTimeString()}</p>
            </div>
          </div>
        </div>
      </div>

      {/* Main Content */}
      <div className="w-full px-4 sm:px-6 lg:px-8 py-6">
        {/* Mobile Content */}
        <div className="lg:hidden space-y-6">
          {/* Welcome Section */}
          <Card className="bg-gradient-to-r from-blue-600 to-purple-600 text-white border-0 shadow-lg">
            <CardContent className="p-6">
              <div className="flex items-center space-x-4">
                <div className="w-20 h-20 bg-white/20 rounded-full flex items-center justify-center cursor-pointer hover:scale-105 transition-transform duration-200" onClick={handleProfilePictureClick}>
                  <Avatar className="w-16 h-16 ring-2 ring-white/30">
                    <AvatarImage src={profilePicture || undefined} alt="Profile" />
                    <AvatarFallback className="bg-white/20 text-white font-bold text-lg">
                      {user?.user_metadata?.name?.charAt(0) || user?.email?.charAt(0) || 'U'}
                    </AvatarFallback>
                  </Avatar>
                </div>
                <div className="flex-1">
                  <h2 className="text-xl font-bold">
                    Welcome back, {user?.user_metadata?.name || 'Employee'}! 👋
                  </h2>
                  <p className="text-blue-100 text-sm">
                    Ready to start your workday? Let's get you signed in.
                  </p>
                  <div className="flex items-center space-x-2 mt-2">
                    <Badge variant="secondary" className="bg-white/20 text-white border-white/30">
                      Employee
                    </Badge>
                    <span className="text-blue-100 text-xs">
                      {currentTime.toLocaleDateString()} • {currentTime.toLocaleTimeString()}
                    </span>
                  </div>
                </div>
              </div>
            </CardContent>
          </Card>

          {/* Status Section */}
          {activeSection === 'status' && (
            <Card className="bg-white/70 backdrop-blur-sm border-gray-200/50">
              <CardHeader>
                <CardTitle className="flex items-center justify-between">
                  <span>Current Status</span>
                  {isSignedIn ? (
                    <Badge className="bg-green-100 text-green-800 border-green-200">
                      <Clock className="w-3 h-3 mr-1" />
                      Signed In
                    </Badge>
                  ) : (
                    <Badge className="bg-gray-100 text-gray-800 border-gray-200">
                      <Clock className="w-3 h-3 mr-1" />
                      Not Signed In
                    </Badge>
                  )}
                </CardTitle>
                <CardDescription>
                  {isSignedIn 
                    ? `You signed in at ${new Date(signInTime!).toLocaleTimeString()}`
                    : 'Ready to start your workday'
                  }
                </CardDescription>
              </CardHeader>
              <CardContent>
                <div className="space-y-4">
                  {/* Location Status */}
                  <div className="flex items-center justify-between p-4 bg-gray-50 rounded-lg">
                    <div>
                      <p className="font-medium text-gray-900">Location Verification</p>
                      {getLocationStatus()}
                    </div>
                    <MapPin className="w-8 h-8 text-blue-600" />
                  </div>

                  {/* WiFi Status */}
                  <div className="flex items-center justify-between p-4 bg-gray-50 rounded-lg">
                    <div>
                      <p className="font-medium text-gray-900">Network Connection</p>
                      <p className="text-sm text-gray-600">Checking WiFi...</p>
                    </div>
                    <Wifi className="w-8 h-8 text-green-600" />
                  </div>
                </div>
              </CardContent>
            </Card>
          )}

          {/* Profile Section */}
          {activeSection === 'profile' && (
            <Card className="bg-white/70 backdrop-blur-sm border-gray-200/50 shadow-lg">
              <CardHeader className="text-center pb-4">
                <CardTitle className="text-xl font-bold text-gray-900">My Profile</CardTitle>
                <CardDescription>Manage your profile information</CardDescription>
              </CardHeader>
              <CardContent className="space-y-6">
                  {/* Profile Picture */}
                  <div className="flex flex-col items-center space-y-4">
                    <div className="relative group">
                      <Avatar className="w-24 h-24 ring-4 ring-gray-200 hover:ring-blue-300 transition-all duration-300 shadow-lg">
                        <AvatarImage 
                          src={profilePicture || undefined} 
                          alt="Profile" 
                          onError={(e) => {
                            console.log('Profile image failed to load:', profilePicture);
                            e.currentTarget.style.display = 'none';
                          }}
                          onLoad={() => {
                            console.log('Profile image loaded successfully:', profilePicture);
                          }}
                        />
                        <AvatarFallback className="bg-gradient-to-r from-blue-600 to-purple-600 text-white font-bold text-2xl">
                          {user?.user_metadata?.name?.charAt(0) || user?.email?.charAt(0) || 'U'}
                        </AvatarFallback>
                      </Avatar>
                      <label 
                        htmlFor="profile-picture-upload-mobile" 
                        className="absolute -bottom-2 -right-2 bg-blue-600 text-white rounded-full p-2 cursor-pointer hover:bg-blue-700 transition-all duration-200 shadow-lg hover:shadow-xl group-hover:scale-110"
                        title="Change profile picture"
                      >
                        <Camera className="w-4 h-4" />
                      </label>
                      <input
                        id="profile-picture-upload-mobile"
                        type="file"
                        accept="image/*"
                        onChange={handleProfilePictureUpload}
                        className="hidden"
                        disabled={isUploadingPicture}
                      />
                    </div>
                    
                    {isUploadingPicture && (
                      <div className="flex items-center space-x-2 bg-blue-50 px-3 py-2 rounded-lg">
                        <div className="animate-spin rounded-full h-4 w-4 border-b-2 border-blue-600"></div>
                        <span className="text-sm text-blue-600 font-medium">Uploading profile picture...</span>
                      </div>
                    )}
                  </div>

                {/* User Information */}
                <div className="space-y-3">
                  <div className="text-center">
                    <h3 className="text-lg font-semibold text-gray-900">
                      {user?.user_metadata?.name || 'Employee User'}
                    </h3>
                    <p className="text-sm text-gray-500">{user?.email}</p>
                    <Badge variant="secondary" className="mt-2">
                      Employee
                    </Badge>
                  </div>
                </div>

                {/* Upload Instructions */}
                <div className="bg-gray-50/50 rounded-lg p-4">
                  <h4 className="text-sm font-medium text-gray-900 mb-2">Profile Picture</h4>
                  <p className="text-xs text-gray-600">
                    Click the camera icon to upload a new profile picture. 
                    Supported formats: JPG, PNG, GIF. Max size: 5MB.
                  </p>
                </div>
              </CardContent>
            </Card>
          )}

          {/* Location Section */}
          {activeSection === 'location' && (
            <Card className="bg-white/70 backdrop-blur-sm border-gray-200/50">
              <CardHeader>
                <CardTitle className="text-lg">Location Verification</CardTitle>
                <CardDescription>
                  {geofence.settings ? 
                    `Geofence settings: ${geofence.settings.name} (${geofence.settings.radius}m radius)` :
                    'Location verification settings'
                  }
                </CardDescription>
              </CardHeader>
              <CardContent>
                <div className="space-y-4">
                  {/* Location Status */}
                  <div className="flex items-center justify-between p-4 bg-gray-50 rounded-lg">
                    <div>
                      <p className="font-medium text-gray-900">Location Verification</p>
                      {getLocationStatus()}
                    </div>
                    <MapPin className="w-8 h-8 text-blue-600" />
                  </div>

                  {/* Available Location Methods */}
                  <div className="p-4 bg-gray-50 rounded-lg">
                    <p className="font-medium text-gray-900 mb-2">Available Location Methods:</p>
                    <div className="space-y-2">
                      {methods.map((method, index) => (
                        <div key={index} className="flex items-center justify-between">
                          <div className="flex items-center gap-2">
                            {method.name === 'GPS Location' && <Globe className="w-4 h-4 text-green-600" />}
                            {method.name === 'WiFi Network' && <Wifi className="w-4 h-4 text-blue-600" />}
                            {method.name === 'IP Geolocation' && <MapPin className="w-4 h-4 text-purple-600" />}
                            {method.name === 'Time-based' && <Clock className="w-4 h-4 text-orange-600" />}
                            <span className="text-sm">{method.name}</span>
                          </div>
                          <Badge 
                            variant={method.available ? "default" : "secondary"}
                            className="text-xs"
                          >
                            {method.available ? method.accuracy : 'unavailable'}
                          </Badge>
                        </div>
                      ))}
                    </div>
                  </div>

                  {/* Geofence Status */}
                  {geofence.settings && (
                    <div className="flex items-center justify-between p-4 bg-gray-50 rounded-lg">
                      <div>
                        <p className="font-medium text-gray-900">Geofence Status</p>
                        <p className="text-sm text-gray-600">
                          {geofence.settings.is_active 
                            ? `Active - Must be within ${geofence.settings.radius}m of ${geofence.settings.name}`
                            : 'Inactive - Location verification not required'
                          }
                        </p>
                      </div>
                      <div className={`w-3 h-3 rounded-full ${
                        geofence.settings.is_active ? 'bg-green-500' : 'bg-gray-400'
                      }`}></div>
                    </div>
                  )}

                  {/* Distance Info */}
                  {locationStatus.distance !== null && geofence.settings && (
                    <div className="flex items-center justify-between p-4 bg-gray-50 rounded-lg">
                      <div>
                        <p className="font-medium text-gray-900">Distance from Office</p>
                        <p className="text-sm text-gray-600">
                          {Math.round(locationStatus.distance)}m from {geofence.settings.name}
                        </p>
                      </div>
                      <Badge 
                        variant={locationStatus.withinGeofence ? "default" : "destructive"}
                        className="text-xs"
                      >
                        {locationStatus.withinGeofence ? 'Within Range' : 'Outside Range'}
                      </Badge>
                    </div>
                  )}
                </div>
              </CardContent>
            </Card>
          )}

          {/* QR Code Section */}
          {activeSection === 'qr' && (
            <Card className="bg-white/70 backdrop-blur-sm border-gray-200/50">
              <CardHeader>
                <CardTitle className="text-lg">QR Code Verification</CardTitle>
                <CardDescription>
                  Use QR code as a backup method when GPS is unavailable.
                </CardDescription>
              </CardHeader>
              <CardContent>
                <QRCodeLocation
                  onLocationVerified={(location) => {
                    checkGeofenceStatus({ lat: location.lat, lng: location.lng });
                  }}
                  userLocation={location}
                />
              </CardContent>
            </Card>
          )}

          {/* Activity Section */}
          {activeSection === 'activity' && (
            <Card className="bg-white/70 backdrop-blur-sm border-gray-200/50">
              <CardHeader>
                <CardTitle>Today's Activity</CardTitle>
                <CardDescription>Your attendance summary for today</CardDescription>
              </CardHeader>
              <CardContent>
                <div className="grid grid-cols-2 gap-4">
                  <div className="text-center">
                    <p className="text-2xl font-bold text-green-600">
                      {signInTime ? new Date(signInTime).toLocaleTimeString() : '--:--'}
                    </p>
                    <p className="text-sm text-gray-600">Sign In Time</p>
                  </div>
                  <div className="text-center">
                    <p className="text-2xl font-bold text-red-600">--:--</p>
                    <p className="text-sm text-gray-600">Sign Out Time</p>
                  </div>
                  <div className="text-center">
                    <p className="text-2xl font-bold text-blue-600">
                      {signInTime ? Math.floor((Date.now() - new Date(signInTime).getTime()) / (1000 * 60 * 60)) : 0}h
                    </p>
                    <p className="text-sm text-gray-600">Hours Worked</p>
                  </div>
                  <div className="text-center">
                    <p className="text-2xl font-bold text-purple-600">
                      GPS
                    </p>
                    <p className="text-sm text-gray-600">Verification</p>
                  </div>
                </div>
              </CardContent>
            </Card>
          )}

          {/* Check In/Out Section - Always Visible on Mobile */}
          <div className="grid grid-cols-1 gap-6">
            {/* Check In Card */}
            <Card className="bg-white/70 backdrop-blur-sm border-gray-200/50">
              <CardHeader>
                <CardTitle className="text-lg flex items-center justify-between">
                  <span>Check In</span>
                  {isSignedIn ? (
                    <Badge className="bg-green-100 text-green-800 border-green-200">
                      <Clock className="w-3 h-3 mr-1" />
                      Signed In
                    </Badge>
                  ) : signOutTime ? (
                    <Badge className="bg-orange-100 text-orange-800 border-orange-200">
                      <Clock className="w-3 h-3 mr-1" />
                      Signed Out
                    </Badge>
                  ) : (
                    <Badge className="bg-gray-100 text-gray-800 border-gray-200">
                      <Clock className="w-3 h-3 mr-1" />
                      Not Signed In
                    </Badge>
                  )}
                </CardTitle>
                <CardDescription>
                  {isSignedIn 
                    ? `You signed in at ${signInTime ? new Date(signInTime).toLocaleTimeString() : '--:--'}`
                    : signOutTime 
                    ? `You signed out at ${new Date(signOutTime).toLocaleTimeString()}. You can sign in again.`
                    : "Sign in to start your workday"
                  }
                </CardDescription>
              </CardHeader>
              <CardContent>
                <div className="space-y-2">
                  {isSignedIn ? (
                    <Button 
                      disabled
                      className="w-full bg-gray-400 cursor-not-allowed"
                    >
                      {buttonStatus.text}
                    </Button>
                  ) : (
                    <Button 
                      onClick={handleSignIn}
                      disabled={isLoading || buttonStatus.disabled}
                      className={`w-full ${
                        buttonStatus.disabled 
                          ? 'bg-gray-400 cursor-not-allowed' 
                          : 'bg-green-600 hover:bg-green-700'
                      }`}
                    >
                      {isLoading ? "Signing In..." : buttonStatus.text}
                    </Button>
                  )}
                  <Button 
                    onClick={async () => {
                      console.log('🔍 Debug: Checking current status...');
                      console.log('🔍 Current state:', { 
                        isSignedIn, 
                        signInTime, 
                        signOutTime, 
                        user: user?.id,
                        today: getGhanaDate()
                      });
                      
                      // Check attendance records
                      const today = getGhanaDate();
                      const { data, error } = await supabase
                        .from('attendance')
                        .select('*')
                        .eq('user_id', user?.id)
                        .eq('date', today);
                      
                      console.log('🔍 Attendance records for today:', { data, error });
                      
                      // Check geofence settings
                      const { data: geofenceData, error: geofenceError } = await supabase
                        .from('geofence_settings')
                        .select('*')
                        .eq('is_active', true)
                        .single();
                      
                      console.log('🔍 Geofence settings:', { geofenceData, geofenceError });
                      
                      // Check current location
                      console.log('🔍 Current location:', location);
                      console.log('🔍 Location methods:', methods);
                      
                      // If you have location, show the correct coordinates to use
                      if (location) {
                        console.log('🔍 To fix geofence, use these coordinates:', {
                          latitude: location.lat,
                          longitude: location.lng,
                          radius: 100
                        });
                        
                        toast({
                          title: "Your Location Coordinates",
                          description: `Lat: ${location.lat.toFixed(6)}, Lng: ${location.lng.toFixed(6)}`,
                        });
                      }
                      
                      toast({
                        title: "Debug Info",
                        description: `Found ${data?.length || 0} attendance records. Check console for details.`,
                      });
                    }}
                    variant="outline"
                    size="sm"
                    className="w-full text-xs"
                  >
                    Debug Status
                  </Button>
                  <Button 
                    onClick={async () => {
                      console.log('🔍 Manually refreshing sign-in status...');
                      await checkSignInStatus();
                      toast({
                        title: "Status Refreshed",
                        description: "Sign-in status has been refreshed. Check console for details.",
                      });
                    }}
                    variant="outline"
                    size="sm"
                    className="w-full text-xs bg-blue-100 hover:bg-blue-200 text-blue-800 border-blue-300"
                  >
                    Refresh Status
                  </Button>
                </div>
              </CardContent>
            </Card>

            {/* Check Out Card */}
            <Card className="bg-white/70 backdrop-blur-sm border-gray-200/50">
              <CardHeader>
                <CardTitle className="text-lg">Check Out</CardTitle>
                <CardDescription>
                  {isSignedIn 
                    ? "Sign out to end your workday"
                    : "You need to check in first"
                  }
                </CardDescription>
              </CardHeader>
              <CardContent>
                {isSignedIn ? (
                  <div className="space-y-2">
                    <Button 
                      onClick={handleSignOut}
                      disabled={isLoading}
                      className="w-full bg-red-600 hover:bg-red-700"
                    >
                      {isLoading ? "Signing Out..." : "Check Out"}
                    </Button>
                    <Button 
                      onClick={async () => {
                        console.log('🔍 Debug: Testing sign-out functionality');
                        console.log('🔍 Current state:', { isSignedIn, signInTime, signOutTime, user: user?.id });
                        
                        // Test direct database query
                        const today = getGhanaDate();
                        const { data, error } = await supabase
                          .from('attendance')
                          .select('*')
                          .eq('user_id', user?.id)
                          .eq('date', today);
                        
                        console.log('🔍 Attendance records for today:', { data, error });
                        
                        // Test geofence calculation
                        if (geofence.settings && location) {
                          const testDistance = calculateDistance(
                            geofence.settings.latitude,
                            geofence.settings.longitude,
                            location.lat,
                            location.lng
                          );
                          
                          console.log('🔍 Test distance calculation:', {
                            geofence: { lat: geofence.settings.latitude, lng: geofence.settings.longitude },
                            userLocation: location,
                            calculatedDistance: testDistance,
                            shouldBeWithin: testDistance <= 100
                          });
                          
                          // Show the correct coordinates to use
                          toast({
                            title: "Your Location Coordinates",
                            description: `Lat: ${location.lat.toFixed(6)}, Lng: ${location.lng.toFixed(6)}`,
                          });
                        }
                        
                        toast({
                          title: "Debug Info",
                          description: `Found ${data?.length || 0} attendance records. Check console for details.`,
                        });
                      }}
                      variant="outline"
                      size="sm"
                      className="w-full text-xs"
                    >
                      Debug Sign-Out
                    </Button>
                    
                    {/* Reset Button for Testing */}
                    <Button 
                      onClick={async () => {
                        if (!user) return;
                        
                        const today = getGhanaDate();
                        
                        try {
                          // Delete today's attendance record
                          const { error } = await supabase
                            .from('attendance')
                            .delete()
                            .eq('user_id', user.id)
                            .eq('date', today);
                          
                          if (error) {
                            console.error('Reset error:', error);
                            toast({
                              title: "Reset Failed",
                              description: "Failed to reset attendance record",
                              variant: "destructive",
                            });
                          } else {
                            // Reset local state
                            setIsSignedIn(false);
                            setSignInTime(null);
                            setSignOutTime(null);
                            
                            console.log('✅ Attendance reset successful');
                            
                            toast({
                              title: "Reset Successful",
                              description: "Attendance record cleared. You can now test check-in/check-out again.",
                            });
                          }
                        } catch (error) {
                          console.error('Reset error:', error);
                          toast({
                            title: "Reset Failed",
                            description: "Failed to reset attendance record",
                            variant: "destructive",
                          });
                        }
                      }}
                      variant="outline"
                      size="sm"
                      className="w-full text-xs bg-yellow-100 hover:bg-yellow-200 text-yellow-800 border-yellow-300"
                    >
                      🔄 Reset for Testing
                    </Button>
                  </div>
                ) : (
                  <div className="space-y-2">
                    <Button 
                      disabled
                      className="w-full bg-gray-400 cursor-not-allowed"
                    >
                      Check In First
                    </Button>
                    <Button 
                      onClick={async () => {
                        console.log('🔍 Debug: Why is check-out disabled?');
                        console.log('🔍 Current state:', { 
                          isSignedIn, 
                          signInTime, 
                          signOutTime, 
                          user: user?.id,
                          today: getGhanaDate()
                        });
                        
                        // Check if there are any attendance records
                        const today = getGhanaDate();
                        const { data, error } = await supabase
                          .from('attendance')
                          .select('*')
                          .eq('user_id', user?.id)
                          .eq('date', today);
                        
                        console.log('🔍 Attendance records for today:', { data, error });
                        
                        toast({
                          title: "Debug Info",
                          description: `Found ${data?.length || 0} records. Check console for details.`,
                        });
                      }}
                      variant="outline"
                      size="sm"
                      className="w-full text-xs"
                    >
                      Debug Why Disabled
                    </Button>
                  </div>
                )}
              </CardContent>
            </Card>
          </div>

          {/* Today's Activity Section - Always Visible on Mobile */}
          <Card className="bg-white/70 backdrop-blur-sm border-gray-200/50">
            <CardHeader>
              <CardTitle>Today's Activity</CardTitle>
              <CardDescription>Your attendance summary for today</CardDescription>
            </CardHeader>
            <CardContent>
              <div className="grid grid-cols-2 gap-4">
                <div className="text-center">
                  <p className="text-xl font-bold text-green-600">
                    {signInTime ? new Date(signInTime).toLocaleTimeString() : '--:--'}
                  </p>
                  <p className="text-sm text-gray-600">Sign In Time</p>
                </div>
                <div className="text-center">
                  <p className="text-xl font-bold text-red-600">
                    {signOutTime ? new Date(signOutTime).toLocaleTimeString() : '--:--'}
                  </p>
                  <p className="text-sm text-gray-600">Sign Out Time</p>
                </div>
                <div className="text-center">
                  <p className="text-xl font-bold text-blue-600">
                    {signInTime ? Math.floor((Date.now() - new Date(signInTime).getTime()) / (1000 * 60 * 60)) : 0}h
                  </p>
                  <p className="text-sm text-gray-600">Hours Worked</p>
                </div>
                <div className="text-center">
                  <p className="text-xl font-bold text-purple-600">
                    GPS
                  </p>
                  <p className="text-sm text-gray-600">Verification</p>
                </div>
              </div>
            </CardContent>
          </Card>
        </div>

        {/* Desktop Layout */}
        <div className="hidden lg:block space-y-6">
          {/* Welcome Section - Full Width */}
          <Card className="bg-gradient-to-r from-blue-600 to-purple-600 text-white border-0 shadow-lg">
            <CardContent className="p-8">
              <div className="flex items-center space-x-6">
                <div className="w-24 h-24 bg-white/20 rounded-full flex items-center justify-center cursor-pointer hover:scale-105 transition-transform duration-200" onClick={handleProfilePictureClick}>
                  <Avatar className="w-20 h-20 ring-2 ring-white/30">
                    <AvatarImage src={profilePicture || undefined} alt="Profile" />
                    <AvatarFallback className="bg-white/20 text-white font-bold text-2xl">
                      {user?.user_metadata?.name?.charAt(0) || user?.email?.charAt(0) || 'U'}
                    </AvatarFallback>
                  </Avatar>
                </div>
                <div className="flex-1">
                  <h2 className="text-3xl font-bold mb-2">
                    Welcome back, {user?.user_metadata?.name || 'Employee'}! 👋
                  </h2>
                  <p className="text-blue-100 text-lg mb-4">
                    Ready to start your workday? Let's get you signed in and track your attendance.
                  </p>
                  <div className="flex items-center space-x-4">
                    <Badge variant="secondary" className="bg-white/20 text-white border-white/30 text-sm px-3 py-1">
                      Employee
                    </Badge>
                    <span className="text-blue-100 text-sm">
                      {currentTime.toLocaleDateString()} • {currentTime.toLocaleTimeString()}
                    </span>
                  </div>
                </div>
                <div className="text-right">
                  <div className="text-blue-100 text-sm">
                    <p>Today's Date</p>
                    <p className="font-semibold">{currentTime.toLocaleDateString()}</p>
                  </div>
                  <div className="text-blue-100 text-sm mt-2">
                    <p>Current Time</p>
                    <p className="font-semibold">{currentTime.toLocaleTimeString()}</p>
                  </div>
                </div>
              </div>
            </CardContent>
          </Card>

          {/* Desktop Content Sections */}
          <div className="space-y-6">
            {/* Status Section */}
            {activeSection === 'status' && (
              <Card className="bg-white/70 backdrop-blur-sm border-gray-200/50">
                <CardHeader>
                  <CardTitle className="flex items-center justify-between">
                    <span>Current Status</span>
                    {isSignedIn ? (
                      <Badge className="bg-green-100 text-green-800 border-green-200">
                        <Clock className="w-3 h-3 mr-1" />
                        Signed In
                      </Badge>
                    ) : (
                      <Badge className="bg-gray-100 text-gray-800 border-gray-200">
                        <Clock className="w-3 h-3 mr-1" />
                        Not Signed In
                      </Badge>
                    )}
                  </CardTitle>
                  <CardDescription>
                    {isSignedIn 
                      ? `You signed in at ${new Date(signInTime!).toLocaleTimeString()}`
                      : 'Ready to start your workday'
                    }
                  </CardDescription>
                </CardHeader>
                <CardContent>
                  <div className="space-y-4">
                    {/* Location Status */}
                    <div className="flex items-center justify-between p-4 bg-gray-50 rounded-lg">
                      <div>
                        <p className="font-medium text-gray-900">Location Verification</p>
                        {getLocationStatus()}
                      </div>
                      <MapPin className="w-8 h-8 text-blue-600" />
                    </div>

                    {/* WiFi Status */}
                    <div className="flex items-center justify-between p-4 bg-gray-50 rounded-lg">
                      <div>
                        <p className="font-medium text-gray-900">Network Connection</p>
                        <p className="text-sm text-gray-600">Checking WiFi...</p>
                      </div>
                      <Wifi className="w-8 h-8 text-green-600" />
                    </div>
                  </div>
                </CardContent>
              </Card>
            )}

            {/* Profile Section */}
            {activeSection === 'profile' && (
              <Card className="bg-white/70 backdrop-blur-sm border-gray-200/50 shadow-lg">
                <CardHeader className="text-center pb-4">
                  <CardTitle className="text-xl font-bold text-gray-900">My Profile</CardTitle>
                  <CardDescription>Manage your profile information</CardDescription>
                </CardHeader>
                <CardContent className="space-y-6">
                  {/* Profile Picture */}
                  <div className="flex flex-col items-center space-y-4">
                    <div className="relative group">
                      <Avatar className="w-24 h-24 ring-4 ring-gray-200 hover:ring-blue-300 transition-all duration-300 shadow-lg">
                        <AvatarImage 
                          src={profilePicture || undefined} 
                          alt="Profile" 
                          onError={(e) => {
                            console.log('Profile image failed to load:', profilePicture);
                            e.currentTarget.style.display = 'none';
                          }}
                          onLoad={() => {
                            console.log('Profile image loaded successfully:', profilePicture);
                          }}
                        />
                        <AvatarFallback className="bg-gradient-to-r from-blue-600 to-purple-600 text-white font-bold text-2xl">
                          {user?.user_metadata?.name?.charAt(0) || user?.email?.charAt(0) || 'U'}
                        </AvatarFallback>
                      </Avatar>
                      <label 
                        htmlFor="profile-picture-upload" 
                        className="absolute -bottom-2 -right-2 bg-blue-600 text-white rounded-full p-2 cursor-pointer hover:bg-blue-700 transition-all duration-200 shadow-lg hover:shadow-xl group-hover:scale-110"
                        title="Change profile picture"
                      >
                        <Camera className="w-4 h-4" />
                      </label>
                      <input
                        id="profile-picture-upload"
                        type="file"
                        accept="image/*"
                        onChange={handleProfilePictureUpload}
                        className="hidden"
                        disabled={isUploadingPicture}
                      />
                    </div>
                    
                    {isUploadingPicture && (
                      <div className="flex items-center space-x-2 bg-blue-50 px-3 py-2 rounded-lg">
                        <div className="animate-spin rounded-full h-4 w-4 border-b-2 border-blue-600"></div>
                        <span className="text-sm text-blue-600 font-medium">Uploading profile picture...</span>
                      </div>
                    )}
                  </div>

                  {/* User Information */}
                  <div className="space-y-3">
                    <div className="text-center">
                      <h3 className="text-lg font-semibold text-gray-900">
                        {user?.user_metadata?.name || 'Employee User'}
                      </h3>
                      <p className="text-sm text-gray-500">{user?.email}</p>
                      <Badge variant="secondary" className="mt-2">
                        Employee
                      </Badge>
                    </div>
                  </div>

                  {/* Upload Instructions */}
                  <div className="bg-gray-50/50 rounded-lg p-4">
                    <h4 className="text-sm font-medium text-gray-900 mb-2">Profile Picture</h4>
                    <p className="text-xs text-gray-600">
                      Click the camera icon to upload a new profile picture. 
                      Supported formats: JPG, PNG, GIF. Max size: 5MB.
                    </p>
                  </div>
                </CardContent>
              </Card>
            )}

            {/* Location Section */}
            {activeSection === 'location' && (
              <Card className="bg-white/70 backdrop-blur-sm border-gray-200/50">
                <CardHeader>
                  <CardTitle className="text-lg">Location Verification</CardTitle>
                  <CardDescription>
                    {geofence.settings ? 
                      `Geofence settings: ${geofence.settings.name} (${geofence.settings.radius}m radius)` :
                      'Location verification settings'
                    }
                  </CardDescription>
                </CardHeader>
                <CardContent>
                  <div className="space-y-4">
                    {/* Location Status */}
                    <div className="flex items-center justify-between p-4 bg-gray-50 rounded-lg">
                      <div>
                        <p className="font-medium text-gray-900">Location Verification</p>
                        {getLocationStatus()}
                      </div>
                      <MapPin className="w-8 h-8 text-blue-600" />
                    </div>

                    {/* Available Location Methods */}
                    <div className="p-4 bg-gray-50 rounded-lg">
                      <p className="font-medium text-gray-900 mb-2">Available Location Methods:</p>
                      <div className="space-y-2">
                        {methods.map((method, index) => (
                          <div key={index} className="flex items-center justify-between">
                            <div className="flex items-center gap-2">
                              {method.name === 'GPS Location' && <Globe className="w-4 h-4 text-green-600" />}
                              {method.name === 'WiFi Network' && <Wifi className="w-4 h-4 text-blue-600" />}
                              {method.name === 'IP Geolocation' && <MapPin className="w-4 h-4 text-purple-600" />}
                              {method.name === 'Time-based' && <Clock className="w-4 h-4 text-orange-600" />}
                              <span className="text-sm">{method.name}</span>
                            </div>
                            <Badge 
                              variant={method.available ? "default" : "secondary"}
                              className="text-xs"
                            >
                              {method.available ? method.accuracy : 'unavailable'}
                            </Badge>
                          </div>
                        ))}
                      </div>
                    </div>

                    {/* Geofence Status */}
                    {geofence.settings && (
                      <div className="flex items-center justify-between p-4 bg-gray-50 rounded-lg">
                        <div>
                          <p className="font-medium text-gray-900">Geofence Status</p>
                          <p className="text-sm text-gray-600">
                            {geofence.settings.is_active 
                              ? `Active - Must be within ${geofence.settings.radius}m of ${geofence.settings.name}`
                              : 'Inactive - Location verification not required'
                            }
                          </p>
                        </div>
                        <div className={`w-3 h-3 rounded-full ${
                          geofence.settings.is_active ? 'bg-green-500' : 'bg-gray-400'
                        }`}></div>
                      </div>
                    )}

                    {/* Distance Info */}
                    {locationStatus.distance !== null && geofence.settings && (
                      <div className="flex items-center justify-between p-4 bg-gray-50 rounded-lg">
                        <div>
                          <p className="font-medium text-gray-900">Distance from Office</p>
                          <p className="text-sm text-gray-600">
                            {Math.round(locationStatus.distance)}m from {geofence.settings.name}
                          </p>
                        </div>
                        <Badge 
                          variant={locationStatus.withinGeofence ? "default" : "destructive"}
                          className="text-xs"
                        >
                          {locationStatus.withinGeofence ? 'Within Range' : 'Outside Range'}
                        </Badge>
                      </div>
                    )}
                  </div>
                </CardContent>
              </Card>
            )}

            {/* QR Code Section */}
            {activeSection === 'qr' && (
              <Card className="bg-white/70 backdrop-blur-sm border-gray-200/50">
                <CardHeader>
                  <CardTitle className="text-lg">QR Code Verification</CardTitle>
                  <CardDescription>
                    Use QR code as a backup method when GPS is unavailable.
                  </CardDescription>
                </CardHeader>
                <CardContent>
                  <QRCodeLocation
                    onLocationVerified={(location) => {
                      checkGeofenceStatus({ lat: location.lat, lng: location.lng });
                    }}
                    userLocation={location}
                  />
                </CardContent>
              </Card>
            )}
          </div>

          {/* Check In/Out Section - Always Visible on Desktop */}
          <div className="grid grid-cols-1 xl:grid-cols-2 gap-6">
            {/* Check In Card */}
            <Card className="bg-white/70 backdrop-blur-sm border-gray-200/50">
              <CardHeader>
                <CardTitle className="text-lg">Check In</CardTitle>
                <CardDescription>
                  {isSignedIn 
                    ? "You are already signed in"
                    : "Sign in to start your workday"
                  }
                </CardDescription>
              </CardHeader>
              <CardContent>
                {isSignedIn ? (
                  <Button 
                    disabled
                    className="w-full bg-gray-400 cursor-not-allowed"
                  >
                    Already Signed In
                  </Button>
                ) : (
                  <Button 
                    onClick={handleSignIn}
                    disabled={isLoading || buttonStatus.disabled}
                    className={`w-full ${
                      buttonStatus.disabled 
                        ? 'bg-gray-400 cursor-not-allowed' 
                        : 'bg-green-600 hover:bg-green-700'
                    }`}
                  >
                    {isLoading ? "Signing In..." : buttonStatus.text}
                  </Button>
                )}
              </CardContent>
            </Card>

            {/* Check Out Card */}
            <Card className="bg-white/70 backdrop-blur-sm border-gray-200/50">
              <CardHeader>
                <CardTitle className="text-lg">Check Out</CardTitle>
                <CardDescription>
                  {isSignedIn 
                    ? "Sign out to end your workday"
                    : "You need to check in first"
                  }
                </CardDescription>
              </CardHeader>
              <CardContent>
                {isSignedIn ? (
                  <Button 
                    onClick={handleSignOut}
                    disabled={isLoading}
                    className="w-full bg-red-600 hover:bg-red-700"
                  >
                    {isLoading ? "Signing Out..." : "Check Out"}
                  </Button>
                ) : (
                  <Button 
                    disabled
                    className="w-full bg-gray-400 cursor-not-allowed"
                  >
                    Check In First
                  </Button>
                )}
              </CardContent>
            </Card>
          </div>

          {/* Today's Activity Section - Always Visible on Desktop */}
          <Card className="bg-white/70 backdrop-blur-sm border-gray-200/50">
            <CardHeader>
              <CardTitle>Today's Activity</CardTitle>
              <CardDescription>Your attendance summary for today</CardDescription>
            </CardHeader>
            <CardContent>
              <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
                <div className="text-center">
                  <p className="text-2xl font-bold text-green-600">
                    {signInTime ? new Date(signInTime).toLocaleTimeString() : '--:--'}
                  </p>
                  <p className="text-sm text-gray-600">Sign In Time</p>
                </div>
                <div className="text-center">
                  <p className="text-2xl font-bold text-red-600">--:--</p>
                  <p className="text-sm text-gray-600">Sign Out Time</p>
                </div>
                <div className="text-center">
                  <p className="text-2xl font-bold text-blue-600">
                    {signInTime ? Math.floor((Date.now() - new Date(signInTime).getTime()) / (1000 * 60 * 60)) : 0}h
                  </p>
                  <p className="text-sm text-gray-600">Hours Worked</p>
                </div>
                <div className="text-center">
                  <p className="text-2xl font-bold text-purple-600">
                    GPS
                  </p>
                  <p className="text-sm text-gray-600">Verification</p>
                </div>
              </div>
            </CardContent>
          </Card>
        </div>
      </div>

      {/* Profile Picture Modal */}
      {isProfilePictureModalOpen && profilePicture && (
        <div className="fixed inset-0 bg-black/50 z-50 flex items-center justify-center p-4" onClick={() => setIsProfilePictureModalOpen(false)}>
          <div className="bg-white rounded-lg p-6 max-w-md w-full" onClick={(e) => e.stopPropagation()}>
            <div className="flex items-center justify-between mb-4">
              <h3 className="text-lg font-semibold text-gray-900">Profile Picture</h3>
              <Button
                variant="ghost"
                size="sm"
                onClick={() => setIsProfilePictureModalOpen(false)}
                className="p-2"
              >
                <X className="w-5 h-5" />
              </Button>
            </div>
            <div className="flex justify-center">
              <img 
                src={profilePicture} 
                alt="Profile" 
                className="max-w-full max-h-96 object-contain rounded-lg shadow-lg"
                onError={(e) => {
                  console.log('Modal image failed to load:', profilePicture);
                  e.currentTarget.style.display = 'none';
                }}
              />
            </div>
            <div className="mt-4 text-center">
              <p className="text-sm text-gray-600">
                {user?.user_metadata?.name || 'Employee User'}
              </p>
              <p className="text-xs text-gray-500">{user?.email}</p>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};

export default EmployeeDashboard;