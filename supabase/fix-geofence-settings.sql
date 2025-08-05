-- Fix Geofence Settings Table
-- Run this in your Supabase SQL Editor

-- First, let's check if the table exists and has data
SELECT 'Geofence Settings Count' as info, COUNT(*) as count FROM public.geofence_settings;

-- If no data exists, let's create the table properly and insert default data
-- Drop and recreate the table to ensure it's correct
DROP TABLE IF EXISTS public.geofence_settings CASCADE;

-- Create geofence_settings table
CREATE TABLE public.geofence_settings (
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
VALUES ('Kumasi Hive', 6.6885, -1.6244, 100, TRUE);

-- Verify the data was inserted
SELECT * FROM public.geofence_settings; 