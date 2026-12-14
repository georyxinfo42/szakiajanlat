-- Logos are stored in the database (no R2 needed). Old logo keys pointed at R2 / local files that
-- the beta never had, so they are cleared.
CREATE TABLE "Upload" (
    "key" TEXT NOT NULL PRIMARY KEY,
    "userId" TEXT NOT NULL,
    "bytes" BLOB NOT NULL,
    "contentType" TEXT NOT NULL,
    "createdAt" DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
    CONSTRAINT "Upload_userId_fkey" FOREIGN KEY ("userId") REFERENCES "User" ("id") ON DELETE CASCADE ON UPDATE CASCADE
);
CREATE INDEX "Upload_userId_idx" ON "Upload"("userId");
UPDATE "User" SET "logoKey" = NULL WHERE "logoKey" IS NOT NULL;
