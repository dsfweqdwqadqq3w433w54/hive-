
-- Create staff/users table
CREATE TABLE public.staff (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id UUID REFERENCES auth.users(id) ON DELETE CASCADE,
  name TEXT NOT NULL,
  email TEXT UNIQUE NOT NULL,
  role TEXT NOT NULL,
  department TEXT NOT NULL,
  join_date DATE NOT NULL DEFAULT CURRENT_DATE,
  status TEXT NOT NULL DEFAULT 'active',
  created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW(),
  updated_at TIMESTAMP WITH TIME ZONE DEFAULT NOW()
);

-- Create attendance records table
CREATE TABLE public.attendance_records (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  staff_id UUID REFERENCES public.staff(id) ON DELETE CASCADE NOT NULL,
  date DATE NOT NULL DEFAULT CURRENT_DATE,
  sign_in_time TIMESTAMP WITH TIME ZONE,
  sign_out_time TIMESTAMP WITH TIME ZONE,
  verification_method TEXT CHECK (verification_method IN ('gps', 'wifi', 'qr')),
  location_data JSONB,
  status TEXT CHECK (status IN ('present', 'late', 'absent', 'exception')) DEFAULT 'present',
  total_hours DECIMAL(4,2),
  notes TEXT,
  created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW(),
  updated_at TIMESTAMP WITH TIME ZONE DEFAULT NOW()
);

-- Create geofence settings table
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

-- Create QR codes table for daily codes
CREATE TABLE public.qr_codes (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  code TEXT NOT NULL UNIQUE,
  date DATE NOT NULL DEFAULT CURRENT_DATE,
  expires_at TIMESTAMP WITH TIME ZONE NOT NULL,
  is_active BOOLEAN DEFAULT TRUE,
  created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW()
);

-- Insert default geofence location (Kumasi, Ghana coordinates)
INSERT INTO public.geofence_settings (name, latitude, longitude, radius)
VALUES ('Kumasi Hive', 6.6885, -1.6244, 100);

-- Enable Row Level Security
ALTER TABLE public.staff ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.attendance_records ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.geofence_settings ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.qr_codes ENABLE ROW LEVEL SECURITY;

-- Create RLS policies for staff table
CREATE POLICY "Staff can view all staff" ON public.staff FOR SELECT USING (TRUE);
CREATE POLICY "Staff can update own profile" ON public.staff FOR UPDATE USING (auth.uid() = user_id);

-- Create RLS policies for attendance records
CREATE POLICY "Staff can view all attendance records" ON public.attendance_records FOR SELECT USING (TRUE);
CREATE POLICY "Staff can insert own attendance" ON public.attendance_records FOR INSERT WITH CHECK (
  EXISTS (SELECT 1 FROM public.staff WHERE staff.user_id = auth.uid() AND staff.id = staff_id)
);
CREATE POLICY "Staff can update own attendance" ON public.attendance_records FOR UPDATE USING (
  EXISTS (SELECT 1 FROM public.staff WHERE staff.user_id = auth.uid() AND staff.id = staff_id)
);

-- Create RLS policies for geofence settings (admin only for now)
CREATE POLICY "Anyone can view geofence settings" ON public.geofence_settings FOR SELECT USING (TRUE);

-- Create RLS policies for QR codes
CREATE POLICY "Anyone can view active QR codes" ON public.qr_codes FOR SELECT USING (is_active = TRUE);

-- Create indexes for better performance
CREATE INDEX idx_attendance_records_staff_date ON public.attendance_records(staff_id, date);
CREATE INDEX idx_attendance_records_date ON public.attendance_records(date);
CREATE INDEX idx_staff_email ON public.staff(email);
CREATE INDEX idx_qr_codes_date ON public.qr_codes(date);
