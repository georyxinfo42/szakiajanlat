-- Price-list groups for the bigger default catalog. Existing rows get "" (shown by name lookup).
ALTER TABLE "CatalogItem" ADD COLUMN "category" TEXT NOT NULL DEFAULT '';
