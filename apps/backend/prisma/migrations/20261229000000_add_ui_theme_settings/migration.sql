-- AlterTable
ALTER TABLE "restaurants"
ADD COLUMN "themeMode" TEXT NOT NULL DEFAULT 'light',
ADD COLUMN "themeColor" TEXT NOT NULL DEFAULT 'evergreen',
ADD COLUMN "themeCustomColor" TEXT;

-- CreateTable
CREATE TABLE "platform_settings" (
    "id" TEXT NOT NULL DEFAULT 'default',
    "themeMode" TEXT NOT NULL DEFAULT 'light',
    "themeColor" TEXT NOT NULL DEFAULT 'evergreen',
    "themeCustomColor" TEXT,
    "updatedAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "platform_settings_pkey" PRIMARY KEY ("id")
);

-- Seed default platform settings row
INSERT INTO "platform_settings" ("id", "themeMode", "themeColor")
VALUES ('default', 'light', 'evergreen')
ON CONFLICT ("id") DO NOTHING;
