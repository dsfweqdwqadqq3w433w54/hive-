import { useState, useEffect } from 'react';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Clock, MapPin, Wifi, QrCode, LogOut, CheckCircle, AlertTriangle, XCircle, Globe } from 'lucide-react';
import { useAuth } from '@/contexts/AuthContext';
import { useGeofence } from '@/hooks/useGeofence';
import { useMultiLocation } from '@/hooks/useMultiLocation';
import { supabase } from '@/integrations/supabase/client';
import { useToast } from '@/hooks/use-toast';
import QRCodeLocation from '@/components/QRCodeLocation';

const EmployeeDashboard = () => {
  const { user, signOut } = useAuth();
  const geofence = useGeofence();
  const { location, methods, loading: locationLoading } = useMultiLocation();
  const { toast } = useToast();
  const [currentTime, setCurrentTime] = useState(new Date());
  const [isSignedIn, setIsSignedIn] = useState(false);
  const [signInTime, setSignInTime] = useState<string | null>(null);
  const [isLoading, setIsLoading] = useState(false);
  const [locationStatus, setLocationStatus] = useState<{
    withinGeofence: boolean;
    distance: number | null;
    error: string | null;
  }>({
    withinGeofence: false,
    distance: null,
    error: null
  });

  useEffect(() => {
    const timer = setInterval(() => {
      setCurrentTime(new Date());
    }, 1000);
    return () => clearInterval(timer);
  }, []);

  useEffect(() => {
    if (location && geofence.settings) {
      checkGeofenceStatus(location);
    }
  }, [location, geofence.settings]);

  const checkGeofenceStatus = async (userLocation: { lat: number; lng: number }) => {
    if (!geofence.settings) return;

    try {
      const { data, error } = await supabase.rpc('is_within_geofence', {
        user_lat: userLocation.lat,
        user_lng: userLocation.lng
      });

      if (error) throw error;

      // Calculate distance for display
      const distance = calculateDistance(
        geofence.settings.latitude,
        geofence.settings.longitude,
        userLocation.lat,
        userLocation.lng
      );

      setLocationStatus({
        withinGeofence: data as boolean,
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
  };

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

  useEffect(() => {
    checkSignInStatus();
  }, [user]);

  const checkSignInStatus = async () => {
    if (!user) return;

    const today = getGhanaDate();
    const { data, error } = await supabase
      .from('attendance')
      .select('*')
      .eq('user_id', user.id)
      .eq('date', today)
      .maybeSingle();

    if (!error && data) {
      setIsSignedIn(data.sign_out_time === null);
      setSignInTime(data.sign_in_time);
    }
  };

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
    if (!user) return;

    setIsLoading(true);

    try {
      const today = getGhanaDate();

      const { data, error } = await supabase.rpc('sign_out_with_server_time', {
        p_user_id: user.id,
        p_date: today
      });

      if (error) throw error;

      if (data && data.length > 0 && data[0].success) {
        setIsSignedIn(false);
        setSignInTime(null);
        
        // Refresh the status to ensure UI is consistent
        await checkSignInStatus();
        
        toast({
          title: "Signed Out Successfully",
          description: `Have a great day! You worked ${data[0].total_hours.toFixed(1)} hours using Ghana time.`,
        });
      } else {
        toast({
          title: "Sign Out Failed",
          description: "No active attendance record found for today.",
          variant: "destructive",
        });
      }
    } catch (error) {
      console.error('Sign out error:', error);
      toast({
        title: "Sign Out Failed",
        description: "Failed to sign out. Please try again.",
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
    
    if (availableMethods.length === 0) {
      return {
        disabled: true,
        text: "No Location Available",
        description: "Enable GPS or connect to office network"
      };
    }

    if (geofence.settings?.is_active && !locationStatus.withinGeofence) {
      return {
        disabled: true,
        text: "Outside Geofence",
        description: `Must be within ${geofence.settings.radius}m of ${geofence.settings.name}`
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
      <div className="bg-white/80 backdrop-blur-sm border-b border-gray-200/50 sticky top-0 z-50">
        <div className="max-w-4xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="flex justify-between items-center h-16">
            <div className="flex items-center space-x-4">
              <div className="w-10 h-10 bg-gradient-to-r from-blue-600 to-purple-600 rounded-lg flex items-center justify-center">
                <MapPin className="w-5 h-5 text-white" />
              </div>
              <div>
                <h1 className="text-xl font-bold text-gray-900">Employee Portal</h1>
                <p className="text-sm text-gray-500">Welcome, {user?.user_metadata?.name || user?.email}</p>
              </div>
            </div>
            <div className="flex items-center space-x-4">
              <div className="text-right">
                <p className="text-sm font-medium text-gray-900">
                  {currentTime.toLocaleDateString()}
                </p>
                <p className="text-sm text-gray-500">
                  {currentTime.toLocaleTimeString()}
                </p>
              </div>
              <Button 
                variant="outline" 
                size="sm" 
                onClick={signOut}
                className="flex items-center gap-2"
              >
                <LogOut className="w-4 h-4" />
                Sign Out
              </Button>
            </div>
          </div>
        </div>
      </div>

      <div className="max-w-4xl mx-auto px-4 sm:px-6 lg:px-8 py-8">
        {/* Status Card */}
        <Card className="bg-white/70 backdrop-blur-sm border-gray-200/50 mb-8">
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

        {/* Action Buttons */}
        <div className="grid gap-4 md:grid-cols-2">
          <Card className="bg-white/70 backdrop-blur-sm border-gray-200/50">
            <CardHeader>
              <CardTitle className="text-lg">Internet Sign In/Out</CardTitle>
              <CardDescription>
                {buttonStatus.description}
              </CardDescription>
            </CardHeader>
            <CardContent>
              {isSignedIn ? (
                <Button 
                  onClick={handleSignOut}
                  disabled={isLoading}
                  className="w-full bg-red-600 hover:bg-red-700"
                >
                  {isLoading ? "Signing Out..." : "Sign Out"}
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

          <Card className="bg-white/70 backdrop-blur-sm border-gray-200/50">
            <CardHeader>
              <CardTitle className="text-lg">QR Code Backup</CardTitle>
              <CardDescription>
                Use QR code as a backup method when GPS is unavailable.
              </CardDescription>
            </CardHeader>
            <CardContent>
              <Button 
                variant="outline" 
                className="w-full flex items-center gap-2"
                disabled
              >
                <QrCode className="w-4 h-4" />
                Scan QR Code (Coming Soon)
              </Button>
            </CardContent>
          </Card>
        </div>

        {/* Geofence Information */}
        {geofence.settings && (
          <Card className="bg-white/70 backdrop-blur-sm border-gray-200/50">
            <CardHeader>
              <CardTitle className="text-lg">Location Verification</CardTitle>
              <CardDescription>
                Geofence settings: {geofence.settings.name} ({geofence.settings.radius}m radius)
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

                {/* Distance Info */}
                {locationStatus.distance !== null && (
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

        {/* QR Code Alternative */}
        <QRCodeLocation 
          onLocationVerified={(location) => {
            // Handle QR code location verification
            checkGeofenceStatus({ lat: location.lat, lng: location.lng });
          }}
        />

        {/* Today's Activity */}
        <Card className="bg-white/70 backdrop-blur-sm border-gray-200/50 mt-8">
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
  );
};

export default EmployeeDashboard;