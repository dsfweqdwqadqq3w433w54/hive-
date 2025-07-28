import { useState, useEffect } from 'react';

interface IPLocation {
  lat: number;
  lng: number;
  city: string;
  country: string;
  accuracy: 'high' | 'medium' | 'low';
}

export const useIPLocation = () => {
  const [location, setLocation] = useState<IPLocation | null>(null);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const getLocationFromIP = async () => {
    setLoading(true);
    setError(null);

    try {
      // Try multiple free IP geolocation services
      const services = [
        'https://ipapi.co/json/',
        'https://ip-api.com/json/',
        'https://api.ipify.org?format=json'
      ];

      for (const service of services) {
        try {
          const response = await fetch(service);
          const data = await response.json();
          
          if (data.latitude && data.longitude) {
            setLocation({
              lat: data.latitude,
              lng: data.longitude,
              city: data.city || 'Unknown',
              country: data.country || 'Unknown',
              accuracy: 'medium'
            });
            setLoading(false);
            return;
          }
        } catch (err) {
          console.log(`Service ${service} failed, trying next...`);
          continue;
        }
      }
      
      throw new Error('All IP geolocation services failed');
    } catch (err) {
      setError('Failed to get location from IP');
      setLoading(false);
    }
  };

  useEffect(() => {
    getLocationFromIP();
  }, []);

  return { location, loading, error, refetch: getLocationFromIP };
}; 