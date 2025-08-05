-- Check Profiles Table and Data
-- Run this in your Supabase SQL Editor

-- Check if profiles table exists
SELECT 
  'profiles table exists' as info,
  COUNT(*) as count 
FROM information_schema.tables 
WHERE table_schema = 'public' AND table_name = 'profiles';

-- Check total profiles count
SELECT 
  'total profiles count' as info,
  COUNT(*) as count 
FROM public.profiles;

-- Check profiles with missing required fields
SELECT 
  'profiles missing user_id' as info,
  COUNT(*) as count 
FROM public.profiles 
WHERE user_id IS NULL;

SELECT 
  'profiles missing full_name' as info,
  COUNT(*) as count 
FROM public.profiles 
WHERE full_name IS NULL OR full_name = '';

SELECT 
  'profiles missing role' as info,
  COUNT(*) as count 
FROM public.profiles 
WHERE role IS NULL OR role = '';

-- Show all profiles with their data
SELECT 
  id,
  user_id,
  full_name,
  role,
  created_at,
  updated_at
FROM public.profiles 
ORDER BY created_at DESC;

-- Check auth.users table
SELECT 
  'auth.users count' as info,
  COUNT(*) as count 
FROM auth.users;

-- Show auth.users data
SELECT 
  id,
  email,
  raw_user_meta_data,
  created_at
FROM auth.users 
ORDER BY created_at DESC;

-- Check for orphaned profiles (profiles without corresponding auth.users)
SELECT 
  'orphaned profiles' as info,
  COUNT(*) as count 
FROM public.profiles p
LEFT JOIN auth.users u ON p.user_id = u.id
WHERE u.id IS NULL;

-- Check for users without profiles
SELECT 
  'users without profiles' as info,
  COUNT(*) as count 
FROM auth.users u
LEFT JOIN public.profiles p ON u.id = p.user_id
WHERE p.user_id IS NULL; 