-- Widen image/avatar URL columns from VARCHAR(500) to TEXT so direct base64 WebP uploads
-- and long signed URLs persist without 500 character-length errors.
ALTER TABLE categories ALTER COLUMN image_url TYPE TEXT;
ALTER TABLE users ALTER COLUMN avatar_url TYPE TEXT;
