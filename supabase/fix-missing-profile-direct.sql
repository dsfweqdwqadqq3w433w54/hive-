-- Direct Fix for Missing User Profile
-- Run this in your Supabase SQL Editor to fix the 406 error

-- This will create the missing profile for the user causing the 406 error
INSERT INTO public.profiles (user_id, full_name, role, created_at, updated_at)
VALUES (
    'c6c1689f-afb2-4959-8af2-150ffe6589f7',
    'Test User',
    'employee',
    NOW(),
    NOW()
);

-- Verify the profile was created
SELECT * FROM public.profiles WHERE user_id = 'c6c1689f-afb2-4959-8af2-150ffe6589f7'; 