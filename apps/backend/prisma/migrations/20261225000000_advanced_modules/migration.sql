-- CreateEnum
CREATE TYPE "OnlineOrderStatus" AS ENUM ('PENDING', 'ACCEPTED', 'REJECTED');

-- CreateEnum
CREATE TYPE "HouseAccountEntryType" AS ENUM ('CHARGE', 'PAYMENT', 'REFUND');

-- CreateEnum
CREATE TYPE "EventStatus" AS ENUM ('ENQUIRY', 'QUOTED', 'CONFIRMED', 'COMPLETED', 'LOST');

-- CreateEnum
CREATE TYPE "TransferStatus" AS ENUM ('REQUESTED', 'SENT', 'RECEIVED', 'CANCELLED');

-- AlterEnum
ALTER TYPE "PaymentMethod" ADD VALUE 'HOUSE_ACCOUNT';

-- AlterEnum
-- This migration adds more than one value to an enum.
-- With PostgreSQL versions 11 and earlier, this is not possible
-- in a single migration. This can be worked around by creating
-- multiple migrations, each migration adding only one value to
-- the enum.


ALTER TYPE "StockMovementType" ADD VALUE 'TRANSFER_IN';
ALTER TYPE "StockMovementType" ADD VALUE 'TRANSFER_OUT';

-- AlterTable
ALTER TABLE "branches" ADD COLUMN     "kioskToken" TEXT;

-- AlterTable
ALTER TABLE "orders" ADD COLUMN     "memberDiscountAmount" DECIMAL(12,2) NOT NULL DEFAULT 0;

-- CreateTable
CREATE TABLE "storefront_sites" (
    "branchId" TEXT NOT NULL,
    "slug" TEXT NOT NULL,
    "isPublished" BOOLEAN NOT NULL DEFAULT false,
    "headline" TEXT NOT NULL DEFAULT '',
    "about" TEXT NOT NULL DEFAULT '',
    "heroUrl" TEXT,
    "theme" TEXT NOT NULL DEFAULT 'evergreen',
    "opensAt" TEXT,
    "closesAt" TEXT,
    "closedDays" INTEGER[] DEFAULT ARRAY[]::INTEGER[],
    "acceptsPickup" BOOLEAN NOT NULL DEFAULT true,
    "acceptsDelivery" BOOLEAN NOT NULL DEFAULT false,
    "acceptsBookings" BOOLEAN NOT NULL DEFAULT true,
    "minOrder" DECIMAL(12,2) NOT NULL DEFAULT 0,
    "deliveryNote" TEXT,
    "prepMinutes" INTEGER NOT NULL DEFAULT 30,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "storefront_sites_pkey" PRIMARY KEY ("branchId")
);

