-- Supabase Storage buckets for Slotly (idempotent). Not managed by Prisma:
-- the storage schema belongs to Supabase. Apply in the SQL editor or via MCP.
--
-- Public read (images are shown on public pages). There are NO insert/update/
-- delete policies for anon/authenticated users: uploads go through the Express
-- API, which checks ownership and then uses the secret (service role) key.
-- Size and MIME limits are enforced by Storage itself as a second line of defence.

insert into storage.buckets (id, name, public, file_size_limit, allowed_mime_types)
values
  ('business-images',   'business-images',   true, 5242880, array['image/jpeg', 'image/png', 'image/webp']),
  ('service-images',    'service-images',    true, 5242880, array['image/jpeg', 'image/png', 'image/webp']),
  ('specialist-images', 'specialist-images', true, 5242880, array['image/jpeg', 'image/png', 'image/webp']),
  ('avatars',           'avatars',           true, 2097152, array['image/jpeg', 'image/png', 'image/webp'])
on conflict (id) do update
  set public = excluded.public,
      file_size_limit = excluded.file_size_limit,
      allowed_mime_types = excluded.allowed_mime_types;
