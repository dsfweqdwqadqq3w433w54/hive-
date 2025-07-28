-- Create a function to handle sign in with server time in Ghana timezone
CREATE OR REPLACE FUNCTION public.sign_in_with_server_time(
  p_user_id UUID,
  p_date DATE,
  p_location_lat NUMERIC DEFAULT NULL,
  p_location_lng NUMERIC DEFAULT NULL,
  p_verification_method TEXT DEFAULT 'gps',
  p_status TEXT DEFAULT 'present'
)
RETURNS TABLE(
  success BOOLEAN,
  sign_in_time TIMESTAMP WITH TIME ZONE,
  attendance_id UUID
)
LANGUAGE plpgsql
SECURITY DEFINER
AS $$
DECLARE
  v_sign_in_time TIMESTAMP WITH TIME ZONE;
  v_attendance_id UUID;
  v_existing_record UUID;
BEGIN
  -- Convert server time to Ghana timezone (GMT+0)
  v_sign_in_time := now() AT TIME ZONE 'UTC' AT TIME ZONE 'Africa/Accra';
  
  -- Check if user already has an attendance record for today
  SELECT id INTO v_existing_record
  FROM public.attendance
  WHERE user_id = p_user_id AND date = p_date
  LIMIT 1;
  
  -- If record exists, return false
  IF v_existing_record IS NOT NULL THEN
    RETURN QUERY SELECT FALSE, NULL::TIMESTAMP WITH TIME ZONE, NULL::UUID;
    RETURN;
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
  RETURN QUERY SELECT TRUE, v_sign_in_time, v_attendance_id;
END;
$$;

-- Update the existing sign out function to use Ghana timezone
CREATE OR REPLACE FUNCTION public.sign_out_with_server_time(
  p_user_id UUID,
  p_date DATE
)
RETURNS TABLE(
  success BOOLEAN,
  total_hours NUMERIC,
  sign_out_time TIMESTAMP WITH TIME ZONE
)
LANGUAGE plpgsql
SECURITY DEFINER
AS $$
DECLARE
  v_sign_in_time TIMESTAMP WITH TIME ZONE;
  v_sign_out_time TIMESTAMP WITH TIME ZONE;
  v_total_hours NUMERIC;
BEGIN
  -- Convert server time to Ghana timezone (GMT+0)
  v_sign_out_time := now() AT TIME ZONE 'UTC' AT TIME ZONE 'Africa/Accra';
  
  -- Get the sign in time
  SELECT sign_in_time INTO v_sign_in_time
  FROM public.attendance
  WHERE user_id = p_user_id 
    AND date = p_date 
    AND sign_out_time IS NULL;
  
  -- If no active attendance record found
  IF v_sign_in_time IS NULL THEN
    RETURN QUERY SELECT FALSE, 0::NUMERIC, NULL::TIMESTAMP WITH TIME ZONE;
    RETURN;
  END IF;
  
  -- Calculate total hours
  v_total_hours := EXTRACT(EPOCH FROM (v_sign_out_time - v_sign_in_time)) / 3600;
  
  -- Update the attendance record
  UPDATE public.attendance 
  SET 
    sign_out_time = v_sign_out_time,
    total_hours = v_total_hours,
    updated_at = now()
  WHERE user_id = p_user_id 
    AND date = p_date 
    AND sign_out_time IS NULL;
  
  -- Return success
  RETURN QUERY SELECT TRUE, v_total_hours, v_sign_out_time;
END;
$$;