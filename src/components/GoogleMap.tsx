import { useEffect, useState } from 'react';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { MapPin, Navigation, LocateIcon, AlertTriangle } from 'lucide-react';

interface SimpleMapProps {
  center: { lat: number; lng: number };
  radius: number;
  userLocation?: { lat: number; lng: number } | null;
  onLocationSelect?: (location: { lat: number; lng: number }) => void;
  isAdmin?: boolean;
  staffLocations?: Array<{
    id: string;
    name: string;
    lat: number;
    lng: number;
    status: 'present' | 'late' | 'absent';
  }>;
}

const SimpleMap = ({ 
  center, 
  radius, 
  userLocation, 
  onLocationSelect, 
  isAdmin = false,
  staffLocations = []
}: SimpleMapProps) => {
  const [distance, setDistance] = useState<number | null>(null);
  const [isWithinGeofence, setIsWithinGeofence] = useState<boolean>(false);

  // Calculate distance and geofence status
  useEffect(() => {
    if (!userLocation) return;

    // Haversine formula to calculate distance
    const R = 6371000; // Earth's radius in meters
    const dLat = (userLocation.lat - center.lat) * Math.PI / 180;
    const dLng = (userLocation.lng - center.lng) * Math.PI / 180;
    const a = Math.sin(dLat/2) * Math.sin(dLat/2) + 
              Math.cos(center.lat * Math.PI / 180) * Math.cos(userLocation.lat * Math.PI / 180) * 
              Math.sin(dLng/2) * Math.sin(dLng/2);
    const c = 2 * Math.atan2(Math.sqrt(a), Math.sqrt(1-a));
    const distanceInMeters = R * c;
    
    setDistance(distanceInMeters);
    setIsWithinGeofence(distanceInMeters <= radius);
  }, [userLocation, center, radius]);

  const handleMapClick = (event: React.MouseEvent<HTMLDivElement>) => {
    if (!isAdmin || !onLocationSelect) return;
    
    const rect = event.currentTarget.getBoundingClientRect();
    const x = event.clientX - rect.left;
    const y = event.clientY - rect.top;
    
    // Convert click position to approximate coordinates
    // This is a simplified conversion - in real Google Maps this would be more accurate
    const latOffset = (y - rect.height / 2) / (rect.height / 2) * 0.01;
    const lngOffset = (x - rect.width / 2) / (rect.width / 2) * 0.01;
    
    onLocationSelect({
      lat: center.lat + latOffset,
      lng: center.lng + lngOffset
    });
  };

  return (
    <Card className="bg-white/70 backdrop-blur-sm border-gray-200/50">
      <CardHeader>
        <CardTitle className="flex items-center gap-2">
          <MapPin className="w-5 h-5 text-blue-600" />
          Location Map
        </CardTitle>
        <CardDescription>
          {isAdmin ? 'Click on map to set office location' : 'Your location relative to the office'}
        </CardDescription>
      </CardHeader>
      <CardContent>
        <div className="relative">
          {/* Simple Map Visualization */}
          <div 
            className="relative w-full h-96 bg-gradient-to-br from-blue-50 to-green-50 rounded-lg overflow-hidden border-2 border-gray-200 cursor-pointer"
            onClick={handleMapClick}
          >
            {/* Geofence Circle */}
            <div 
              className="absolute border-4 border-blue-300 border-dashed rounded-full opacity-60"
              style={{
                width: `${Math.min(radius * 2, 300)}px`,
                height: `${Math.min(radius * 2, 300)}px`,
                left: '50%',
                top: '50%',
                transform: 'translate(-50%, -50%)'
              }}
            ></div>
            
            {/* Office Marker */}
            <div className="absolute w-8 h-8 bg-blue-600 rounded-full flex items-center justify-center shadow-lg transform -translate-x-1/2 -translate-y-1/2"
                 style={{ left: '50%', top: '50%' }}>
              <MapPin className="w-5 h-5 text-white" />
            </div>
            
            {/* User Location Marker */}
            {userLocation && (
              <div 
                className={`absolute w-6 h-6 rounded-full flex items-center justify-center shadow-lg transform -translate-x-1/2 -translate-y-1/2 ${
                  isWithinGeofence ? 'bg-green-500' : 'bg-red-500'
                }`}
                style={{ 
                  left: `${50 + (userLocation.lat - center.lat) * 10000}%`, 
                  top: `${50 + (userLocation.lng - center.lng) * 10000}%` 
                }}
              >
                <div className="w-3 h-3 bg-white rounded-full"></div>
              </div>
            )}
            
            {/* Staff Location Dots */}
            {staffLocations.slice(0, 5).map((staff, index) => {
              const color = staff.status === 'present' ? 'bg-green-500' : 
                           staff.status === 'late' ? 'bg-orange-500' : 'bg-red-500';
              
              return (
                <div
                  key={staff.id}
                  className={`absolute w-4 h-4 ${color} rounded-full shadow-lg`}
                  style={{
                    left: `${50 + (index - 2) * 15}%`,
                    top: `${50 + (index - 2) * 10}%`,
                    transform: 'translate(-50%, -50%)'
                  }}
                ></div>
              );
            })}
          </div>
          
          {/* Map Controls */}
          <div className="absolute top-4 right-4 flex flex-col gap-2">
            <Button
              size="sm"
              variant="outline"
              className="bg-white/90 backdrop-blur-sm"
              disabled={!userLocation}
            >
              <LocateIcon className="w-4 h-4" />
            </Button>
            <Button
              size="sm"
              variant="outline"
              className="bg-white/90 backdrop-blur-sm"
            >
              <Navigation className="w-4 h-4" />
            </Button>
          </div>

          {/* Distance Info */}
          {distance !== null && (
            <div className="absolute bottom-4 left-4 bg-white/90 backdrop-blur-sm rounded-lg p-3 shadow-lg">
              <div className="space-y-1">
                <p className="text-sm font-medium">Distance from Office</p>
                <p className="text-lg font-bold text-blue-600">
                  {Math.round(distance)}m
                </p>
                <Badge 
                  variant={isWithinGeofence ? "default" : "destructive"}
                  className="text-xs"
                >
                  {isWithinGeofence ? 'Within Geofence' : 'Outside Geofence'}
                </Badge>
              </div>
            </div>
          )}

          {/* Legend */}
          <div className="absolute bottom-4 right-4 bg-white/90 backdrop-blur-sm rounded-lg p-3 shadow-lg">
            <div className="space-y-2 text-sm">
              <div className="flex items-center gap-2">
                <div className="w-3 h-3 bg-blue-600 rounded-full"></div>
                <span>Office</span>
              </div>
              <div className="flex items-center gap-2">
                <div className="w-3 h-3 bg-green-500 rounded-full"></div>
                <span>You</span>
              </div>
              <div className="flex items-center gap-2">
                <div className="w-3 h-3 bg-green-500 rounded-full"></div>
                <span>Staff Present</span>
              </div>
              <div className="flex items-center gap-2">
                <div className="w-3 h-3 bg-orange-500 rounded-full"></div>
                <span>Staff Late</span>
              </div>
            </div>
          </div>

          {/* Google Maps Integration Notice */}
          <div className="absolute top-4 left-4 bg-yellow-50 border border-yellow-200 rounded-lg p-3 shadow-lg">
            <div className="flex items-center gap-2">
              <AlertTriangle className="w-4 h-4 text-yellow-600" />
              <div className="text-xs">
                <p className="font-medium text-yellow-800">Google Maps Integration</p>
                <p className="text-yellow-700">For real maps, add Google Maps API key</p>
              </div>
            </div>
          </div>
        </div>
      </CardContent>
    </Card>
  );
};

export default SimpleMap; 