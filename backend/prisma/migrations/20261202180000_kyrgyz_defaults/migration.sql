-- Slotly targets Kyrgyzstan: new studios default to Kyrgyz som and Bishkek time.
-- Only column defaults change; existing rows are updated by the app/owner, not here.
ALTER TABLE "businesses" ALTER COLUMN "currency" SET DEFAULT 'KGS';
ALTER TABLE "branches" ALTER COLUMN "timezone" SET DEFAULT 'Asia/Bishkek';
