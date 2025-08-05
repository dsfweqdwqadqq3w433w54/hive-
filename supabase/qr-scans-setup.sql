-- QR Scans Table Setup
-- Run this in your Supabase SQL Editor

-- Create QR scans table to track QR code usage
CREATE TABLE public.qr_scans (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  qr_code_id UUID REFERENCES public.qr_codes(id) ON DELETE CASCADE,
  user_id UUID REFERENCES auth.users(id) ON DELETE CASCADE,
  scan_time TIMESTAMP WITH TIME ZONE DEFAULT NOW(),
  status TEXT CHECK (status IN ('success', 'failed')) DEFAULT 'success',
  location_lat DECIMAL(10, 8),
  location_lng DECIMAL(11, 8),
  verification_method TEXT DEFAULT 'qr_code',
  created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW()
);

-- Enable RLS on qr_scans
ALTER TABLE public.qr_scans ENABLE ROW LEVEL SECURITY;

-- Create RLS policies for qr_scans
CREATE POLICY "Users can view their own QR scans" 
ON public.qr_scans 
FOR SELECT 
USING (auth.uid() = user_id);

CREATE POLICY "Users can create their own QR scans" 
ON public.qr_scans 
FOR INSERT 
WITH CHECK (auth.uid() = user_id);

-- Admin policies for viewing all QR scans
CREATE POLICY "Admins can view all QR scans" 
ON public.qr_scans 
FOR SELECT 
USING (
  EXISTS (
    SELECT 1 FROM public.profiles p 
    WHERE p.user_id = auth.uid() AND p.role = 'admin'
  )
);

-- Create indexes for better performance
CREATE INDEX idx_qr_scans_user_id ON public.qr_scans(user_id);
CREATE INDEX idx_qr_scans_scan_time ON public.qr_scans(scan_time);
CREATE INDEX idx_qr_scans_status ON public.qr_scans(status);
CREATE INDEX idx_qr_scans_qr_code_id ON public.qr_scans(qr_code_id);

-- Insert some sample QR codes for testing
INSERT INTO public.qr_codes (code, valid_date, expires_at) VALUES
('HIVE-TEST-CODE-1', CURRENT_DATE, NOW() + INTERVAL '5 minutes'),
('HIVE-TEST-CODE-2', CURRENT_DATE, NOW() + INTERVAL '5 minutes')
ON CONFLICT DO NOTHING; 