-- Delete the incorrectly created demo users
DELETE FROM auth.users WHERE email IN ('admin@kumasihive.com', 'employee@kumasihive.com');