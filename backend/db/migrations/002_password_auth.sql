-- Email + password authentication handled by the API itself (replaces Supabase Auth).
-- Passwords are stored only as bcrypt hashes.
ALTER TABLE "users" DROP COLUMN "supabase_user_id";
ALTER TABLE "users" ADD COLUMN "password_hash" TEXT NOT NULL;
