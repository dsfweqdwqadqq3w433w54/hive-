
import { useState, useEffect } from 'react';
import { supabase } from '@/integrations/supabase/client';

export interface AttendanceRecord {
  id: string;
  user_id: string;
  date: string;
  sign_in_time?: string | null;
  sign_out_time?: string | null;
  verified_by?: string | null;
  status?: string;
  verification_method?: string | null;
  location_lat?: number | null;
  location_lng?: number | null;
  total_hours?: number | null;
}

export const useAttendance = (date?: string) => {
  const [records, setRecords] = useState<AttendanceRecord[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  const fetchAttendance = async () => {
    try {
      setLoading(true);
      console.log('Fetching attendance data...');
      
      let query = supabase
        .from('attendance')
        .select('*')
        .order('date', { ascending: false });

      if (date) {
        query = query.eq('date', date);
      } else {
        // Get today's records by default - use Ghana timezone
        const now = new Date();
        const ghanaTime = new Date(now.toLocaleString("en-US", {timeZone: "Africa/Accra"}));
        const today = ghanaTime.toISOString().split('T')[0];
        console.log('Using Ghana date:', today);
        query = query.eq('date', today);
      }

      const { data, error } = await query;
      console.log('Attendance fetch result:', { data, error });

      if (error) throw error;
      setRecords(data || []);
    } catch (err) {
      console.error('Attendance fetch error:', err);
      setError(err instanceof Error ? err.message : 'Failed to fetch attendance');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchAttendance();
  }, [date]);

  return { records, loading, error, refetch: fetchAttendance };
};
