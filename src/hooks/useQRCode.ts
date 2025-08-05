import { useState, useEffect, useCallback } from 'react';
import { supabase } from '@/integrations/supabase/client';

export interface QRCodeData {
  id: string;
  code: string;
  valid_date: string;
  expires_at: string;
  is_active: boolean;
  created_at: string;
}

export interface QRScanData {
  id: string;
  qr_code_id: string;
  user_id: string;
  scan_time: string;
  status: string;
  location_lat: number | null;
  location_lng: number | null;
  verification_method: string;
  created_at: string;
}

export const useQRCode = () => {
  const [currentQR, setCurrentQR] = useState<QRCodeData | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  // Generate a new QR code
  const generateQRCode = useCallback(async () => {
    try {
      setLoading(true);
      setError(null);
      
      console.log('Generating QR code...');
      
      // Create a unique code
      const timestamp = Date.now().toString(36);
      const random = Math.random().toString(36).substring(2, 6).toUpperCase();
      const code = `HIVE-${timestamp}-${random}`;
      
      console.log('Generated code:', code);
      
      const { data: insertData, error: insertError } = await supabase
        .from('qr_codes')
        .insert({
          code,
          valid_date: new Date().toISOString().split('T')[0],
          expires_at: new Date(Date.now() + 5 * 60 * 1000).toISOString(),
          is_active: true
        })
        .select()
        .single();

      if (insertError) {
        console.error('Insert error:', insertError);
        throw insertError;
      }
      
      console.log('QR code created:', insertData);
      setCurrentQR(insertData);
      return insertData;
    } catch (err) {
      console.error('QR code generation error:', err);
      const errorMessage = err instanceof Error ? err.message : 'Failed to generate QR code';
      setError(errorMessage);
      throw err;
    } finally {
      setLoading(false);
    }
  }, []);

  // Validate a QR code
  const validateQRCode = async (code: string, userLocation?: { lat: number; lng: number }) => {
    try {
      console.log('Validating QR code:', code);
      
      const now = new Date();
      const today = now.toISOString().split('T')[0];

      const { data, error } = await supabase
        .from('qr_codes')
        .select('*')
        .eq('code', code)
        .eq('valid_date', today)
        .gte('expires_at', now.toISOString())
        .eq('is_active', true)
        .single();

      if (error) {
        if (error.code === 'PGRST116') {
          await logQRScan(code, 'failed', userLocation);
          return { valid: false, reason: 'QR code not found or expired' };
        }
        throw error;
      }

      await logQRScan(code, 'success', userLocation, data.id);
      return { valid: true, data };
    } catch (err) {
      console.error('QR validation error:', err);
      await logQRScan(code, 'failed', userLocation);
      return { valid: false, reason: 'Validation failed' };
    }
  };

  // Log QR scan to database
  const logQRScan = async (
    code: string, 
    status: 'success' | 'failed', 
    userLocation?: { lat: number; lng: number },
    qrCodeId?: string
  ) => {
    try {
      const { data: { user } } = await supabase.auth.getUser();
      if (!user) {
        console.log('No user found for QR scan logging');
        return;
      }

      const scanData = {
        qr_code_id: qrCodeId || null,
        user_id: user.id,
        status,
        location_lat: userLocation?.lat || null,
        location_lng: userLocation?.lng || null,
        verification_method: 'qr_code'
      };

      console.log('Logging QR scan:', scanData);

      const { error: logError } = await supabase
        .from('qr_scans')
        .insert(scanData);

      if (logError) {
        console.error('Failed to log QR scan:', logError);
      } else {
        console.log('QR scan logged successfully');
      }
    } catch (err) {
      console.error('Error logging QR scan:', err);
    }
  };

  // Get current active QR code
  const getCurrentQRCode = useCallback(async () => {
    try {
      setLoading(true);
      setError(null);
      
      console.log('Getting current QR code...');
      
      const now = new Date();
      const today = now.toISOString().split('T')[0];

      const { data, error } = await supabase
        .from('qr_codes')
        .select('*')
        .eq('valid_date', today)
        .gte('expires_at', now.toISOString())
        .eq('is_active', true)
        .order('created_at', { ascending: false })
        .limit(1)
        .single();

      if (error) {
        if (error.code === 'PGRST116') {
          console.log('No active QR code found, generating new one');
          return await generateQRCode();
        }
        throw error;
      }

      console.log('Current QR code loaded:', data);
      setCurrentQR(data);
      setError(null);

      return data;
    } catch (err) {
      console.error('Get current QR code error:', err);
      const errorMessage = err instanceof Error ? err.message : 'Failed to get QR code';
      setError(errorMessage);
      throw err;
    } finally {
      setLoading(false);
    }
  }, [generateQRCode]);

  // Get recent QR scans
  const getRecentQRScans = async () => {
    try {
      console.log('Getting recent QR scans...');
      
      const { data, error } = await supabase
        .from('qr_scans')
        .select(`
          *,
          profiles:user_id(full_name),
          qr_codes:qr_code_id(code)
        `)
        .order('scan_time', { ascending: false })
        .limit(10);

      if (error) {
        console.error('Get recent scans error:', error);
        throw error;
      }

      console.log('Recent scans loaded:', data);
      return data;
    } catch (err) {
      console.error('Get recent QR scans error:', err);
      return [];
    }
  };

  // Get time remaining for current QR code
  const getTimeRemaining = useCallback(() => {
    if (!currentQR) return 0;
    
    const now = new Date();
    const expiresAt = new Date(currentQR.expires_at);
    const remaining = Math.max(0, expiresAt.getTime() - now.getTime());
    
    return Math.floor(remaining / 1000); // Return seconds
  }, [currentQR]);

  // Auto-refresh QR code when it expires
  useEffect(() => {
    if (!currentQR) return;

    const interval = setInterval(() => {
      const remaining = getTimeRemaining();
      if (remaining <= 0) {
        console.log('QR code expired, generating new one');
        generateQRCode();
      }
    }, 1000);

    return () => clearInterval(interval);
  }, [currentQR, getTimeRemaining, generateQRCode]);

  // Initialize with current QR code
  useEffect(() => {
    console.log('useQRCode: Initializing...');
    getCurrentQRCode();
  }, [getCurrentQRCode]);

  return {
    currentQR,
    loading,
    error,
    generateQRCode,
    validateQRCode,
    getTimeRemaining,
    getCurrentQRCode,
    getRecentQRScans
  };
}; 