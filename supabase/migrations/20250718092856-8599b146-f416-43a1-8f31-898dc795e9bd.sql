-- Update users table to support authentication with additional fields
ALTER TABLE public.users ADD COLUMN IF NOT EXISTS password_hash TEXT;

-- Add RLS policy for users to be able to sign up (temporarily allow insert for new users)
CREATE POLICY "Allow user registration" 
ON public.users 
FOR INSERT 
WITH CHECK (true);

-- Update attendance table to support detailed sign-in/out with location and verification
ALTER TABLE public.attendance ADD COLUMN IF NOT EXISTS sign_in_time TIMESTAMP WITH TIME ZONE;
ALTER TABLE public.attendance ADD COLUMN IF NOT EXISTS sign_out_time TIMESTAMP WITH TIME ZONE;
ALTER TABLE public.attendance ADD COLUMN IF NOT EXISTS verification_method TEXT;
ALTER TABLE public.attendance ADD COLUMN IF NOT EXISTS location_lat NUMERIC;
ALTER TABLE public.attendance ADD COLUMN IF NOT EXISTS location_lng NUMERIC;
ALTER TABLE public.attendance ADD COLUMN IF NOT EXISTS total_hours NUMERIC;

-- Add trigger for automatic timestamp updates on attendance
CREATE TRIGGER update_attendance_updated_at
BEFORE UPDATE ON public.attendance
FOR EACH ROW
EXECUTE FUNCTION public.update_updated_at_column();