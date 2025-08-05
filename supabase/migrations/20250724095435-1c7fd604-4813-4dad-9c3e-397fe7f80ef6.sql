-- Fix critical security issues: Enable RLS on all tables
ALTER TABLE public.attendance ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.profiles ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.qr_codes ENABLE ROW LEVEL SECURITY;

-- Create geofence_settings table for location-based verification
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

-- Insert default geofence location (Kumasi, Ghana coordinates)
INSERT INTO public.geofence_settings (name, latitude, longitude, radius, is_active)
VALUES ('Kumasi Hive', 6.6885, -1.6244, 100, TRUE)
ON CONFLICT DO NOTHING;

-- Enable RLS on geofence_settings
ALTER TABLE public.geofence_settings ENABLE ROW LEVEL SECURITY;

-- Create RLS policies for geofence_settings
CREATE POLICY "Anyone can view geofence settings" ON public.geofence_settings FOR SELECT USING (TRUE);
CREATE POLICY "Admins can update geofence settings" ON public.geofence_settings FOR UPDATE USING (
  EXISTS (SELECT 1 FROM public.profiles WHERE profiles.user_id = auth.uid() AND profiles.role = 'admin')
);

-- Update functions with proper search_path security
CREATE OR REPLACE FUNCTION public.update_updated_at_column()
RETURNS trigger
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $function$
BEGIN
  NEW.updated_at = now();
  RETURN NEW;
END;
$function$;

CREATE OR REPLACE FUNCTION public.handle_new_user()
RETURNS trigger
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $function$
BEGIN
  INSERT INTO public.profiles (user_id, full_name, role)
  VALUES (
    NEW.id, 
    COALESCE(NEW.raw_user_meta_data->>'name', NEW.email), 
    COALESCE(NEW.raw_user_meta_data->>'role', 'employee')
  );
  RETURN NEW;
END;
$function$;

-- Function to calculate distance between two points (Haversine formula)
CREATE OR REPLACE FUNCTION public.calculate_distance(
  lat1 DECIMAL,
  lng1 DECIMAL,
  lat2 DECIMAL,
  lng2 DECIMAL
)
RETURNS DECIMAL
LANGUAGE plpgsql
AS $function$
DECLARE
  R DECIMAL := 6371000; -- Earth's radius in meters
  dlat DECIMAL;
  dlng DECIMAL;
  a DECIMAL;
  c DECIMAL;
BEGIN
  -- Convert to radians
  dlat := radians(lat2 - lat1);
  dlng := radians(lng2 - lng1);
  
  -- Haversine formula
  a := sin(dlat/2) * sin(dlat/2) + cos(radians(lat1)) * cos(radians(lat2)) * sin(dlng/2) * sin(dlng/2);
  c := 2 * atan2(sqrt(a), sqrt(1-a));
  
  RETURN R * c;
END;
$function$;

-- Function to check if location is within geofence
CREATE OR REPLACE FUNCTION public.is_within_geofence(
  user_lat DECIMAL,
  user_lng DECIMAL
)
RETURNS BOOLEAN
LANGUAGE plpgsql
AS $function$
DECLARE
  geofence RECORD;
  distance DECIMAL;
BEGIN
  -- Get active geofence settings
  SELECT * INTO geofence
  FROM public.geofence_settings
  WHERE is_active = TRUE
  LIMIT 1;
  
  -- If no geofence settings, allow sign-in
  IF geofence IS NULL THEN
    RETURN TRUE;
  END IF;
  
  -- Calculate distance
  distance := public.calculate_distance(
    geofence.latitude,
    geofence.longitude,
    user_lat,
    user_lng
  );
  
  -- Return true if within radius
  RETURN distance <= geofence.radius;
END;
$function$;

CREATE OR REPLACE FUNCTION public.sign_in_with_server_time(
  p_user_id uuid, 
  p_date date, 
  p_location_lat numeric DEFAULT NULL::numeric, 
  p_location_lng numeric DEFAULT NULL::numeric, 
  p_verification_method text DEFAULT 'gps'::text, 
  p_status text DEFAULT 'present'::text
)
RETURNS TABLE(success boolean, sign_in_time timestamp with time zone, attendance_id uuid, message text)
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $function$
DECLARE
  v_sign_in_time TIMESTAMP WITH TIME ZONE;
  v_attendance_id UUID;
  v_existing_record RECORD;
  v_within_geofence BOOLEAN;
  v_geofence_message TEXT;
