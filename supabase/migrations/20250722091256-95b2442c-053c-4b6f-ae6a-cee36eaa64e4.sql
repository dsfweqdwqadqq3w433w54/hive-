-- Create a function to handle sign out with server time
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
  v_sign_out_time TIMESTAMP WITH TIME ZONE := now();
  v_total_hours NUMERIC;
BEGIN
  -- Get the sign in time
  SELECT attendance.sign_in_time INTO v_sign_in_time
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