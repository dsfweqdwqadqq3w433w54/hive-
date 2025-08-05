
import { useState, useEffect } from 'react';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Badge } from "@/components/ui/badge";
import { Switch } from "@/components/ui/switch";
import { MapPin, Settings, Save, Users, Wifi, AlertTriangle, Shield, Eye, EyeOff } from 'lucide-react';
import { useGeofence } from '@/hooks/useGeofence';
import { useAttendance } from '@/hooks/useAttendance';
import { useAuth } from '@/contexts/AuthContext';
import SimpleMap from './GoogleMap';
import { toast } from 'sonner';

const AttendanceMap = () => {
  const { user } = useAuth();
  const { settings, loading, updateGeofence } = useGeofence();
  const { records } = useAttendance();
  const [geofenceRadius, setGeofenceRadius] = useState(100);
  const [geofenceLatitude, setGeofenceLatitude] = useState(6.6885);
  const [geofenceLongitude, setGeofenceLongitude] = useState(-1.6244);
  const [geofenceName, setGeofenceName] = useState('Kumasi Hive');
  const [geofenceActive, setGeofenceActive] = useState<boolean>(true);
  const [wifiEnabled, setWifiEnabled] = useState(true);
  const [isSaving, setIsSaving] = useState(false);
  const [showSettings, setShowSettings] = useState(false);

  // Check if user is admin
  const isAdmin = user?.user_metadata?.role === 'admin';

  // Update local state when settings load
  useEffect(() => {
    if (settings) {
      setGeofenceRadius(settings.radius || 100);
      setGeofenceLatitude(settings.latitude || 6.6885);
      setGeofenceLongitude(settings.longitude || -1.6244);
      setGeofenceName(settings.name || 'Kumasi Hive');
      setGeofenceActive(settings.is_active || true);
    }
  }, [settings]);

  const handleSaveGeofence = async () => {
    if (!isAdmin) {
      toast.error('Only administrators can update geofence settings');
      return;
    }

    // Validate inputs
    if (!geofenceName.trim()) {
      toast.error('Location name is required');
      return;
    }

    if (geofenceRadius < 50 || geofenceRadius > 500) {
      toast.error('Radius must be between 50 and 500 meters');
      return;
    }

    if (geofenceLatitude < -90 || geofenceLatitude > 90) {
      toast.error('Invalid latitude value');
      return;
    }

    if (geofenceLongitude < -180 || geofenceLongitude > 180) {
      toast.error('Invalid longitude value');
      return;
    }

    setIsSaving(true);
    
    try {
      const success = await updateGeofence({
        name: geofenceName.trim(),
        latitude: geofenceLatitude,
        longitude: geofenceLongitude,
        radius: geofenceRadius,
        is_active: geofenceActive
      });

      if (success) {
        toast.success('Geofence settings updated successfully');
        setShowSettings(false);
      } else {
        toast.error('Failed to update geofence settings');
      }
    } catch (error) {
      toast.error('Failed to update geofence settings');
    } finally {
      setIsSaving(false);
    }
  };

  const handleLocationSelect = (location: { lat: number; lng: number }) => {
    if (!isAdmin) {
      toast.error('Only administrators can update geofence location');
      return;
    }
    setGeofenceLatitude(location.lat);
    setGeofenceLongitude(location.lng);
  };

  const presentCount = records?.filter(r => r.sign_in_time && !r.sign_out_time).length || 0;
  const lateCount = records?.filter(r => {
    if (!r.sign_in_time) return false;
    const signInTime = new Date(r.sign_in_time);
    const nineAM = new Date(signInTime);
    nineAM.setHours(9, 0, 0, 0);
    return signInTime > nineAM;
  }).length || 0;

  // Convert attendance records to staff locations for map
  const staffLocations = records
    ?.filter(r => r.location_lat && r.location_lng)
    .map(record => ({
      id: record.id,
      name: `Staff ${record.id.slice(0, 8)}`,
      lat: record.location_lat!,
      lng: record.location_lng!,
      status: (record.sign_in_time && !record.sign_out_time ? 'present' : 'absent') as 'present' | 'absent' | 'late'
    })) || [];

  if (loading) {
    return (
      <div className="space-y-6">
        <Card className="bg-white/70 backdrop-blur-sm border-gray-200/50">
          <CardContent className="p-6">
            <div className="text-center">
              <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-purple-600 mx-auto mb-4"></div>
              <p className="text-gray-500">Loading geofence data...</p>
            </div>
          </CardContent>
        </Card>
      </div>
    );
  }

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex flex-col sm:flex-row justify-between items-start sm:items-center gap-4">
        <div>
          <h2 className="text-2xl font-bold text-gray-900">Geofencing</h2>
          <p className="text-gray-600">Configure location-based attendance verification</p>
        </div>
        {isAdmin && (
          <Button
            onClick={() => setShowSettings(!showSettings)}
            variant="outline"
            className="flex items-center gap-2"
          >
            {showSettings ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
            {showSettings ? 'Hide Settings' : 'Show Settings'}
          </Button>
        )}
      </div>

      {/* Main Content */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        {/* Map Visualization */}
        <div className="order-2 lg:order-1">
          <SimpleMap
            center={{ lat: geofenceLatitude, lng: geofenceLongitude }}
            radius={geofenceRadius}
            onLocationSelect={handleLocationSelect}
            isAdmin={isAdmin}
            staffLocations={staffLocations}
          />
        </div>
            
        {/* Settings Panel */}
        <div className="space-y-6 order-1 lg:order-2">
          {/* Current Geofence Status */}
          <Card className="bg-white/70 backdrop-blur-sm border-gray-200/50">
            <CardHeader>
              <CardTitle className="flex items-center gap-2">
                <MapPin className="w-5 h-5 text-blue-600" />
                Current Geofence
              </CardTitle>
            </CardHeader>
            <CardContent className="space-y-3">
              <div className="flex items-center justify-between">
                <span className="text-sm font-medium">Location:</span>
                <span className="text-sm text-gray-600">{geofenceName}</span>
              </div>
              <div className="flex items-center justify-between">
                <span className="text-sm font-medium">Coordinates:</span>
                <span className="text-sm text-gray-600">
                  {geofenceLatitude.toFixed(6)}, {geofenceLongitude.toFixed(6)}
                </span>
              </div>
              <div className="flex items-center justify-between">
                <span className="text-sm font-medium">Radius:</span>
                <span className="text-sm text-gray-600">{geofenceRadius}m</span>
              </div>
              <div className="flex items-center justify-between">
                <span className="text-sm font-medium">Status:</span>
                <Badge variant={geofenceActive ? "default" : "secondary"}>
                  {geofenceActive ? 'Active' : 'Inactive'}
                </Badge>
              </div>
            </CardContent>
          </Card>

          {/* Admin Settings */}
          {isAdmin && showSettings && (
            <Card className="bg-white/70 backdrop-blur-sm border-gray-200/50">
              <CardHeader>
                <CardTitle className="flex items-center gap-2">
                  <Shield className="w-5 h-5 text-purple-600" />
                  Admin Configuration
                </CardTitle>
                <CardDescription>
                  Update geofence settings for location-based attendance verification
                </CardDescription>
              </CardHeader>
              <CardContent className="space-y-4">
                {/* Geofence Name */}
                <div>
                  <Label htmlFor="name">Location Name</Label>
                  <Input
                    id="name"
                    type="text"
                    value={geofenceName}
                    onChange={(e) => setGeofenceName(e.target.value)}
                    placeholder="e.g., Kumasi Hive"
                    className="mt-1"
                  />
                </div>

                {/* Latitude */}
                <div>
                  <Label htmlFor="latitude">Latitude</Label>
                  <Input
                    id="latitude"
                    type="number"
                    step="0.00000001"
                    value={geofenceLatitude}
                    onChange={(e) => setGeofenceLatitude(Number(e.target.value))}
                    className="mt-1"
                  />
                </div>

                {/* Longitude */}
                <div>
                  <Label htmlFor="longitude">Longitude</Label>
                  <Input
                    id="longitude"
                    type="number"
                    step="0.00000001"
                    value={geofenceLongitude}
                    onChange={(e) => setGeofenceLongitude(Number(e.target.value))}
                    className="mt-1"
                  />
                </div>

                {/* Radius */}
                <div>
                  <Label htmlFor="radius">Geofence Radius (meters)</Label>
                  <Input
                    id="radius"
                    type="number"
                    value={geofenceRadius}
                    onChange={(e) => setGeofenceRadius(Number(e.target.value))}
                    min="50"
                    max="500"
                    className="mt-1"
                  />
                  <p className="text-xs text-gray-500 mt-1">
                    Recommended: 100-200m for optimal accuracy
                  </p>
                </div>
                
                {/* Active Toggle */}
                <div className="flex items-center justify-between">
                  <div>
                    <Label htmlFor="active">Enable Geofencing</Label>
                    <p className="text-xs text-gray-500">
                      When enabled, employees must be within the geofence to sign in
                    </p>
                  </div>
                  <Switch
                    id="active"
                    checked={geofenceActive}
                    onCheckedChange={(checked: boolean) => setGeofenceActive(checked)}
                  />
                </div>

                <Button 
                  onClick={handleSaveGeofence}
                  disabled={isSaving}
                  className="w-full bg-purple-600 hover:bg-purple-700"
                >
                  <Save className="w-4 h-4 mr-2" />
                  {isSaving ? 'Updating...' : 'Update Geofence Settings'}
                </Button>
              </CardContent>
            </Card>
          )}

          {/* Non-admin message */}
          {!isAdmin && (
            <Card className="bg-white/70 backdrop-blur-sm border-gray-200/50">
              <CardHeader>
                <CardTitle className="flex items-center gap-2">
                  <Shield className="w-5 h-5 text-gray-600" />
                  Access Restricted
                </CardTitle>
              </CardHeader>
              <CardContent>
                <p className="text-sm text-gray-600">
                  Only administrators can modify geofence settings. Contact your admin for configuration changes.
                </p>
              </CardContent>
            </Card>
          )}

          {/* WiFi Verification */}
          <Card className="bg-white/70 backdrop-blur-sm border-gray-200/50">
            <CardHeader>
              <CardTitle className="flex items-center gap-2">
                <Wifi className="w-5 h-5 text-green-600" />
                WiFi Verification
              </CardTitle>
            </CardHeader>
            <CardContent className="space-y-4">
              <div className="flex items-center justify-between">
                <div>
                  <p className="font-medium">WiFi Network Detection</p>
                  <p className="text-sm text-gray-600">Verify attendance via WiFi network</p>
                </div>
                <Switch
                  checked={wifiEnabled}
                  onCheckedChange={setWifiEnabled}
                  disabled={!isAdmin}
                />
              </div>
              
              <div className="p-4 bg-gray-50 rounded-lg">
                <p className="text-sm text-gray-600">
                  <AlertTriangle className="w-4 h-4 inline mr-1" />
                  WiFi verification coming soon. Currently using GPS location verification.
                </p>
              </div>
            </CardContent>
          </Card>

          {/* Statistics */}
          <Card className="bg-white/70 backdrop-blur-sm border-gray-200/50">
            <CardHeader>
              <CardTitle className="flex items-center gap-2">
                <Users className="w-5 h-5 text-blue-600" />
                Location Statistics
              </CardTitle>
            </CardHeader>
            <CardContent>
              <div className="grid grid-cols-2 gap-4">
                <div className="text-center">
                  <p className="text-2xl font-bold text-green-600">{presentCount}</p>
                  <p className="text-sm text-gray-600">Present Today</p>
                </div>
                <div className="text-center">
                  <p className="text-2xl font-bold text-orange-600">{lateCount}</p>
                  <p className="text-sm text-gray-600">Late Today</p>
                </div>
              </div>
            </CardContent>
          </Card>
        </div>
      </div>
    </div>
  );
};

export default AttendanceMap;
