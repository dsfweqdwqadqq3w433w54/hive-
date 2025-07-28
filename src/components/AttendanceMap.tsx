
import { useState } from 'react';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Badge } from "@/components/ui/badge";
import { Switch } from "@/components/ui/switch";
import { MapPin, Settings, Save, Users, Wifi, AlertTriangle } from 'lucide-react';
import { useGeofence } from '@/hooks/useGeofence';
import { useAttendance } from '@/hooks/useAttendance';
import { useAuth } from '@/contexts/AuthContext';
import SimpleMap from './GoogleMap';
import { toast } from 'sonner';

const AttendanceMap = () => {
  const { user } = useAuth();
  const { settings, loading, updateGeofence } = useGeofence();
  const { records } = useAttendance();
  const [geofenceRadius, setGeofenceRadius] = useState(settings?.radius || 100);
  const [geofenceLatitude, setGeofenceLatitude] = useState(settings?.latitude || 6.6885);
  const [geofenceLongitude, setGeofenceLongitude] = useState(settings?.longitude || -1.6244);
  const [geofenceName, setGeofenceName] = useState(settings?.name || 'Kumasi Hive');
  const [geofenceActive, setGeofenceActive] = useState<boolean>(settings?.is_active || true);
  const [wifiEnabled, setWifiEnabled] = useState(true);

  const handleSaveGeofence = async () => {
    if (!settings) return;
    
    try {
      const success = await updateGeofence({
        name: geofenceName,
        latitude: geofenceLatitude,
        longitude: geofenceLongitude,
        radius: geofenceRadius,
        is_active: geofenceActive
      });

      if (success) {
        toast.success('Geofence settings updated successfully');
      } else {
        toast.error('Failed to update geofence settings');
      }
    } catch (error) {
      toast.error('Failed to update geofence settings');
    }
  };

  const handleLocationSelect = (location: { lat: number; lng: number }) => {
    setGeofenceLatitude(location.lat);
    setGeofenceLongitude(location.lng);
  };

  const presentCount = records.filter(r => r.status === 'present').length;
  const lateCount = records.filter(r => r.status === 'late').length;

  // Convert attendance records to staff locations for map
  const staffLocations = records
    .filter(r => r.location_lat && r.location_lng)
    .map(record => ({
      id: record.id,
      name: `Staff ${record.id.slice(0, 8)}`,
      lat: record.location_lat!,
      lng: record.location_lng!,
      status: record.status as 'present' | 'late' | 'absent'
    }));

  if (loading) {
    return (
      <div className="flex items-center justify-center h-64">
        <div className="animate-pulse">Loading geofence data...</div>
      </div>
    );
  }

  return (
    <div className="grid lg:grid-cols-2 gap-6">
      {/* Map Visualization */}
      <SimpleMap
        center={{ lat: geofenceLatitude, lng: geofenceLongitude }}
        radius={geofenceRadius}
        onLocationSelect={handleLocationSelect}
        isAdmin={user?.user_metadata?.role === 'admin'}
        staffLocations={staffLocations}
      />

      {/* Settings Panel */}
      <div className="space-y-6">
        {/* Geofencing Settings */}
        <Card className="bg-white/70 backdrop-blur-sm border-gray-200/50">
          <CardHeader>
            <CardTitle className="flex items-center gap-2">
              <Settings className="w-5 h-5 text-purple-600" />
              Geofencing Configuration
            </CardTitle>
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
              className="w-full bg-purple-600 hover:bg-purple-700"
            >
              <Save className="w-4 h-4 mr-2" />
              Update Geofence Settings
            </Button>
          </CardContent>
        </Card>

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
  );
};

export default AttendanceMap;
