-- Calculator, leads, Stripe subscription, invoices, password reset (FELADAT.md).
-- Hand-checked for D1: only CREATE TABLE, CREATE INDEX and ALTER TABLE ... ADD COLUMN; no transaction,
-- no table rebuild. The old code keeps working with the new schema (it ignores the new tables/column).
-- CreateTable
CREATE TABLE "Calculator" (
    "id" TEXT NOT NULL PRIMARY KEY,
    "userId" TEXT NOT NULL,
    "trade" TEXT NOT NULL,
    "slug" TEXT NOT NULL,
    "enabled" BOOLEAN NOT NULL DEFAULT false,
    "pricesConfirmedAt" DATETIME,
    "createdAt" DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" DATETIME NOT NULL,
    CONSTRAINT "Calculator_userId_fkey" FOREIGN KEY ("userId") REFERENCES "User" ("id") ON DELETE CASCADE ON UPDATE CASCADE
);

-- CreateTable
CREATE TABLE "CalculatorItem" (
    "id" TEXT NOT NULL PRIMARY KEY,
    "calculatorId" TEXT NOT NULL,
    "key" TEXT NOT NULL,
    "catalogItemId" TEXT,
    CONSTRAINT "CalculatorItem_calculatorId_fkey" FOREIGN KEY ("calculatorId") REFERENCES "Calculator" ("id") ON DELETE CASCADE ON UPDATE CASCADE,
    CONSTRAINT "CalculatorItem_catalogItemId_fkey" FOREIGN KEY ("catalogItemId") REFERENCES "CatalogItem" ("id") ON DELETE SET NULL ON UPDATE CASCADE
);

-- CreateTable
CREATE TABLE "Lead" (
    "id" TEXT NOT NULL PRIMARY KEY,
    "userId" TEXT NOT NULL,
    "calculatorId" TEXT,
    "trade" TEXT NOT NULL,
    "answers" TEXT NOT NULL DEFAULT '{}',
    "bandMin" INTEGER NOT NULL,
    "bandMax" INTEGER NOT NULL,
    "draftItems" TEXT NOT NULL DEFAULT '[]',
    "name" TEXT NOT NULL,
    "phone" TEXT NOT NULL,
    "email" TEXT NOT NULL DEFAULT '',
    "city" TEXT NOT NULL,
    "message" TEXT NOT NULL DEFAULT '',
    "extra" TEXT NOT NULL DEFAULT '{}',
    "status" TEXT NOT NULL DEFAULT 'NEW',
    "readAt" DATETIME,
    "quoteId" TEXT,
    "ipHash" TEXT NOT NULL DEFAULT '',
    "anonymizedAt" DATETIME,
    "createdAt" DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" DATETIME NOT NULL,
    CONSTRAINT "Lead_userId_fkey" FOREIGN KEY ("userId") REFERENCES "User" ("id") ON DELETE CASCADE ON UPDATE CASCADE,
    CONSTRAINT "Lead_calculatorId_fkey" FOREIGN KEY ("calculatorId") REFERENCES "Calculator" ("id") ON DELETE SET NULL ON UPDATE CASCADE,
    CONSTRAINT "Lead_quoteId_fkey" FOREIGN KEY ("quoteId") REFERENCES "Quote" ("id") ON DELETE SET NULL ON UPDATE CASCADE
);

-- CreateTable
CREATE TABLE "RateLimitEvent" (
    "id" TEXT NOT NULL PRIMARY KEY,
    "key" TEXT NOT NULL,
    "createdAt" DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP
);

-- CreateTable
CREATE TABLE "Subscription" (
    "id" TEXT NOT NULL PRIMARY KEY,
    "userId" TEXT NOT NULL,
    "stripeCustomerId" TEXT,
    "stripeSubscriptionId" TEXT,
    "plan" TEXT NOT NULL DEFAULT 'BASIC',
    "pendingPlan" TEXT,
    "status" TEXT NOT NULL DEFAULT 'incomplete',
    "currentPeriodEnd" DATETIME,
    "cancelAtPeriodEnd" BOOLEAN NOT NULL DEFAULT false,
    "termsVersion" TEXT NOT NULL DEFAULT '',
    "termsAcceptedAt" DATETIME,
    "createdAt" DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" DATETIME NOT NULL,
    CONSTRAINT "Subscription_userId_fkey" FOREIGN KEY ("userId") REFERENCES "User" ("id") ON DELETE CASCADE ON UPDATE CASCADE
);

-- CreateTable
CREATE TABLE "BillingProfile" (
    "id" TEXT NOT NULL PRIMARY KEY,
    "userId" TEXT NOT NULL,
    "name" TEXT NOT NULL,
    "postalCode" TEXT NOT NULL,
    "city" TEXT NOT NULL,
    "address" TEXT NOT NULL,
    "taxNumber" TEXT NOT NULL,
    "email" TEXT NOT NULL,
    "createdAt" DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" DATETIME NOT NULL,
    CONSTRAINT "BillingProfile_userId_fkey" FOREIGN KEY ("userId") REFERENCES "User" ("id") ON DELETE CASCADE ON UPDATE CASCADE
);

