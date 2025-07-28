import { useState, useEffect } from 'react';
import { useIPLocation } from './useIPLocation';
import { useWiFiLocation } from './useWiFiLocation';

interface LocationMethod {
  name: string;
  accuracy: 'high' | 'medium' | 'low';
  available: boolean;
  location?: { lat: number; lng: number };
}

export const useMultiLocation = () => {
  const [location, setLocation] = useState<{ lat: number; lng: number } | null>(null);
  const [methods, setMethods] = useState<LocationMethod[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  const { location: ipLocation, loading: ipLoading } = useIPLocation();
  const { wifiInfo, loading: wifiLoading } = useWiFiLocation();

  useEffect(() => {
    const checkAllMethods = async () => {
      setLoading(true);
      const availableMethods: LocationMethod[] = [];

      // 1. GPS Location (HTML5 Geolocation)
      try {
        if (navigator.geolocation) {
          const position = await new Promise<GeolocationPosition>((resolve, reject) => {
            navigator.geolocation.getCurrentPosition(resolve, reject, {
              enableHighAccuracy: true,
              timeout: 10000,
              maximumAge: 60000
            });
          });

          const gpsLocation = {
            lat: position.coords.latitude,
            lng: position.coords.longitude
          };

          availableMethods.push({
            name: 'GPS Location',
            accuracy: 'high',
            available: true,
            location: gpsLocation
          });

          // Use GPS as primary location
          setLocation(gpsLocation);
        }
      } catch (err) {
        availableMethods.push({
          name: 'GPS Location',
          accuracy: 'high',
          available: false
        });
      }

      // 2. IP Geolocation
      if (ipLocation) {
        availableMethods.push({
          name: 'IP Geolocation',
          accuracy: 'medium',
          available: true,
          location: { lat: ipLocation.lat, lng: ipLocation.lng }
        });

        // Use IP location if GPS not available
        if (!location) {
          setLocation({ lat: ipLocation.lat, lng: ipLocation.lng });
        }
      } else {
        availableMethods.push({
          name: 'IP Geolocation',
          accuracy: 'medium',
          available: false
        });
      }

      // 3. WiFi Network Detection
      if (wifiInfo?.isAtOffice) {
        availableMethods.push({
          name: 'WiFi Network',
          accuracy: 'medium',
          available: true,
          location: { lat: 6.6885, lng: -1.6244 } // Office coordinates
        });

        // Use WiFi location if others not available
        if (!location) {
          setLocation({ lat: 6.6885, lng: -1.6244 });
        }
      } else {
        availableMethods.push({
          name: 'WiFi Network',
          accuracy: 'medium',
          available: false
        });
      }

      // 4. Time-based verification (working hours)
      const now = new Date();
      const hour = now.getHours();
      const isWorkingHours = hour >= 8 && hour <= 18;
      
      availableMethods.push({
        name: 'Time-based',
        accuracy: 'low',
        available: isWorkingHours,
        location: isWorkingHours ? { lat: 6.6885, lng: -1.6244 } : undefined
      });

      setMethods(availableMethods);
      setLoading(false);

      if (!location) {
        setError('No location method available');
      }
    };

    checkAllMethods();
  }, [ipLocation, wifiInfo]);

  const getBestLocation = () => {
    const availableMethods = methods.filter(m => m.available && m.location);
    
    if (availableMethods.length === 0) return null;
    
    // Prioritize by accuracy
    const highAccuracy = availableMethods.filter(m => m.accuracy === 'high');
    const mediumAccuracy = availableMethods.filter(m => m.accuracy === 'medium');
    const lowAccuracy = availableMethods.filter(m => m.accuracy === 'low');
    
    return (highAccuracy[0] || mediumAccuracy[0] || lowAccuracy[0])?.location || null;
  };

  return {
    location: getBestLocation(),
    methods,
    loading: loading || ipLoading || wifiLoading,
    error,
    refetch: () => {
      setLocation(null);
      setError(null);
      setLoading(true);
    }
  };
}; 