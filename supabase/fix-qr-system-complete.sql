-- Complete QR Code System Fix
-- Run this in your Supabase SQL Editor

-- First, let's clean up any existing QR tables
DROP TABLE IF EXISTS public.qr_scans CASCADE;
DROP TABLE IF EXISTS public.qr_codes CASCADE;

-- Create the QR codes table
CREATE TABLE public.qr_codes (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  code TEXT NOT NULL UNIQUE,
  valid_date DATE NOT NULL DEFAULT CURRENT_DATE,
  expires_at TIMESTAMP WITH TIME ZONE NOT NULL,
  is_active BOOLEAN DEFAULT TRUE,
  created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW()
);

-- Create QR scans table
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

-- Enable RLS on both tables
ALTER TABLE public.qr_codes ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.qr_scans ENABLE ROW LEVEL SECURITY;

-- Create RLS policies for qr_codes
CREATE POLICY "Anyone can view active QR codes" 
ON public.qr_codes 
FOR SELECT 
USING (is_active = TRUE);

CREATE POLICY "Admins can manage QR codes" 
ON public.qr_codes 
FOR ALL 
USING (
  EXISTS (
    SELECT 1 FROM public.profiles p 
    WHERE p.user_id = auth.uid() AND p.role = 'admin'
  )
);

-- Create RLS policies for qr_scans
CREATE POLICY "Users can view their own QR scans" 
ON public.qr_scans 
FOR SELECT 
USING (auth.uid() = user_id);

CREATE POLICY "Users can create their own QR scans" 
ON public.qr_scans 
FOR INSERT 
WITH CHECK (auth.uid() = user_id);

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
CREATE INDEX idx_qr_codes_valid_date ON public.qr_codes(valid_date);
CREATE INDEX idx_qr_codes_expires_at ON public.qr_codes(expires_at);
CREATE INDEX idx_qr_codes_is_active ON public.qr_codes(is_active);
CREATE INDEX idx_qr_scans_user_id ON public.qr_scans(user_id);
CREATE INDEX idx_qr_scans_scan_time ON public.qr_scans(scan_time);
CREATE INDEX idx_qr_scans_status ON public.qr_scans(status);

-- Insert some sample QR codes for testing
INSERT INTO public.qr_codes (code, valid_date, expires_at, is_active) VALUES
('HIVE-TEST-CODE-1', CURRENT_DATE, NOW() + INTERVAL '5 minutes', TRUE),
('HIVE-TEST-CODE-2', CURRENT_DATE, NOW() + INTERVAL '5 minutes', TRUE),
('HIVE-SAMPLE-CODE', CURRENT_DATE, NOW() + INTERVAL '5 minutes', TRUE);

-- Create a function to generate QR codes
CREATE OR REPLACE FUNCTION public.generate_qr_code()
RETURNS TEXT
LANGUAGE plpgsql
SECURITY DEFINER
AS $$
DECLARE
  v_code TEXT;
  v_timestamp TEXT;
  v_random TEXT;
BEGIN
  -- Create a unique code
  v_timestamp := to_char(EXTRACT(EPOCH FROM NOW()), 'FM999999999');
  v_random := substr(md5(random()::text), 1, 4);
  v_code := 'HIVE-' || v_timestamp || '-' || upper(v_random);
  
  -- Insert the code
  INSERT INTO public.qr_codes (code, valid_date, expires_at)
  VALUES (v_code, CURRENT_DATE, NOW() + INTERVAL '5 minutes');
  
  RETURN v_code;
END;
$$;

-- Create a function to validate QR codes
CREATE OR REPLACE FUNCTION public.validate_qr_code(p_code TEXT)
RETURNS BOOLEAN
LANGUAGE plpgsql
SECURITY DEFINER
AS $$
DECLARE
  v_exists BOOLEAN;
BEGIN
  -- Check if code exists and is valid
  SELECT EXISTS (
    SELECT 1 FROM public.qr_codes 
    WHERE code = p_code 
    AND valid_date = CURRENT_DATE 
    AND expires_at > NOW()
    AND is_active = TRUE
  ) INTO v_exists;
  
  RETURN v_exists;
END;
$$;

-- Grant necessary permissions
GRANT USAGE ON SCHEMA public TO authenticated;
GRANT ALL ON public.qr_codes TO authenticated;
GRANT ALL ON public.qr_scans TO authenticated;

-- Verify the setup
SELECT 'QR Codes Count' as info, COUNT(*) as count FROM public.qr_codes;
SELECT 'QR Scans Count' as info, COUNT(*) as count FROM public.qr_scans; 