-- CreateTable
CREATE TABLE "BillingDocument" (
    "id" TEXT NOT NULL PRIMARY KEY,
    "stripeInvoiceId" TEXT NOT NULL,
    "userId" TEXT,
    "buyerName" TEXT NOT NULL,
    "buyerPostalCode" TEXT NOT NULL,
    "buyerCity" TEXT NOT NULL,
    "buyerAddress" TEXT NOT NULL,
    "buyerTaxNumber" TEXT NOT NULL,
    "buyerEmail" TEXT NOT NULL,
    "plan" TEXT NOT NULL,
    "description" TEXT NOT NULL,
    "vatRate" TEXT NOT NULL,
    "netHuf" INTEGER NOT NULL,
    "vatHuf" INTEGER NOT NULL,
    "grossHuf" INTEGER NOT NULL,
    "paidAt" DATETIME NOT NULL,
    "invoiceNumber" TEXT,
    "status" TEXT NOT NULL DEFAULT 'PENDING',
    "lastError" TEXT NOT NULL DEFAULT '',
    "attempts" INTEGER NOT NULL DEFAULT 0,
    "claimedAt" DATETIME,
    "createdAt" DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" DATETIME NOT NULL,
    CONSTRAINT "BillingDocument_userId_fkey" FOREIGN KEY ("userId") REFERENCES "User" ("id") ON DELETE SET NULL ON UPDATE CASCADE
);

-- CreateTable
CREATE TABLE "StripeEvent" (
    "id" TEXT NOT NULL PRIMARY KEY,
    "type" TEXT NOT NULL,
    "processedAt" DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP
);

-- CreateTable
CREATE TABLE "PasswordResetToken" (
    "id" TEXT NOT NULL PRIMARY KEY,
    "userId" TEXT NOT NULL,
    "expiresAt" DATETIME NOT NULL,
    "usedAt" DATETIME,
    "createdAt" DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
    CONSTRAINT "PasswordResetToken_userId_fkey" FOREIGN KEY ("userId") REFERENCES "User" ("id") ON DELETE CASCADE ON UPDATE CASCADE
);

-- User.plan: hand-written ADD COLUMN instead of Prisma's table rebuild (DROP TABLE "User" would
-- cascade-delete every user's data on D1, where foreign keys are always enforced).
ALTER TABLE "User" ADD COLUMN "plan" TEXT NOT NULL DEFAULT 'BASIC';

-- CreateIndex
CREATE UNIQUE INDEX "Calculator_slug_key" ON "Calculator"("slug");

-- CreateIndex
CREATE UNIQUE INDEX "Calculator_userId_trade_key" ON "Calculator"("userId", "trade");

-- CreateIndex
CREATE INDEX "CalculatorItem_catalogItemId_idx" ON "CalculatorItem"("catalogItemId");

-- CreateIndex
CREATE UNIQUE INDEX "CalculatorItem_calculatorId_key_key" ON "CalculatorItem"("calculatorId", "key");

-- CreateIndex
CREATE UNIQUE INDEX "Lead_quoteId_key" ON "Lead"("quoteId");

-- CreateIndex
CREATE INDEX "Lead_userId_createdAt_idx" ON "Lead"("userId", "createdAt");

-- CreateIndex
CREATE INDEX "Lead_userId_readAt_idx" ON "Lead"("userId", "readAt");

-- CreateIndex
CREATE INDEX "RateLimitEvent_key_createdAt_idx" ON "RateLimitEvent"("key", "createdAt");

-- CreateIndex
CREATE UNIQUE INDEX "Subscription_userId_key" ON "Subscription"("userId");

-- CreateIndex
CREATE UNIQUE INDEX "Subscription_stripeCustomerId_key" ON "Subscription"("stripeCustomerId");

-- CreateIndex
CREATE UNIQUE INDEX "Subscription_stripeSubscriptionId_key" ON "Subscription"("stripeSubscriptionId");

-- CreateIndex
CREATE UNIQUE INDEX "BillingProfile_userId_key" ON "BillingProfile"("userId");

-- CreateIndex
CREATE UNIQUE INDEX "BillingDocument_stripeInvoiceId_key" ON "BillingDocument"("stripeInvoiceId");

-- CreateIndex
CREATE INDEX "BillingDocument_userId_createdAt_idx" ON "BillingDocument"("userId", "createdAt");

-- CreateIndex
CREATE INDEX "PasswordResetToken_userId_idx" ON "PasswordResetToken"("userId");
