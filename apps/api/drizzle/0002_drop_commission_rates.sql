ALTER TABLE "commission_rates" DISABLE ROW LEVEL SECURITY;--> statement-breakpoint
DROP TABLE "commission_rates" CASCADE;--> statement-breakpoint
CREATE INDEX "commissions_seller_idx" ON "commissions" USING btree ("seller_id");