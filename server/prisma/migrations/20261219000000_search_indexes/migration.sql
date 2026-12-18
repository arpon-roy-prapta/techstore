-- Fast "contains" search (ILIKE '%text%') on product, brand and category names.
-- A normal index cannot help with a leading wildcard; a trigram (pg_trgm) GIN index can.
CREATE EXTENSION IF NOT EXISTS pg_trgm;
CREATE INDEX "products_title_trgm_idx" ON "products" USING GIN ("title" gin_trgm_ops);
CREATE INDEX "products_model_trgm_idx" ON "products" USING GIN ("model" gin_trgm_ops);
CREATE INDEX "brands_name_trgm_idx" ON "brands" USING GIN ("name" gin_trgm_ops);
CREATE INDEX "categories_name_trgm_idx" ON "categories" USING GIN ("name" gin_trgm_ops);
-- Admin user list filters
CREATE INDEX "users_isActive_idx" ON "users" ("isActive");
