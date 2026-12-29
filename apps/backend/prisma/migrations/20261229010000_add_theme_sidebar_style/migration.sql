-- AlterTable
ALTER TABLE "restaurants"
ADD COLUMN "themeSidebarStyle" TEXT NOT NULL DEFAULT 'deep';

-- AlterTable
ALTER TABLE "platform_settings"
ADD COLUMN "themeSidebarStyle" TEXT NOT NULL DEFAULT 'deep';
