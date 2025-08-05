-- Fix RLS policies for profiles table to allow admin operations
-- Run these commands in Supabase SQL Editor

-- Step 1: Check current RLS policies
SELECT 
  schemaname,
  tablename,
  policyname,
  permissive,
  roles,
  cmd,
  qual,
  with_check
FROM pg_policies 
WHERE tablename = 'profiles';

-- Step 2: Drop existing restrictive policies (if any)
DROP POLICY IF EXISTS "Users can view own profile" ON profiles;
DROP POLICY IF EXISTS "Users can update own profile" ON profiles;
DROP POLICY IF EXISTS "Enable read access for all users" ON profiles;
DROP POLICY IF EXISTS "Enable insert for authenticated users only" ON profiles;
DROP POLICY IF EXISTS "Enable update for users based on user_id" ON profiles;
DROP POLICY IF EXISTS "Enable delete for users based on user_id" ON profiles;

-- Step 3: Create new policies that allow admin operations
-- Policy for reading profiles (allow all authenticated users to read)
CREATE POLICY "Enable read access for all authenticated users" ON profiles
FOR SELECT USING (auth.role() = 'authenticated');

-- Policy for inserting profiles (allow authenticated users to insert)
CREATE POLICY "Enable insert for authenticated users" ON profiles
FOR INSERT WITH CHECK (auth.role() = 'authenticated');

-- Policy for updating profiles (allow users to update their own profile or admin to update any)
CREATE POLICY "Enable update for users based on user_id or admin" ON profiles
FOR UPDATE USING (
  auth.uid() = user_id OR 
  EXISTS (
    SELECT 1 FROM profiles 
    WHERE user_id = auth.uid() AND role = 'admin'
  )
);

-- Policy for deleting profiles (allow admin to delete any profile)
CREATE POLICY "Enable delete for admin users" ON profiles
FOR DELETE USING (
  EXISTS (
    SELECT 1 FROM profiles 
    WHERE user_id = auth.uid() AND role = 'admin'
  )
);

-- Step 4: Verify the policies were created
SELECT 
  schemaname,
  tablename,
  policyname,
  permissive,
  roles,
  cmd,
  qual,
  with_check
FROM pg_policies 
WHERE tablename = 'profiles';

-- Step 5: Test the policies by checking if current user can access profiles
SELECT 
  auth.uid() as current_user_id,
  auth.role() as current_role,
  COUNT(*) as accessible_profiles
FROM profiles 
WHERE auth.role() = 'authenticated'; 