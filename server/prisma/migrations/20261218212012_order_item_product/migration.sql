-- AlterTable
ALTER TABLE "order_items" ADD COLUMN     "productId" TEXT;

-- CreateIndex
CREATE INDEX "order_items_productId_idx" ON "order_items"("productId");

-- AddForeignKey
ALTER TABLE "order_items" ADD CONSTRAINT "order_items_productId_fkey" FOREIGN KEY ("productId") REFERENCES "products"("id") ON DELETE SET NULL ON UPDATE CASCADE;

-- Fill in the product for existing order items, from their variant
UPDATE "order_items" oi SET "productId" = pv."productId" FROM "product_variants" pv WHERE oi."variantId" = pv."id";
