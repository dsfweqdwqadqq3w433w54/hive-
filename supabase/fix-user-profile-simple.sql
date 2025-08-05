-- Simple Fix for Missing User Profile
-- Run this in your Supabase SQL Editor

-- First, check if the profile already exists
DO $$
BEGIN
    -- Check if profile exists
    IF NOT EXISTS (
        SELECT 1 FROM public.profiles 
        WHERE user_id = 'c6c1689f-afb2-4959-8af2-150ffe6589f7'
    ) THEN
        -- Create the profile if it doesn't exist
        INSERT INTO public.profiles (user_id, full_name, role, created_at, updated_at)
        VALUES (
            'c6c1689f-afb2-4959-8af2-150ffe6589f7',
            'Test User',
            'employee',
            NOW(),
            NOW()
        );
        
        RAISE NOTICE 'Profile created for user: c6c1689f-afb2-4959-8af2-150ffe6589f7';
    ELSE
        RAISE NOTICE 'Profile already exists for user: c6c1689f-afb2-4959-8af2-150ffe6589f7';
    END IF;
END $$;

-- Verify the profile was created
SELECT * FROM public.profiles WHERE user_id = 'c6c1689f-afb2-4959-8af2-150ffe6589f7'; 