
import { useState, useEffect } from 'react';
import { supabase } from '@/integrations/supabase/client';

interface StaffMember {
  id: string;
  user_id: string;
  full_name: string | null;
  role: string | null;
  email: string | null;
  avatar_url: string | null;
  created_at: string;
  updated_at: string;
}

export const useStaff = () => {
  const [staff, setStaff] = useState<StaffMember[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  const fetchStaff = async () => {
    try {
      setLoading(true);
      setError(null);

      console.log('🔍 Fetching staff from database...');

      // Add timeout protection
      const timeoutPromise = new Promise<never>((_, reject) => 
        setTimeout(() => reject(new Error('Request timeout')), 10000)
      );

      const fetchPromise = supabase
        .from('profiles')
        .select('id, user_id, full_name, role, email, avatar_url, created_at, updated_at')
        .order('full_name', { ascending: true });

      const result = await Promise.race([fetchPromise, timeoutPromise]);
      const { data, error: fetchError } = result;

      if (fetchError) {
        console.error('❌ Error fetching staff:', fetchError);
        setError(fetchError.message);
        setStaff([]);
        return;
      }

      const validStaff = data || [];
      console.log('✅ Staff fetched successfully:', validStaff.length, 'members');
      console.log('📋 Sample staff member:', validStaff[0]);
      setStaff(validStaff);
    } catch (err) {
      console.error('❌ Unexpected error fetching staff:', err);
      setError(err instanceof Error ? err.message : 'Failed to fetch staff');
      setStaff([]);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchStaff();
  }, []);

  return { staff, loading, error, refetch: fetchStaff };
};
