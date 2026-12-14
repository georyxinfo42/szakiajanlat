-- Logos move from a data URL in the row to file storage (R2 in production); see src/lib/logo.ts.
-- Hand-written instead of Prisma's table rebuild: rebuilding "User" means DROP TABLE "User",
-- and on Cloudflare D1 (foreign keys always enforced) that would cascade-delete every user's data.
-- Existing data-URL logos are dropped; users can upload their logo again.
ALTER TABLE "User" ADD COLUMN "logoKey" TEXT;
ALTER TABLE "User" DROP COLUMN "logoDataUrl";
