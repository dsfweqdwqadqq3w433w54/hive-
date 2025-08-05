-- Fix RLS Policies for Deletion (Simple Version)
-- Run this in your Supabase SQL Editor

-- Drop existing delete policies that might be causing issues
DROP POLICY IF EXISTS "Admins can delete profiles" ON public.profiles;
DROP POLICY IF EXISTS "Admins can delete attendance" ON public.attendance;

-- Create proper delete policies for admins
CREATE POLICY "Admins can delete profiles" 
ON public.profiles 
FOR DELETE 
USING (
  EXISTS (
    SELECT 1 FROM public.profiles p 
    WHERE p.user_id = auth.uid() AND p.role = 'admin'
  )
);

CREATE POLICY "Admins can delete attendance" 
ON public.attendance 
FOR DELETE 
USING (
  EXISTS (
    SELECT 1 FROM public.profiles p 
    WHERE p.user_id = auth.uid() AND p.role = 'admin'
  )
);

-- Verify the policies
SELECT schemaname, tablename, policyname, cmd, permissive, roles, qual 
FROM pg_policies 
WHERE tablename IN ('profiles', 'attendance') 
AND cmd = 'DELETE'; 