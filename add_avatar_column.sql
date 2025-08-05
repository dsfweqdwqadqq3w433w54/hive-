-- Add avatar_url column to profiles table
ALTER TABLE profiles ADD COLUMN avatar_url TEXT;

-- Add comment to the column
COMMENT ON COLUMN profiles.avatar_url IS 'URL of the user profile picture';

-- Create storage bucket for avatars if it doesn't exist
-- Note: This needs to be done in Supabase Dashboard under Storage
-- Bucket name: 'avatars'
-- Public bucket: true
-- File size limit: 5MB
-- Allowed MIME types: image/* 