-- CreateTable
CREATE TABLE "online_orders" (
    "id" TEXT NOT NULL,
    "branchId" TEXT NOT NULL,
    "publicToken" TEXT NOT NULL,
    "isDelivery" BOOLEAN NOT NULL,
    "status" "OnlineOrderStatus" NOT NULL DEFAULT 'PENDING',
    "contactName" TEXT NOT NULL,
    "contactPhone" TEXT NOT NULL,
    "address" TEXT,
    "landmark" TEXT,
    "notes" TEXT,
    "items" JSONB NOT NULL,
    "summary" JSONB NOT NULL,
    "total" DECIMAL(12,2) NOT NULL,
    "readyMinutes" INTEGER,
    "rejectReason" TEXT,
    "orderId" TEXT,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "decidedAt" TIMESTAMP(3),

    CONSTRAINT "online_orders_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "house_accounts" (
    "id" TEXT NOT NULL,
    "branchId" TEXT NOT NULL,
    "name" TEXT NOT NULL,
    "contactName" TEXT,
    "phone" TEXT,
    "gstin" TEXT,
    "address" TEXT,
    "creditLimit" DECIMAL(12,2),
    "isActive" BOOLEAN NOT NULL DEFAULT true,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "house_accounts_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "house_account_entries" (
    "id" TEXT NOT NULL,
    "accountId" TEXT NOT NULL,
    "type" "HouseAccountEntryType" NOT NULL,
    "amount" DECIMAL(12,2) NOT NULL,
    "method" "PaymentMethod",
    "note" TEXT,
    "orderId" TEXT,
    "createdById" TEXT NOT NULL,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "house_account_entries_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "catering_events" (
    "id" TEXT NOT NULL,
    "branchId" TEXT NOT NULL,
    "publicToken" TEXT NOT NULL,
    "title" TEXT NOT NULL,
    "kind" TEXT NOT NULL DEFAULT 'Other',
    "status" "EventStatus" NOT NULL DEFAULT 'ENQUIRY',
    "hostName" TEXT NOT NULL,
    "hostPhone" TEXT NOT NULL,
    "hostEmail" TEXT,
    "eventDate" TEXT NOT NULL,
    "startTime" TEXT,
    "endTime" TEXT,
    "guests" INTEGER NOT NULL,
    "venue" TEXT,
    "lines" JSONB NOT NULL DEFAULT '[]',
    "discount" DECIMAL(12,2) NOT NULL DEFAULT 0,
    "taxPercent" DECIMAL(5,2) NOT NULL DEFAULT 5,
    "subtotal" DECIMAL(12,2) NOT NULL DEFAULT 0,
    "total" DECIMAL(12,2) NOT NULL DEFAULT 0,
    "terms" TEXT,
    "notes" TEXT,
    "acceptedAt" TIMESTAMP(3),
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "catering_events_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "event_payments" (
    "id" TEXT NOT NULL,
    "eventId" TEXT NOT NULL,
    "amount" DECIMAL(12,2) NOT NULL,
    "method" "PaymentMethod" NOT NULL,
    "note" TEXT,
    "createdById" TEXT NOT NULL,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "event_payments_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "stock_counts" (
    "id" TEXT NOT NULL,
    "branchId" TEXT NOT NULL,
    "note" TEXT,
    "startedById" TEXT NOT NULL,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "completedAt" TIMESTAMP(3),
    "varianceValue" DECIMAL(12,2),

    CONSTRAINT "stock_counts_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "stock_count_lines" (
    "id" TEXT NOT NULL,
    "countId" TEXT NOT NULL,
    "ingredientId" TEXT NOT NULL,
    "counted" DECIMAL(12,3),
    "expected" DECIMAL(12,3),
    "received" DECIMAL(12,3),
    "used" DECIMAL(12,3),
    "wasted" DECIMAL(12,3),
    "unitCost" DECIMAL(12,4),

    CONSTRAINT "stock_count_lines_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "stock_transfers" (
    "id" TEXT NOT NULL,
    "fromBranchId" TEXT NOT NULL,
    "toBranchId" TEXT NOT NULL,
    "status" "TransferStatus" NOT NULL DEFAULT 'REQUESTED',
    "note" TEXT,
    "createdById" TEXT NOT NULL,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "sentAt" TIMESTAMP(3),
    "receivedAt" TIMESTAMP(3),

    CONSTRAINT "stock_transfers_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "stock_transfer_lines" (
    "id" TEXT NOT NULL,
    "transferId" TEXT NOT NULL,
    "name" TEXT NOT NULL,
    "unit" "IngredientUnit" NOT NULL,
    "requested" DECIMAL(12,3) NOT NULL,
    "sent" DECIMAL(12,3),
    "received" DECIMAL(12,3),
    "unitCost" DECIMAL(12,4),

    CONSTRAINT "stock_transfer_lines_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "roster_shifts" (
    "id" TEXT NOT NULL,
    "branchId" TEXT NOT NULL,
    "userId" TEXT NOT NULL,
    "day" TEXT NOT NULL,
    "startTime" TEXT NOT NULL,
    "endTime" TEXT NOT NULL,
    "note" TEXT,

    CONSTRAINT "roster_shifts_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "membership_plans" (
    "id" TEXT NOT NULL,
    "branchId" TEXT NOT NULL,
    "name" TEXT NOT NULL,
    "price" DECIMAL(12,2) NOT NULL,
    "validDays" INTEGER NOT NULL,
    "discountPercent" DECIMAL(5,2) NOT NULL,
    "maxDiscount" DECIMAL(12,2),
    "perks" TEXT,
    "isActive" BOOLEAN NOT NULL DEFAULT true,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "membership_plans_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "memberships" (
    "id" TEXT NOT NULL,
    "branchId" TEXT NOT NULL,
    "planId" TEXT NOT NULL,
    "customerId" TEXT NOT NULL,
    "price" DECIMAL(12,2) NOT NULL,
    "method" "PaymentMethod" NOT NULL,
    "startsAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "endsAt" TIMESTAMP(3) NOT NULL,
    "soldById" TEXT NOT NULL,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "memberships_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "checklists" (
    "id" TEXT NOT NULL,
    "branchId" TEXT NOT NULL,
    "name" TEXT NOT NULL,
    "dueTime" TEXT,
    "items" JSONB NOT NULL,
    "isActive" BOOLEAN NOT NULL DEFAULT true,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "checklists_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "checklist_runs" (
    "id" TEXT NOT NULL,
    "branchId" TEXT NOT NULL,
    "checklistId" TEXT NOT NULL,
    "day" TEXT NOT NULL,
    "answers" JSONB NOT NULL,
    "issues" INTEGER NOT NULL DEFAULT 0,
    "completedById" TEXT NOT NULL,
    "completedAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "checklist_runs_pkey" PRIMARY KEY ("id")
);

