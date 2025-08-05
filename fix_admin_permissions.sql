-- Fix admin permissions by updating user metadata and profiles table
-- Replace 'admin@kumasihive.com' with your actual admin email address

-- Step 1: Update user metadata to set admin role
UPDATE auth.users 
SET raw_user_meta_data = jsonb_set(
  raw_user_meta_data, 
  '{role}', 
  '"admin"'
) 
WHERE email = 'admin@kumasihive.com';  -- Replace with your actual admin email

-- Step 2: Update profiles table
UPDATE profiles 
SET role = 'admin' 
WHERE email = 'admin@kumasihive.com';  -- Replace with your actual admin email

-- Step 3: Verify the changes (run this separately)
SELECT 
  auth.users.email,
  auth.users.raw_user_meta_data->>'role' as user_role,
  profiles.role as profile_role
FROM auth.users 
LEFT JOIN profiles ON auth.users.email = profiles.email
WHERE auth.users.email = 'admin@kumasihive.com';  -- Replace with your actual admin email

-- Step 4: List all users to find your admin email (run this if you don't know your email)
SELECT 
  auth.users.email,
  auth.users.raw_user_meta_data->>'role' as current_role,
  auth.users.created_at
FROM auth.users 
ORDER BY auth.users.created_at DESC; 