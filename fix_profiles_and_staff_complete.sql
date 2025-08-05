-- Comprehensive fix for profiles table and staff management
-- Run these commands in Supabase SQL Editor

-- Step 1: Check and fix profiles table structure
-- Make sure profiles table has all required columns
ALTER TABLE profiles 
ADD COLUMN IF NOT EXISTS email TEXT,
ADD COLUMN IF NOT EXISTS avatar_url TEXT;

-- Step 2: Update existing profiles with email from auth.users
UPDATE profiles 
SET email = auth.users.email
FROM auth.users 
WHERE profiles.user_id = auth.users.id 
  AND profiles.email IS NULL;

-- Step 3: Drop all existing RLS policies on profiles
DROP POLICY IF EXISTS "Users can view own profile" ON profiles;
DROP POLICY IF EXISTS "Users can update own profile" ON profiles;
DROP POLICY IF EXISTS "Enable read access for all users" ON profiles;
DROP POLICY IF EXISTS "Enable insert for authenticated users only" ON profiles;
DROP POLICY IF EXISTS "Enable update for users based on user_id" ON profiles;
DROP POLICY IF EXISTS "Enable delete for users based on user_id" ON profiles;
DROP POLICY IF EXISTS "Enable read access for all authenticated users" ON profiles;
DROP POLICY IF EXISTS "Enable insert for authenticated users" ON profiles;
DROP POLICY IF EXISTS "Enable update for users based on user_id or admin" ON profiles;
DROP POLICY IF EXISTS "Enable delete for admin users" ON profiles;

-- Step 4: Create simple, permissive RLS policies
-- Allow all authenticated users to read profiles
CREATE POLICY "profiles_select_policy" ON profiles
FOR SELECT USING (auth.role() = 'authenticated');

-- Allow all authenticated users to insert profiles
CREATE POLICY "profiles_insert_policy" ON profiles
FOR INSERT WITH CHECK (auth.role() = 'authenticated');

-- Allow users to update their own profile or admin to update any
CREATE POLICY "profiles_update_policy" ON profiles
FOR UPDATE USING (
  auth.uid() = user_id OR 
  EXISTS (
    SELECT 1 FROM profiles 
    WHERE user_id = auth.uid() AND role = 'admin'
  )
);

-- Allow admin to delete any profile
CREATE POLICY "profiles_delete_policy" ON profiles
FOR DELETE USING (
  EXISTS (
    SELECT 1 FROM profiles 
    WHERE user_id = auth.uid() AND role = 'admin'
  )
);

-- Step 5: Update admin user role in both auth.users and profiles
-- Replace 'admin@kumasihive.com' with your actual admin email
UPDATE auth.users 
SET raw_user_meta_data = jsonb_set(
  COALESCE(raw_user_meta_data, '{}'::jsonb), 
  '{role}', 
  '"admin"'
) 
WHERE email = 'admin@kumasihive.com';

UPDATE profiles 
SET role = 'admin' 
WHERE email = 'admin@kumasihive.com';

-- Step 6: Verify the changes
SELECT 
  'auth.users' as table_name,
  email,
  raw_user_meta_data->>'role' as role
FROM auth.users 
WHERE email = 'admin@kumasihive.com'

UNION ALL

SELECT 
  'profiles' as table_name,
  email,
  role
FROM profiles 
WHERE email = 'admin@kumasihive.com';

-- Step 7: Test current user permissions
SELECT 
  auth.uid() as current_user_id,
  auth.role() as current_role,
  auth.email() as current_email;

-- Step 8: Test profile access
SELECT 
  COUNT(*) as accessible_profiles
FROM profiles 
WHERE auth.role() = 'authenticated';

-- Step 9: Show all profiles for debugging
SELECT 
  id,
  user_id,
  full_name,
  role,
  email,
  created_at
FROM profiles
ORDER BY created_at DESC; 