BEGIN
  -- Convert server time to Ghana timezone (GMT+0)
  v_sign_in_time := now() AT TIME ZONE 'UTC' AT TIME ZONE 'Africa/Accra';
  
  -- Check if user already has an attendance record for today
  SELECT id, sign_out_time INTO v_existing_record
  FROM public.attendance
  WHERE user_id = p_user_id AND date = p_date
  LIMIT 1;
  
  -- If record exists, check the status
  IF v_existing_record.id IS NOT NULL THEN
    -- If user has already signed out today, don't allow sign-in again
    IF v_existing_record.sign_out_time IS NOT NULL THEN
      RETURN QUERY SELECT FALSE, NULL::TIMESTAMP WITH TIME ZONE, NULL::UUID, 'Already signed out today'::TEXT;
      RETURN;
    END IF;
    -- If user is still signed in (no sign_out_time), don't allow another sign-in
    RETURN QUERY SELECT FALSE, NULL::TIMESTAMP WITH TIME ZONE, NULL::UUID, 'Already signed in today'::TEXT;
    RETURN;
  END IF;
  
  -- Check geofence if location is provided
  IF p_location_lat IS NOT NULL AND p_location_lng IS NOT NULL THEN
    v_within_geofence := public.is_within_geofence(p_location_lat, p_location_lng);
    
    IF NOT v_within_geofence THEN
      -- Get geofence details for error message
      SELECT name, radius INTO v_geofence_message
      FROM public.geofence_settings
      WHERE is_active = TRUE
      LIMIT 1;
      
      RETURN QUERY SELECT FALSE, NULL::TIMESTAMP WITH TIME ZONE, NULL::UUID, 
        format('Location outside geofence. Must be within %s meters of %s', 
               COALESCE(v_geofence_message.radius, 100), 
               COALESCE(v_geofence_message.name, 'Kumasi Hive'))::TEXT;
      RETURN;
    END IF;
  END IF;
  
  -- Insert new attendance record
  INSERT INTO public.attendance (
    user_id,
    date,
    sign_in_time,
    location_lat,
    location_lng,
    verification_method,
    status,
    created_at,
    updated_at
  ) VALUES (
    p_user_id,
    p_date,
    v_sign_in_time,
    p_location_lat,
    p_location_lng,
    p_verification_method,
    p_status,
    now(),
    now()
  ) RETURNING id INTO v_attendance_id;
  
  -- Return success
  RETURN QUERY SELECT TRUE, v_sign_in_time, v_attendance_id, 'Sign in successful'::TEXT;
END;
$function$;

CREATE OR REPLACE FUNCTION public.sign_out_with_server_time(p_user_id uuid, p_date date)
RETURNS TABLE(success boolean, total_hours numeric, sign_out_time timestamp with time zone)
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $function$
DECLARE
  v_sign_in_time TIMESTAMP WITH TIME ZONE;
  v_sign_out_time TIMESTAMP WITH TIME ZONE;
  v_total_hours NUMERIC;
BEGIN
  -- Convert server time to Ghana timezone (GMT+0)
  v_sign_out_time := now() AT TIME ZONE 'UTC' AT TIME ZONE 'Africa/Accra';
  
  -- Get the sign-in time for today
  SELECT sign_in_time INTO v_sign_in_time
  FROM public.attendance
  WHERE user_id = p_user_id AND date = p_date AND sign_out_time IS NULL
  LIMIT 1;
  
  -- If no active attendance record found
  IF v_sign_in_time IS NULL THEN
    RETURN QUERY SELECT FALSE, NULL::NUMERIC, NULL::TIMESTAMP WITH TIME ZONE;
    RETURN;
  END IF;
  
  -- Calculate total hours worked
  v_total_hours := EXTRACT(EPOCH FROM (v_sign_out_time - v_sign_in_time)) / 3600;
  
  -- Update the attendance record
  UPDATE public.attendance 
  SET 
    sign_out_time = v_sign_out_time,
    total_hours = v_total_hours,
    updated_at = now()
  WHERE user_id = p_user_id AND date = p_date AND sign_out_time IS NULL;
  
  -- Return success
  RETURN QUERY SELECT TRUE, v_total_hours, v_sign_out_time;
END;
$function$;

-- Create trigger for geofence_settings updated_at
CREATE TRIGGER update_geofence_settings_updated_at
BEFORE UPDATE ON public.geofence_settings
FOR EACH ROW
EXECUTE FUNCTION public.update_updated_at_column();

-- Create trigger for profiles updated_at
CREATE TRIGGER update_profiles_updated_at
BEFORE UPDATE ON public.profiles
FOR EACH ROW
EXECUTE FUNCTION public.update_updated_at_column();

-- Create trigger for attendance updated_at
CREATE TRIGGER update_attendance_updated_at
BEFORE UPDATE ON public.attendance
FOR EACH ROW
EXECUTE FUNCTION public.update_updated_at_column();

-- Create trigger for new user registration
CREATE TRIGGER on_auth_user_created
AFTER INSERT ON auth.users
FOR EACH ROW
EXECUTE FUNCTION public.handle_new_user();

-- Create RLS policies for profiles
CREATE POLICY "Allow all read" ON public.profiles FOR SELECT USING (TRUE);
CREATE POLICY "Users can insert their own profile" ON public.profiles FOR INSERT WITH CHECK (auth.uid() = user_id);
CREATE POLICY "Users can update their own profile" ON public.profiles FOR UPDATE USING (auth.uid() = user_id);

-- Create RLS policies for attendance
CREATE POLICY "Allow all read" ON public.attendance FOR SELECT USING (TRUE);
CREATE POLICY "Users can insert their own attendance" ON public.attendance FOR INSERT WITH CHECK (auth.uid() = user_id);
CREATE POLICY "Users can update their own attendance" ON public.attendance FOR UPDATE USING (auth.uid() = user_id);

-- Create RLS policies for QR codes
CREATE POLICY "Allow all read" ON public.qr_codes FOR SELECT USING (TRUE);

-- Enable real-time for attendance table (add this comment to remind about enabling in Supabase dashboard)
-- Note: Enable real-time for the attendance table in Supabase Dashboard > Database > Replication