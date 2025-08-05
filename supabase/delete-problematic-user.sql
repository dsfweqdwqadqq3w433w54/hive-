-- Delete Problematic User and Clean Up
-- Run this in your Supabase SQL Editor to remove the problematic user

-- First, let's see what data exists for this user
SELECT 'Profiles' as table_name, COUNT(*) as count FROM public.profiles WHERE user_id = 'c6c1689f-afb2-4959-8af2-150ffe6589f7'
UNION ALL
SELECT 'Attendance' as table_name, COUNT(*) as count FROM public.attendance WHERE user_id = 'c6c1689f-afb2-4959-8af2-150ffe6589f7'
UNION ALL
SELECT 'QR Scans' as table_name, COUNT(*) as count FROM public.qr_scans WHERE user_id = 'c6c1689f-afb2-4959-8af2-150ffe6589f7';

-- Delete all related data for this user
DELETE FROM public.qr_scans WHERE user_id = 'c6c1689f-afb2-4959-8af2-150ffe6589f7';
DELETE FROM public.attendance WHERE user_id = 'c6c1689f-afb2-4959-8af2-150ffe6589f7';
DELETE FROM public.profiles WHERE user_id = 'c6c1689f-afb2-4959-8af2-150ffe6589f7';

-- Delete the user from auth.users (if it exists)
DELETE FROM auth.users WHERE id = 'c6c1689f-afb2-4959-8af2-150ffe6589f7';

-- Verify the user is completely removed
SELECT 'After cleanup - Profiles' as table_name, COUNT(*) as count FROM public.profiles WHERE user_id = 'c6c1689f-afb2-4959-8af2-150ffe6589f7'
UNION ALL
SELECT 'After cleanup - Attendance' as table_name, COUNT(*) as count FROM public.attendance WHERE user_id = 'c6c1689f-afb2-4959-8af2-150ffe6589f7'
UNION ALL
SELECT 'After cleanup - QR Scans' as table_name, COUNT(*) as count FROM public.qr_scans WHERE user_id = 'c6c1689f-afb2-4959-8af2-150ffe6589f7'; 