-- CreateIndex
CREATE UNIQUE INDEX "storefront_sites_slug_key" ON "storefront_sites"("slug");

-- CreateIndex
CREATE UNIQUE INDEX "online_orders_publicToken_key" ON "online_orders"("publicToken");

-- CreateIndex
CREATE UNIQUE INDEX "online_orders_orderId_key" ON "online_orders"("orderId");

-- CreateIndex
CREATE INDEX "online_orders_branchId_status_createdAt_idx" ON "online_orders"("branchId", "status", "createdAt");

-- CreateIndex
CREATE UNIQUE INDEX "house_accounts_branchId_name_key" ON "house_accounts"("branchId", "name");

-- CreateIndex
CREATE INDEX "house_account_entries_accountId_createdAt_idx" ON "house_account_entries"("accountId", "createdAt");

-- CreateIndex
CREATE INDEX "house_account_entries_orderId_idx" ON "house_account_entries"("orderId");

-- CreateIndex
CREATE UNIQUE INDEX "catering_events_publicToken_key" ON "catering_events"("publicToken");

-- CreateIndex
CREATE INDEX "catering_events_branchId_eventDate_idx" ON "catering_events"("branchId", "eventDate");

-- CreateIndex
CREATE INDEX "event_payments_eventId_idx" ON "event_payments"("eventId");

-- CreateIndex
CREATE INDEX "stock_counts_branchId_createdAt_idx" ON "stock_counts"("branchId", "createdAt");

-- CreateIndex
CREATE UNIQUE INDEX "stock_count_lines_countId_ingredientId_key" ON "stock_count_lines"("countId", "ingredientId");

-- CreateIndex
CREATE INDEX "stock_transfers_fromBranchId_createdAt_idx" ON "stock_transfers"("fromBranchId", "createdAt");

-- CreateIndex
CREATE INDEX "stock_transfers_toBranchId_createdAt_idx" ON "stock_transfers"("toBranchId", "createdAt");

-- CreateIndex
CREATE INDEX "stock_transfer_lines_transferId_idx" ON "stock_transfer_lines"("transferId");

-- CreateIndex
CREATE INDEX "roster_shifts_branchId_day_idx" ON "roster_shifts"("branchId", "day");

-- CreateIndex
CREATE UNIQUE INDEX "roster_shifts_branchId_userId_day_startTime_key" ON "roster_shifts"("branchId", "userId", "day", "startTime");

-- CreateIndex
CREATE INDEX "membership_plans_branchId_idx" ON "membership_plans"("branchId");

-- CreateIndex
CREATE INDEX "memberships_branchId_endsAt_idx" ON "memberships"("branchId", "endsAt");

-- CreateIndex
CREATE INDEX "memberships_customerId_idx" ON "memberships"("customerId");

-- CreateIndex
CREATE INDEX "checklists_branchId_idx" ON "checklists"("branchId");

-- CreateIndex
CREATE INDEX "checklist_runs_branchId_day_idx" ON "checklist_runs"("branchId", "day");

-- CreateIndex
CREATE UNIQUE INDEX "checklist_runs_checklistId_day_key" ON "checklist_runs"("checklistId", "day");

-- CreateIndex
CREATE UNIQUE INDEX "branches_kioskToken_key" ON "branches"("kioskToken");

