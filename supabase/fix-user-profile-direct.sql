-- Direct Fix for Missing User Profile
-- Run this in your Supabase SQL Editor

-- Simply insert the profile (will fail if it already exists, but that's okay)
INSERT INTO public.profiles (user_id, full_name, role, created_at, updated_at)
VALUES (
    'c6c1689f-afb2-4959-8af2-150ffe6589f7',
    'Test User',
    'employee',
    NOW(),
    NOW()
);

-- Check if it worked
SELECT * FROM public.profiles WHERE user_id = 'c6c1689f-afb2-4959-8af2-150ffe6589f7'; 