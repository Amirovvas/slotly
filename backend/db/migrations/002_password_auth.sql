ALTER TABLE "users" DROP COLUMN "supabase_user_id";
ALTER TABLE "users" ADD COLUMN "password_hash" TEXT NOT NULL;
