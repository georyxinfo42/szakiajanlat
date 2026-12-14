-- Acceptance of the ÁSZF and the Adatkezelési tájékoztató at registration (plain ADD COLUMN, see
-- 20261214170202_logo_storage for why "User" is never rebuilt on D1).
ALTER TABLE "User" ADD COLUMN "termsAcceptedAt" DATETIME;
ALTER TABLE "User" ADD COLUMN "termsVersion" TEXT NOT NULL DEFAULT '';
