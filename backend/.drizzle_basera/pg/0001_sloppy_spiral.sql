CREATE TABLE "appointments" (
	"created_at" timestamp with time zone DEFAULT now() NOT NULL,
	"updated_at" timestamp with time zone DEFAULT now() NOT NULL,
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"property_id" uuid NOT NULL,
	"buyer_id" uuid NOT NULL,
	"requester_name" varchar(120) NOT NULL,
	"requester_contact" varchar(255) NOT NULL,
	"slot" "tstzrange" NOT NULL,
	"note" text,
	"status" "appointment_status" DEFAULT 'pending' NOT NULL,
	"decided_at" timestamp with time zone,
	CONSTRAINT "ck_appointments_slot" CHECK ((
      NOT isempty(slot)
      AND NOT lower_inf(slot)
      AND NOT upper_inf(slot)
      AND lower_inc(slot)
      AND NOT upper_inc(slot)
    ))
);
--> statement-breakpoint
ALTER TABLE "ownership_transfers" DROP CONSTRAINT "ck_ownership_transfers_payout_requires_both";--> statement-breakpoint
ALTER TABLE "blog_posts" ADD COLUMN "category" "blog_category" DEFAULT 'market_trends' NOT NULL;--> statement-breakpoint
ALTER TABLE "blog_posts" ADD COLUMN "excerpt" text DEFAULT '' NOT NULL;--> statement-breakpoint
ALTER TABLE "blog_posts" ADD COLUMN "read_time_minutes" smallint DEFAULT 1 NOT NULL;--> statement-breakpoint
ALTER TABLE "blog_posts" ADD COLUMN "is_featured" boolean DEFAULT false NOT NULL;--> statement-breakpoint
ALTER TABLE "blog_posts" ADD COLUMN "status" "blog_status" DEFAULT 'published' NOT NULL;--> statement-breakpoint
ALTER TABLE "blog_posts" ADD COLUMN "published_at" timestamp with time zone;--> statement-breakpoint
ALTER TABLE "ownership_transfers" ADD COLUMN "admin_status" "moderation_status" DEFAULT 'pending' NOT NULL;--> statement-breakpoint
ALTER TABLE "ownership_transfers" ADD COLUMN "admin_reviewed_at" timestamp with time zone;--> statement-breakpoint
ALTER TABLE "ownership_transfers" ADD COLUMN "admin_reviewed_by" uuid;--> statement-breakpoint
ALTER TABLE "ownership_transfers" ADD COLUMN "admin_note" text;--> statement-breakpoint
ALTER TABLE "appointments" ADD CONSTRAINT "fk_appointments_property" FOREIGN KEY ("property_id") REFERENCES "public"."properties"("id") ON DELETE restrict ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "appointments" ADD CONSTRAINT "fk_appointments_buyer" FOREIGN KEY ("buyer_id") REFERENCES "public"."user"("id") ON DELETE restrict ON UPDATE no action;--> statement-breakpoint
CREATE UNIQUE INDEX "uq_idx_appointments_active_slot" ON "appointments" USING btree ("property_id","buyer_id","slot") WHERE "appointments"."status" IN ('pending', 'approved');--> statement-breakpoint
CREATE INDEX "idx_appointments_buyer" ON "appointments" USING btree ("buyer_id","slot");--> statement-breakpoint
CREATE INDEX "idx_appointments_property_status" ON "appointments" USING btree ("property_id","status","slot");--> statement-breakpoint
ALTER TABLE "ownership_transfers" ADD CONSTRAINT "ownership_transfers_admin_reviewed_by_user_id_fk" FOREIGN KEY ("admin_reviewed_by") REFERENCES "public"."user"("id") ON DELETE set null ON UPDATE no action;--> statement-breakpoint
CREATE INDEX "idx_blog_posts_feed" ON "blog_posts" USING btree ("category","status","published_at");--> statement-breakpoint
CREATE INDEX "idx_ownership_transfers_admin_status" ON "ownership_transfers" USING btree ("admin_status","created_at");--> statement-breakpoint
ALTER TABLE "blog_posts" ADD CONSTRAINT "ck_blog_posts_read_time" CHECK ("blog_posts"."read_time_minutes" > 0);--> statement-breakpoint
ALTER TABLE "ownership_transfers" ADD CONSTRAINT "ck_ownership_transfers_admin_audit" CHECK (("ownership_transfers"."admin_status" = 'pending') OR ("ownership_transfers"."admin_reviewed_at" IS NOT NULL AND "ownership_transfers"."admin_reviewed_by" IS NOT NULL));--> statement-breakpoint
ALTER TABLE "ownership_transfers" ADD CONSTRAINT "ck_ownership_transfers_payout_requires_both" CHECK (("ownership_transfers"."payout_released" = false) OR ("ownership_transfers"."seller_verified" = true AND "ownership_transfers"."admin_status" = 'approved' AND "ownership_transfers"."buyer_verified" = true AND "ownership_transfers"."payout_released_at" IS NOT NULL AND "ownership_transfers"."payout_released_by" IS NOT NULL));