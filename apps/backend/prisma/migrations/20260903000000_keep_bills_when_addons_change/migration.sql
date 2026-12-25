ALTER TABLE "order_item_modifiers" DROP CONSTRAINT "order_item_modifiers_modifierId_fkey";
ALTER TABLE "order_item_modifiers" ALTER COLUMN "modifierId" DROP NOT NULL;
ALTER TABLE "order_item_modifiers" ADD CONSTRAINT "order_item_modifiers_modifierId_fkey" FOREIGN KEY ("modifierId") REFERENCES "modifiers"("id") ON DELETE SET NULL ON UPDATE CASCADE;
