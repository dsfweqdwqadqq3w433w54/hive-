
import { useState, useEffect } from 'react';
import { supabase } from '@/integrations/supabase/client';

export interface Staff {
  id: string;
  user_id: string;
  full_name: string | null;
  role: string | null;
  created_at: string;
  updated_at: string;
}

export const useStaff = () => {
  const [staff, setStaff] = useState<Staff[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  const fetchStaff = async () => {
    try {
      setLoading(true);
      console.log('Fetching staff data...');
      
      const { data, error } = await supabase
        .from('profiles')
        .select('*')
        .order('full_name');

      console.log('Staff fetch result:', { data, error });

      if (error) throw error;
      setStaff(data || []);
    } catch (err) {
      console.error('Staff fetch error:', err);
      setError(err instanceof Error ? err.message : 'Failed to fetch staff');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchStaff();
  }, []);

  return { staff, loading, error, refetch: fetchStaff };
};
