-- AlterEnum
ALTER TYPE "ServiceRequestType" ADD VALUE IF NOT EXISTS 'PAYMENT_VERIFY';

-- AlterTable
ALTER TABLE "customers"
ADD COLUMN "marketingOptIn" BOOLEAN NOT NULL DEFAULT true,
ADD COLUMN "source" TEXT NOT NULL DEFAULT 'POS',
ADD COLUMN "lastQrCheckInAt" TIMESTAMP(3);

-- AlterTable
ALTER TABLE "feedback"
ADD COLUMN "customerId" TEXT,
ADD COLUMN "tableId" TEXT;

-- AlterTable
ALTER TABLE "service_requests"
ADD COLUMN "note" TEXT,
ADD COLUMN "customerName" TEXT;

-- CreateIndex
CREATE INDEX IF NOT EXISTS "feedback_customerId_idx" ON "feedback"("customerId");

-- AddForeignKey
ALTER TABLE "feedback"
ADD CONSTRAINT "feedback_customerId_fkey" FOREIGN KEY ("customerId") REFERENCES "customers"("id") ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "feedback"
ADD CONSTRAINT "feedback_tableId_fkey" FOREIGN KEY ("tableId") REFERENCES "tables"("id") ON DELETE SET NULL ON UPDATE CASCADE;

-- Backfill unique qrToken for any existing tables that don't have one yet
UPDATE "tables"
SET "qrToken" = md5(random()::text || clock_timestamp()::text || "id")
WHERE "qrToken" IS NULL;
