-- Check QR Code Tables and Data
-- Run this in your Supabase SQL Editor

-- Check if qr_codes table exists
SELECT 
  'qr_codes table exists' as info,
  COUNT(*) as count 
FROM information_schema.tables 
WHERE table_schema = 'public' AND table_name = 'qr_codes';

-- Check if qr_scans table exists
SELECT 
  'qr_scans table exists' as info,
  COUNT(*) as count 
FROM information_schema.tables 
WHERE table_schema = 'public' AND table_name = 'qr_scans';

-- Check qr_codes data
SELECT 
  'qr_codes count' as info,
  COUNT(*) as count 
FROM public.qr_codes;

-- Check qr_scans data
SELECT 
  'qr_scans count' as info,
  COUNT(*) as count 
FROM public.qr_scans;

-- Show recent QR codes
SELECT 
  id,
  code,
  valid_date,
  expires_at,
  is_active,
  created_at
FROM public.qr_codes 
ORDER BY created_at DESC 
LIMIT 5;

-- Show recent QR scans
SELECT 
  qs.id,
  qs.scan_time,
  qs.status,
  qs.user_id,
  p.full_name,
  qc.code as qr_code
FROM public.qr_scans qs
LEFT JOIN public.profiles p ON qs.user_id = p.user_id
LEFT JOIN public.qr_codes qc ON qs.qr_code_id = qc.id
ORDER BY qs.scan_time DESC 
LIMIT 5;

-- Check RLS policies
SELECT 
  schemaname,
  tablename,
  policyname,
  cmd,
  permissive,
  roles,
  qual
FROM pg_policies 
WHERE tablename IN ('qr_codes', 'qr_scans')
ORDER BY tablename, cmd; 