-- Test Create User Function
-- Run this in your Supabase SQL Editor to check for issues

-- Check for duplicate users in auth.users
SELECT 
  email,
  COUNT(*) as count,
  array_agg(id) as user_ids
FROM auth.users 
GROUP BY email 
HAVING COUNT(*) > 1;

-- Check for duplicate profiles
SELECT 
  user_id,
  COUNT(*) as count,
  array_agg(id) as profile_ids
FROM public.profiles 
GROUP BY user_id 
HAVING COUNT(*) > 1;

-- Check recent user creations
SELECT 
  id,
  email,
  created_at,
  raw_user_meta_data
FROM auth.users 
ORDER BY created_at DESC 
LIMIT 10;

-- Check recent profile creations
SELECT 
  id,
  user_id,
  full_name,
  role,
  created_at
FROM public.profiles 
ORDER BY created_at DESC 
LIMIT 10; 