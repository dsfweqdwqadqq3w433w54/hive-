
import { useState, useEffect } from 'react';
import { supabase } from '@/integrations/supabase/client';

export interface GeofenceSettings {
  id: string;
  name: string;
  latitude: number;
  longitude: number;
  radius: number;
  is_active: boolean;
}

export const useGeofence = () => {
  const [settings, setSettings] = useState<GeofenceSettings | null>(null);
  const [loading, setLoading] = useState(true); // Start with loading true
  const [error, setError] = useState<string | null>(null);

  const fetchGeofence = async () => {
    try {
      setLoading(true);
      setError(null);
      
      console.log('Fetching geofence settings...');
      
      const { data, error: fetchError } = await supabase
        .from('geofence_settings')
        .select('*')
        .eq('is_active', true)
        .single();

      console.log('Geofence fetch result:', { data, error: fetchError });

      if (fetchError) {
        if (fetchError.code === 'PGRST116') {
          // No active geofence found, use default
          console.log('No geofence found, using default settings');
          setSettings({
            id: 'default',
            name: 'Kumasi Hive',
            latitude: 6.6885,
            longitude: -1.6244,
            radius: 100,
            is_active: true
          });
        } else {
          console.error('Geofence fetch error:', fetchError);
          throw fetchError;
        }
      } else {
        console.log('Geofence settings loaded:', data);
        setSettings(data);
      }
    } catch (err) {
      console.error('Error fetching geofence settings:', err);
      setError('Failed to fetch geofence settings');
      // Fallback to default settings
      setSettings({
        id: 'default',
        name: 'Kumasi Hive',
        latitude: 6.6885,
        longitude: -1.6244,
        radius: 100,
        is_active: true
      });
    } finally {
      setLoading(false);
    }
  };

  const updateGeofence = async (updates: Partial<GeofenceSettings>) => {
    try {
      setLoading(true);
      setError(null);

      if (!settings?.id || settings.id === 'default') {
        // Create new geofence settings
        const { data, error: insertError } = await supabase
          .from('geofence_settings')
          .insert([{
            name: updates.name || 'Kumasi Hive',
            latitude: updates.latitude || 6.6885,
            longitude: updates.longitude || -1.6244,
            radius: updates.radius || 100,
            is_active: true
          }])
          .select()
          .single();

        if (insertError) throw insertError;
        setSettings(data);
      } else {
        // Update existing geofence settings
        const { data, error: updateError } = await supabase
          .from('geofence_settings')
          .update(updates)
          .eq('id', settings.id)
          .select()
          .single();

        if (updateError) throw updateError;
        setSettings(data);
      }

      return true;
    } catch (err) {
      console.error('Error updating geofence settings:', err);
      setError('Failed to update geofence settings');
      return false;
    } finally {
      setLoading(false);
    }
  };

  // Initialize on mount
  useEffect(() => {
    console.log('useGeofence: Initializing...');
    fetchGeofence();
  }, []);

  return { settings, loading, error, refetch: fetchGeofence, updateGeofence };
};
