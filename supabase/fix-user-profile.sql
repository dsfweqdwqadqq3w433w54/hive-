-- Fix Missing User Profile
-- Run this in your Supabase SQL Editor to create a profile for the missing user

-- First, let's check if the user exists in auth.users
-- SELECT * FROM auth.users WHERE id = 'c6c1689f-afb2-4959-8af2-150ffe6589f7';

-- Add unique constraint to user_id if it doesn't exist
ALTER TABLE public.profiles 
ADD CONSTRAINT profiles_user_id_key UNIQUE (user_id);

-- Create a profile for the missing user
INSERT INTO public.profiles (user_id, full_name, role, created_at, updated_at)
VALUES (
  'c6c1689f-afb2-4959-8af2-150ffe6589f7',
  'Test User',
  'employee',
  NOW(),
  NOW()
)
ON CONFLICT (user_id) DO UPDATE SET
  updated_at = NOW();

-- Verify the profile was created
-- SELECT * FROM public.profiles WHERE user_id = 'c6c1689f-afb2-4959-8af2-150ffe6589f7';

-- Alternative: If you want to create an admin profile instead
-- INSERT INTO public.profiles (user_id, full_name, role, created_at, updated_at)
-- VALUES (
--   'c6c1689f-afb2-4959-8af2-150ffe6589f7',
--   'Admin User',
--   'admin',
--   NOW(),
--   NOW()
-- )
-- ON CONFLICT (user_id) DO UPDATE SET
--   role = 'admin',
--   updated_at = NOW(); 