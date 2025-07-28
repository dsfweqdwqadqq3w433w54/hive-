-- Update the sign_in_with_server_time function to prevent sign-in after sign-out
CREATE OR REPLACE FUNCTION public.sign_in_with_server_time(
  p_user_id uuid, 
  p_date date, 
  p_location_lat numeric DEFAULT NULL::numeric, 
  p_location_lng numeric DEFAULT NULL::numeric, 
  p_verification_method text DEFAULT 'gps'::text, 
  p_status text DEFAULT 'present'::text
)
RETURNS TABLE(success boolean, sign_in_time timestamp with time zone, attendance_id uuid)
LANGUAGE plpgsql
SECURITY DEFINER
AS $function$
DECLARE
  v_sign_in_time TIMESTAMP WITH TIME ZONE;
  v_attendance_id UUID;
  v_existing_record RECORD;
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
      RETURN QUERY SELECT FALSE, NULL::TIMESTAMP WITH TIME ZONE, NULL::UUID;
      RETURN;
    END IF;
    -- If user is still signed in (no sign_out_time), don't allow another sign-in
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
$function$