-- AddForeignKey
ALTER TABLE "storefront_sites" ADD CONSTRAINT "storefront_sites_branchId_fkey" FOREIGN KEY ("branchId") REFERENCES "branches"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "online_orders" ADD CONSTRAINT "online_orders_branchId_fkey" FOREIGN KEY ("branchId") REFERENCES "branches"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "online_orders" ADD CONSTRAINT "online_orders_orderId_fkey" FOREIGN KEY ("orderId") REFERENCES "orders"("id") ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "house_accounts" ADD CONSTRAINT "house_accounts_branchId_fkey" FOREIGN KEY ("branchId") REFERENCES "branches"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "house_account_entries" ADD CONSTRAINT "house_account_entries_accountId_fkey" FOREIGN KEY ("accountId") REFERENCES "house_accounts"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "house_account_entries" ADD CONSTRAINT "house_account_entries_orderId_fkey" FOREIGN KEY ("orderId") REFERENCES "orders"("id") ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "house_account_entries" ADD CONSTRAINT "house_account_entries_createdById_fkey" FOREIGN KEY ("createdById") REFERENCES "users"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "catering_events" ADD CONSTRAINT "catering_events_branchId_fkey" FOREIGN KEY ("branchId") REFERENCES "branches"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "event_payments" ADD CONSTRAINT "event_payments_eventId_fkey" FOREIGN KEY ("eventId") REFERENCES "catering_events"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "event_payments" ADD CONSTRAINT "event_payments_createdById_fkey" FOREIGN KEY ("createdById") REFERENCES "users"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "stock_counts" ADD CONSTRAINT "stock_counts_branchId_fkey" FOREIGN KEY ("branchId") REFERENCES "branches"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "stock_counts" ADD CONSTRAINT "stock_counts_startedById_fkey" FOREIGN KEY ("startedById") REFERENCES "users"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "stock_count_lines" ADD CONSTRAINT "stock_count_lines_countId_fkey" FOREIGN KEY ("countId") REFERENCES "stock_counts"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "stock_count_lines" ADD CONSTRAINT "stock_count_lines_ingredientId_fkey" FOREIGN KEY ("ingredientId") REFERENCES "ingredients"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "stock_transfers" ADD CONSTRAINT "stock_transfers_fromBranchId_fkey" FOREIGN KEY ("fromBranchId") REFERENCES "branches"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "stock_transfers" ADD CONSTRAINT "stock_transfers_toBranchId_fkey" FOREIGN KEY ("toBranchId") REFERENCES "branches"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "stock_transfers" ADD CONSTRAINT "stock_transfers_createdById_fkey" FOREIGN KEY ("createdById") REFERENCES "users"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "stock_transfer_lines" ADD CONSTRAINT "stock_transfer_lines_transferId_fkey" FOREIGN KEY ("transferId") REFERENCES "stock_transfers"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "roster_shifts" ADD CONSTRAINT "roster_shifts_branchId_fkey" FOREIGN KEY ("branchId") REFERENCES "branches"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "roster_shifts" ADD CONSTRAINT "roster_shifts_userId_fkey" FOREIGN KEY ("userId") REFERENCES "users"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "membership_plans" ADD CONSTRAINT "membership_plans_branchId_fkey" FOREIGN KEY ("branchId") REFERENCES "branches"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "memberships" ADD CONSTRAINT "memberships_branchId_fkey" FOREIGN KEY ("branchId") REFERENCES "branches"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "memberships" ADD CONSTRAINT "memberships_planId_fkey" FOREIGN KEY ("planId") REFERENCES "membership_plans"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "memberships" ADD CONSTRAINT "memberships_customerId_fkey" FOREIGN KEY ("customerId") REFERENCES "customers"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "memberships" ADD CONSTRAINT "memberships_soldById_fkey" FOREIGN KEY ("soldById") REFERENCES "users"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "checklists" ADD CONSTRAINT "checklists_branchId_fkey" FOREIGN KEY ("branchId") REFERENCES "branches"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "checklist_runs" ADD CONSTRAINT "checklist_runs_branchId_fkey" FOREIGN KEY ("branchId") REFERENCES "branches"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "checklist_runs" ADD CONSTRAINT "checklist_runs_checklistId_fkey" FOREIGN KEY ("checklistId") REFERENCES "checklists"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "checklist_runs" ADD CONSTRAINT "checklist_runs_completedById_fkey" FOREIGN KEY ("completedById") REFERENCES "users"("id") ON DELETE RESTRICT ON UPDATE CASCADE;


-- New permissions for restaurants that already exist. A fresh database has no
-- permission rows yet and gets them from the seed or the first sign-up.
INSERT INTO "permissions" ("id", "key", "label", "category")
SELECT gen_random_uuid()::text, v.key, v.label, v.category
FROM (VALUES
  ('accounts.manage', 'Manage House Accounts', 'Back office'),
  ('events.manage', 'Manage Banquets & Catering', 'Growth'),
  ('checklists.fill', 'Fill Food Safety Checklists', 'Kitchen')
) AS v(key, label, category)
WHERE EXISTS (SELECT 1 FROM "permissions")
ON CONFLICT ("key") DO NOTHING;

INSERT INTO "role_permissions" ("roleId", "permissionId")
SELECT r."id", p."id"
FROM "roles" r JOIN "permissions" p ON
  (p."key" = 'accounts.manage' AND r."name" IN ('OWNER', 'ADMINISTRATOR', 'RESTAURANT_MANAGER', 'ACCOUNTANT')) OR
  (p."key" = 'events.manage' AND r."name" IN ('OWNER', 'ADMINISTRATOR', 'RESTAURANT_MANAGER')) OR
  (p."key" = 'checklists.fill' AND r."name" IN ('OWNER', 'ADMINISTRATOR', 'RESTAURANT_MANAGER', 'CHEF', 'KITCHEN_STAFF'))
ON CONFLICT DO NOTHING;
