-- Add email column to profiles table
ALTER TABLE profiles ADD COLUMN email TEXT;

-- Add comment to the column
COMMENT ON COLUMN profiles.email IS 'Email address of the user';

-- Update RLS policies if needed (optional)
-- This ensures the email column follows the same RLS rules as other columns 