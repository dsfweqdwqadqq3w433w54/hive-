-- Create Geofence Settings Table
-- Run this in your Supabase SQL Editor

-- Create geofence_settings table
CREATE TABLE IF NOT EXISTS public.geofence_settings (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  name TEXT NOT NULL DEFAULT 'Kumasi Hive',
  latitude DECIMAL(10, 8) NOT NULL,
  longitude DECIMAL(11, 8) NOT NULL,
  radius INTEGER NOT NULL DEFAULT 100,
  is_active BOOLEAN DEFAULT TRUE,
  created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW(),
  updated_at TIMESTAMP WITH TIME ZONE DEFAULT NOW()
);

-- Enable RLS
ALTER TABLE public.geofence_settings ENABLE ROW LEVEL SECURITY;

-- Create RLS policies
CREATE POLICY "Anyone can view geofence settings" 
ON public.geofence_settings 
FOR SELECT 
USING (TRUE);

CREATE POLICY "Admins can update geofence settings" 
ON public.geofence_settings 
FOR UPDATE 
USING (
  EXISTS (
    SELECT 1 FROM public.profiles p 
    WHERE p.user_id = auth.uid() AND p.role = 'admin'
  )
);

CREATE POLICY "Admins can insert geofence settings" 
ON public.geofence_settings 
FOR INSERT 
WITH CHECK (
  EXISTS (
    SELECT 1 FROM public.profiles p 
    WHERE p.user_id = auth.uid() AND p.role = 'admin'
  )
);

-- Insert default geofence location (Kumasi, Ghana coordinates)
INSERT INTO public.geofence_settings (name, latitude, longitude, radius, is_active)
VALUES ('Kumasi Hive', 6.6885, -1.6244, 100, TRUE)
ON CONFLICT DO NOTHING;

-- Verify the data was inserted
SELECT * FROM public.geofence_settings; 