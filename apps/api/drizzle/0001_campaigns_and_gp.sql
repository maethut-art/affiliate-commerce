CREATE TABLE "affiliate_campaign_products" (
	"campaign_id" uuid NOT NULL,
	"product_id" uuid NOT NULL,
	"rate_bps" integer NOT NULL,
	CONSTRAINT "affiliate_campaign_products_campaign_id_product_id_pk" PRIMARY KEY("campaign_id","product_id")
);
--> statement-breakpoint
CREATE TABLE "affiliate_campaigns" (
	"id" uuid PRIMARY KEY NOT NULL,
	"seller_id" uuid NOT NULL,
	"name" text NOT NULL,
	"starts_at" timestamp with time zone NOT NULL,
	"ends_at" timestamp with time zone NOT NULL,
	"created_at" timestamp with time zone NOT NULL,
	"updated_at" timestamp with time zone NOT NULL
);
--> statement-breakpoint
CREATE TABLE "gp_rates" (
	"key" text PRIMARY KEY NOT NULL,
	"bps" integer NOT NULL,
	"updated_by" uuid,
	"updated_at" timestamp with time zone DEFAULT now() NOT NULL
);
--> statement-breakpoint
ALTER TABLE "commission_items" ADD COLUMN "campaign_id" uuid;--> statement-breakpoint
ALTER TABLE "commissions" ADD COLUMN "seller_id" uuid;--> statement-breakpoint
UPDATE "commissions" SET "seller_id" = "orders"."seller_id" FROM "orders" WHERE "orders"."id" = "commissions"."order_id";--> statement-breakpoint
ALTER TABLE "commissions" ALTER COLUMN "seller_id" SET NOT NULL;--> statement-breakpoint
ALTER TABLE "order_items" ADD COLUMN "gp_bps" integer DEFAULT 0 NOT NULL;--> statement-breakpoint
ALTER TABLE "orders" ADD COLUMN "gp_amount" integer DEFAULT 0 NOT NULL;--> statement-breakpoint
ALTER TABLE "affiliate_campaign_products" ADD CONSTRAINT "affiliate_campaign_products_campaign_id_affiliate_campaigns_id_fk" FOREIGN KEY ("campaign_id") REFERENCES "public"."affiliate_campaigns"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "affiliate_campaign_products" ADD CONSTRAINT "affiliate_campaign_products_product_id_products_id_fk" FOREIGN KEY ("product_id") REFERENCES "public"."products"("id") ON DELETE no action ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "affiliate_campaigns" ADD CONSTRAINT "affiliate_campaigns_seller_id_users_id_fk" FOREIGN KEY ("seller_id") REFERENCES "public"."users"("id") ON DELETE no action ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "gp_rates" ADD CONSTRAINT "gp_rates_updated_by_users_id_fk" FOREIGN KEY ("updated_by") REFERENCES "public"."users"("id") ON DELETE no action ON UPDATE no action;--> statement-breakpoint
CREATE INDEX "affiliate_campaign_products_product_idx" ON "affiliate_campaign_products" USING btree ("product_id");--> statement-breakpoint
CREATE INDEX "affiliate_campaigns_seller_idx" ON "affiliate_campaigns" USING btree ("seller_id");--> statement-breakpoint
CREATE INDEX "affiliate_campaigns_period_idx" ON "affiliate_campaigns" USING btree ("starts_at","ends_at");--> statement-breakpoint
INSERT INTO "gp_rates" ("key", "bps", "updated_by", "updated_at") SELECT "key", "bps", "updated_by", "updated_at" FROM "commission_rates";
