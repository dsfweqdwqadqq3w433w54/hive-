
import { useState, useEffect, useCallback } from 'react';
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

export const useAttendance = (date?: string, fetchAll?: boolean) => {
  const [records, setRecords] = useState<AttendanceRecord[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  const fetchAttendance = useCallback(async () => {
    try {
      setLoading(true);
      setError(null);
      
      // Check if Supabase client is properly initialized
      if (!supabase) {
        throw new Error('Supabase client not initialized');
      }

      // Check authentication status
      const { data: { session } } = await supabase.auth.getSession();
      if (!session) {
        console.warn('No active session found for attendance fetch');
      }
      
      let query = supabase
        .from('attendance')
        .select('*')
        .order('date', { ascending: false });

      if (fetchAll) {
        // Fetch all records for analytics
      } else if (date) {
        query = query.eq('date', date);
      } else {
        // Get today's records by default - use Ghana timezone
        const now = new Date();
        const ghanaTime = new Date(now.toLocaleString("en-US", {timeZone: "Africa/Accra"}));
        const today = ghanaTime.toISOString().split('T')[0];
        query = query.eq('date', today);
      }

      console.log('Fetching attendance for date:', date || 'today');

      // Add timeout protection
      const timeoutPromise = new Promise<never>((_, reject) => 
        setTimeout(() => reject(new Error('Request timeout after 15 seconds')), 15000)
      );

      const result = await Promise.race([query, timeoutPromise]);
      const { data, error } = result;

      if (error) {
        console.error('Supabase attendance query error:', error);
        throw new Error(`Database error: ${error.message}`);
      }
      
      console.log('Attendance fetched successfully:', data?.length || 0, 'records');
      setRecords(data || []);
    } catch (err) {
      console.error('Attendance fetch error:', err);
      const errorMessage = err instanceof Error ? err.message : 'Failed to fetch attendance';
      setError(errorMessage);
      setRecords([]);
    } finally {
      setLoading(false);
    }
  }, [date, fetchAll]);

  useEffect(() => {
    fetchAttendance();
  }, [fetchAttendance]);

  return { records, loading, error, refetch: fetchAttendance };
};
