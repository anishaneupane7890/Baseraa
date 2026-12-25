CREATE TYPE "public"."appointment_status" AS ENUM('pending', 'approved', 'rejected', 'cancelled');--> statement-breakpoint
CREATE TYPE "public"."area_measure" AS ENUM('kattha', 'meter', 'acre', 'sq_ft', 'sq_m', 'ropani', 'aana', 'dhur');--> statement-breakpoint
CREATE TYPE "public"."availability_status" AS ENUM('available', 'reserved', 'sold', 'rented');--> statement-breakpoint
CREATE TYPE "public"."blog_category" AS ENUM('market_trends', 'property_deals', 'buyer_guides', 'financing');--> statement-breakpoint
CREATE TYPE "public"."blog_status" AS ENUM('draft', 'published');--> statement-breakpoint
CREATE TYPE "public"."down_payment_mode" AS ENUM('percent', 'amount');--> statement-breakpoint
CREATE TYPE "public"."escrow_deal_status" AS ENUM('active', 'completed', 'rejected', 'expired', 'cancelled');--> statement-breakpoint
CREATE TYPE "public"."escrow_transfer_status" AS ENUM('pending', 'verified', 'failed', 'refunded');--> statement-breakpoint
CREATE TYPE "public"."listing_type" AS ENUM('sale', 'rent');--> statement-breakpoint
CREATE TYPE "public"."media_type" AS ENUM('photo', 'video');--> statement-breakpoint
CREATE TYPE "public"."moderation_status" AS ENUM('pending', 'approved', 'rejected');--> statement-breakpoint
CREATE TYPE "public"."property_category" AS ENUM('home', 'land', 'apartment');--> statement-breakpoint
CREATE TYPE "public"."rent_interval" AS ENUM('monthly', 'yearly');--> statement-breakpoint
CREATE TYPE "public"."seller_decision_status" AS ENUM('pending', 'approved', 'rejected');--> statement-breakpoint
CREATE TABLE "account" (
	"created_at" timestamp with time zone DEFAULT now() NOT NULL,
	"updated_at" timestamp with time zone DEFAULT now() NOT NULL,
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"user_id" uuid NOT NULL,
	"account_id" text NOT NULL,
	"provider_id" text NOT NULL,
	"access_token" text,
	"refresh_token" text,
	"access_token_expires_at" timestamp with time zone,
	"refresh_token_expires_at" timestamp with time zone,
	"scope" text,
	"id_token" text,
	"password" text
);
--> statement-breakpoint
CREATE TABLE "session" (
	"created_at" timestamp with time zone DEFAULT now() NOT NULL,
	"updated_at" timestamp with time zone DEFAULT now() NOT NULL,
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"user_id" uuid NOT NULL,
	"token" varchar(255) NOT NULL,
	"expires_at" timestamp with time zone NOT NULL,
	"ip_address" text,
	"user_agent" text,
	"impersonated_by" text,
	CONSTRAINT "session_token_unique" UNIQUE("token")
);
--> statement-breakpoint
CREATE TABLE "user" (
	"created_at" timestamp with time zone DEFAULT now() NOT NULL,
	"updated_at" timestamp with time zone DEFAULT now() NOT NULL,
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"name" text NOT NULL,
	"email" varchar(255) NOT NULL,
	"email_verified" boolean NOT NULL,
	"image" text,
	"whatsapp_number" varchar(20),
	"role" text DEFAULT 'user' NOT NULL,
	"banned" boolean,
	"ban_reason" text,
	"ban_expires" timestamp with time zone,
	CONSTRAINT "user_email_unique" UNIQUE("email")
);
--> statement-breakpoint
CREATE TABLE "verification" (
	"created_at" timestamp with time zone DEFAULT now() NOT NULL,
	"updated_at" timestamp with time zone DEFAULT now() NOT NULL,
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"identifier" text NOT NULL,
	"value" text NOT NULL,
	"expires_at" timestamp with time zone NOT NULL
);
--> statement-breakpoint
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
CREATE TABLE "blog_posts" (
	"created_at" timestamp with time zone DEFAULT now() NOT NULL,
	"updated_at" timestamp with time zone DEFAULT now() NOT NULL,
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"author_id" uuid NOT NULL,
	"slug" varchar(160) NOT NULL,
	"title" varchar(200) NOT NULL,
	"excerpt" text NOT NULL,
	"content" text NOT NULL,
	"cover_image_url" text,
	"cover_image_alt" varchar(255),
	"category" "blog_category" NOT NULL,
	"read_time_minutes" smallint NOT NULL,
	"is_featured" boolean DEFAULT false NOT NULL,
	"status" "blog_status" DEFAULT 'draft' NOT NULL,
	"published_at" timestamp with time zone,
	CONSTRAINT "uq_blog_posts_slug" UNIQUE("slug"),
	CONSTRAINT "ck_blog_posts_read_time" CHECK ("blog_posts"."read_time_minutes" > 0),
	CONSTRAINT "ck_blog_posts_publish_state" CHECK (("blog_posts"."status" = 'draft' AND "blog_posts"."published_at" IS NULL) OR ("blog_posts"."status" = 'published' AND "blog_posts"."published_at" IS NOT NULL))
);
--> statement-breakpoint
CREATE TABLE "booking_reservations" (
	"created_at" timestamp with time zone DEFAULT now() NOT NULL,
	"updated_at" timestamp with time zone DEFAULT now() NOT NULL,
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"reference_code" varchar(24) NOT NULL,
	"property_id" uuid NOT NULL,
	"buyer_id" uuid NOT NULL,
	"verified_by" uuid,
	"currency_code" char(3) NOT NULL,
	"total_price_amount" numeric(15, 2) NOT NULL,
	"fee_amount" numeric(15, 2) NOT NULL,
	"remaining_amount" numeric(15, 2) NOT NULL,
	"deal_status" "escrow_deal_status" DEFAULT 'active' NOT NULL,
	"transfer_status" "escrow_transfer_status" DEFAULT 'pending' NOT NULL,
	"verified_at" timestamp with time zone,
	"seller_status" "seller_decision_status" DEFAULT 'pending' NOT NULL,
	"seller_decided_at" timestamp with time zone,
	"ultimatum_deadline_at" timestamp with time zone,
	"full_payment_reference" varchar(64),
	"full_payment_status" "escrow_transfer_status",
	"full_payment_submitted_at" timestamp with time zone,
	"full_payment_verified_by" uuid,
	"full_payment_verified_at" timestamp with time zone,
	"seller_transfer_confirmed_at" timestamp with time zone,
	"seller_transfer_note" text,
	"payout_reference" varchar(64),
	"payout_released_by" uuid,
	"payout_released_at" timestamp with time zone,
	"expired_at" timestamp with time zone,
	CONSTRAINT "uq_bookings_reference_code" UNIQUE("reference_code"),
	CONSTRAINT "ck_bookings_amounts" CHECK ("booking_reservations"."fee_amount" > 0 AND "booking_reservations"."total_price_amount" >= "booking_reservations"."fee_amount" AND "booking_reservations"."remaining_amount" = ("booking_reservations"."total_price_amount" - "booking_reservations"."fee_amount")),
	CONSTRAINT "ck_bookings_verified_audit" CHECK (("booking_reservations"."transfer_status" != 'verified') OR ("booking_reservations"."verified_by" IS NOT NULL AND "booking_reservations"."verified_at" IS NOT NULL)),
	CONSTRAINT "ck_bookings_seller_ultimatum" CHECK (("booking_reservations"."seller_status" != 'approved') OR ("booking_reservations"."seller_decided_at" IS NOT NULL AND "booking_reservations"."ultimatum_deadline_at" IS NOT NULL AND "booking_reservations"."ultimatum_deadline_at" > "booking_reservations"."seller_decided_at")),
	CONSTRAINT "ck_bookings_full_payment_audit" CHECK (("booking_reservations"."full_payment_status" IS NULL AND "booking_reservations"."full_payment_submitted_at" IS NULL) OR ("booking_reservations"."full_payment_status" IS NOT NULL AND "booking_reservations"."full_payment_submitted_at" IS NOT NULL AND "booking_reservations"."full_payment_reference" IS NOT NULL)),
	CONSTRAINT "ck_bookings_full_payment_verified_audit" CHECK (("booking_reservations"."full_payment_status" IS NULL OR "booking_reservations"."full_payment_status" != 'verified') OR ("booking_reservations"."full_payment_verified_by" IS NOT NULL AND "booking_reservations"."full_payment_verified_at" IS NOT NULL)),
	CONSTRAINT "ck_bookings_transfer_requires_full_payment" CHECK (("booking_reservations"."seller_transfer_confirmed_at" IS NULL) OR ("booking_reservations"."full_payment_status" = 'verified')),
	CONSTRAINT "ck_bookings_payout_requires_transfer" CHECK (("booking_reservations"."payout_released_at" IS NULL AND "booking_reservations"."payout_released_by" IS NULL) OR ("booking_reservations"."payout_released_at" IS NOT NULL AND "booking_reservations"."payout_released_by" IS NOT NULL AND "booking_reservations"."payout_reference" IS NOT NULL AND "booking_reservations"."seller_transfer_confirmed_at" IS NOT NULL AND "booking_reservations"."deal_status" = 'completed'))
);
--> statement-breakpoint
CREATE TABLE "properties" (
	"created_at" timestamp with time zone DEFAULT now() NOT NULL,
	"updated_at" timestamp with time zone DEFAULT now() NOT NULL,
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"listing_code" varchar(24) NOT NULL,
	"slug" varchar(160) NOT NULL,
	"seller_id" uuid NOT NULL,
	"moderated_by" uuid,
	"title" varchar(160) NOT NULL,
	"description" text NOT NULL,
	"category" "property_category" NOT NULL,
	"subtype_label" varchar(80),
	"listing_type" "listing_type" NOT NULL,
	"rent_interval" "rent_interval",
	"currency_code" char(3) DEFAULT 'NPR' NOT NULL,
	"price" numeric(15, 2) NOT NULL,
	"booking_fee_amount" numeric(15, 2) NOT NULL,
	"bedrooms" smallint,
	"bathrooms" smallint,
	"parking_spaces" smallint,
	"built_area_sqft" numeric(12, 2),
	"plot_area_value" numeric(12, 4),
	"plot_area_unit" "area_measure",
	"plot_area_sqft" numeric(14, 2),
	"address_line" varchar(255) NOT NULL,
	"locality" varchar(120) NOT NULL,
	"city" varchar(100) NOT NULL,
	"region" varchar(100),
	"postal_code" varchar(20),
	"location" geometry(Point, 4326) NOT NULL,
	"is_title_verified" boolean DEFAULT false NOT NULL,
	"is_featured" boolean DEFAULT false NOT NULL,
	"moderation_status" "moderation_status" DEFAULT 'pending' NOT NULL,
	"availability_status" "availability_status" DEFAULT 'available' NOT NULL,
	"moderated_at" timestamp with time zone,
	"deleted_at" timestamp with time zone,
	CONSTRAINT "uq_properties_listing_code" UNIQUE("listing_code"),
	CONSTRAINT "uq_properties_slug" UNIQUE("slug"),
	CONSTRAINT "ck_properties_prices" CHECK ("properties"."price" > 0 AND "properties"."booking_fee_amount" >= 0 AND "properties"."booking_fee_amount" <= "properties"."price"),
	CONSTRAINT "ck_properties_rent_interval" CHECK (("properties"."listing_type" = 'sale' AND "properties"."rent_interval" IS NULL) OR ("properties"."listing_type" = 'rent' AND "properties"."rent_interval" IS NOT NULL)),
	CONSTRAINT "ck_properties_category_specs" CHECK (("properties"."category" = 'land' AND "properties"."built_area_sqft" IS NULL AND "properties"."plot_area_sqft" IS NOT NULL AND "properties"."bedrooms" IS NULL AND "properties"."bathrooms" IS NULL) OR ("properties"."category" IN ('home', 'apartment') AND "properties"."built_area_sqft" > 0)),
	CONSTRAINT "ck_properties_plot_area_consistency" CHECK (("properties"."plot_area_value" IS NULL AND "properties"."plot_area_unit" IS NULL AND "properties"."plot_area_sqft" IS NULL) OR ("properties"."plot_area_value" > 0 AND "properties"."plot_area_unit" IS NOT NULL AND "properties"."plot_area_sqft" > 0)),
	CONSTRAINT "ck_properties_room_counts" CHECK (("properties"."bedrooms" IS NULL OR "properties"."bedrooms" >= 0) AND ("properties"."bathrooms" IS NULL OR "properties"."bathrooms" >= 0) AND ("properties"."parking_spaces" IS NULL OR "properties"."parking_spaces" >= 0)),
	CONSTRAINT "ck_properties_location" CHECK ((
      ST_IsValid(location)
      AND ST_SRID(location) = 4326
      AND GeometryType(location) = 'POINT'
      AND ST_Y(location) BETWEEN -90 AND 90
      AND ST_X(location) BETWEEN -180 AND 180
    ))
);
--> statement-breakpoint
CREATE TABLE "property_media" (
	"created_at" timestamp with time zone DEFAULT now() NOT NULL,
	"updated_at" timestamp with time zone DEFAULT now() NOT NULL,
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"property_id" uuid NOT NULL,
	"media_type" "media_type" NOT NULL,
	"url" text NOT NULL,
	"thumbnail_url" text,
	"alt_text" varchar(255),
	"file_size_bytes" integer NOT NULL,
	"sort_order" smallint DEFAULT 0 NOT NULL,
	"is_primary" boolean DEFAULT false NOT NULL,
	CONSTRAINT "ck_property_media_size" CHECK ("property_media"."file_size_bytes" > 0 AND ("property_media"."media_type" = 'video' OR "property_media"."file_size_bytes" <= 10485760)),
	CONSTRAINT "ck_property_media_primary_photo" CHECK (NOT "property_media"."is_primary" OR "property_media"."media_type" = 'photo'),
	CONSTRAINT "ck_property_media_sort" CHECK ("property_media"."sort_order" >= 0)
);
--> statement-breakpoint
CREATE TABLE "saved_mortgage_analyses" (
	"created_at" timestamp with time zone DEFAULT now() NOT NULL,
	"updated_at" timestamp with time zone DEFAULT now() NOT NULL,
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"buyer_id" uuid NOT NULL,
	"property_id" uuid,
	"label" varchar(120),
	"currency_code" char(3) DEFAULT 'NPR' NOT NULL,
	"property_price" numeric(15, 2) NOT NULL,
	"down_payment_mode" "down_payment_mode" DEFAULT 'percent' NOT NULL,
	"down_payment_value" numeric(15, 2) NOT NULL,
	"annual_interest_rate" numeric(5, 2) NOT NULL,
	"loan_tenure_years" smallint NOT NULL,
	CONSTRAINT "ck_mortgage_price" CHECK ("saved_mortgage_analyses"."property_price" > 0),
	CONSTRAINT "ck_mortgage_down_payment" CHECK (("saved_mortgage_analyses"."down_payment_mode" = 'percent' AND "saved_mortgage_analyses"."down_payment_value" > 0 AND "saved_mortgage_analyses"."down_payment_value" < 100) OR ("saved_mortgage_analyses"."down_payment_mode" = 'amount' AND "saved_mortgage_analyses"."down_payment_value" >= 0 AND "saved_mortgage_analyses"."down_payment_value" < "saved_mortgage_analyses"."property_price")),
	CONSTRAINT "ck_mortgage_rate_tenure" CHECK ("saved_mortgage_analyses"."annual_interest_rate" >= 0 AND "saved_mortgage_analyses"."annual_interest_rate" <= 100 AND "saved_mortgage_analyses"."loan_tenure_years" BETWEEN 1 AND 50)
);
--> statement-breakpoint
CREATE TABLE "wishlists" (
	"buyer_id" uuid NOT NULL,
	"property_id" uuid NOT NULL,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL,
	"updated_at" timestamp with time zone DEFAULT now() NOT NULL,
	CONSTRAINT "pk_wishlists" PRIMARY KEY("buyer_id","property_id")
);
--> statement-breakpoint
ALTER TABLE "account" ADD CONSTRAINT "account_user_id_user_id_fk" FOREIGN KEY ("user_id") REFERENCES "public"."user"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "session" ADD CONSTRAINT "session_user_id_user_id_fk" FOREIGN KEY ("user_id") REFERENCES "public"."user"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "appointments" ADD CONSTRAINT "fk_appointments_property" FOREIGN KEY ("property_id") REFERENCES "public"."properties"("id") ON DELETE restrict ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "appointments" ADD CONSTRAINT "fk_appointments_buyer" FOREIGN KEY ("buyer_id") REFERENCES "public"."user"("id") ON DELETE restrict ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "blog_posts" ADD CONSTRAINT "fk_blog_posts_author" FOREIGN KEY ("author_id") REFERENCES "public"."user"("id") ON DELETE restrict ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "booking_reservations" ADD CONSTRAINT "fk_bookings_property" FOREIGN KEY ("property_id") REFERENCES "public"."properties"("id") ON DELETE restrict ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "booking_reservations" ADD CONSTRAINT "fk_bookings_buyer" FOREIGN KEY ("buyer_id") REFERENCES "public"."user"("id") ON DELETE restrict ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "booking_reservations" ADD CONSTRAINT "fk_bookings_verifier" FOREIGN KEY ("verified_by") REFERENCES "public"."user"("id") ON DELETE set null ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "booking_reservations" ADD CONSTRAINT "fk_bookings_full_payment_verifier" FOREIGN KEY ("full_payment_verified_by") REFERENCES "public"."user"("id") ON DELETE set null ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "booking_reservations" ADD CONSTRAINT "fk_bookings_payout_releaser" FOREIGN KEY ("payout_released_by") REFERENCES "public"."user"("id") ON DELETE set null ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "properties" ADD CONSTRAINT "fk_properties_seller" FOREIGN KEY ("seller_id") REFERENCES "public"."user"("id") ON DELETE restrict ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "properties" ADD CONSTRAINT "fk_properties_moderator" FOREIGN KEY ("moderated_by") REFERENCES "public"."user"("id") ON DELETE set null ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "property_media" ADD CONSTRAINT "fk_property_media_property" FOREIGN KEY ("property_id") REFERENCES "public"."properties"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "saved_mortgage_analyses" ADD CONSTRAINT "fk_mortgage_buyer" FOREIGN KEY ("buyer_id") REFERENCES "public"."user"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "saved_mortgage_analyses" ADD CONSTRAINT "fk_mortgage_property" FOREIGN KEY ("property_id") REFERENCES "public"."properties"("id") ON DELETE set null ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "wishlists" ADD CONSTRAINT "fk_wishlists_buyer" FOREIGN KEY ("buyer_id") REFERENCES "public"."user"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "wishlists" ADD CONSTRAINT "fk_wishlists_property" FOREIGN KEY ("property_id") REFERENCES "public"."properties"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
CREATE INDEX "account_userId_idx" ON "account" USING btree ("user_id");--> statement-breakpoint
CREATE INDEX "session_userId_idx" ON "session" USING btree ("user_id");--> statement-breakpoint
CREATE INDEX "verification_identifier_idx" ON "verification" USING btree ("identifier");--> statement-breakpoint
CREATE UNIQUE INDEX "uq_idx_appointments_active_slot" ON "appointments" USING btree ("property_id","buyer_id","slot") WHERE "appointments"."status" IN ('pending', 'approved');--> statement-breakpoint
CREATE INDEX "idx_appointments_buyer" ON "appointments" USING btree ("buyer_id","slot");--> statement-breakpoint
CREATE INDEX "idx_appointments_property_status" ON "appointments" USING btree ("property_id","status","slot");--> statement-breakpoint
CREATE UNIQUE INDEX "uq_idx_blog_posts_featured" ON "blog_posts" USING btree ("is_featured") WHERE "blog_posts"."is_featured" = true AND "blog_posts"."status" = 'published';--> statement-breakpoint
CREATE INDEX "idx_blog_posts_feed" ON "blog_posts" USING btree ("category","published_at") WHERE "blog_posts"."status" = 'published';--> statement-breakpoint
CREATE INDEX "idx_blog_posts_recent_published" ON "blog_posts" USING btree ("published_at") WHERE "blog_posts"."status" = 'published';--> statement-breakpoint
CREATE INDEX "idx_blog_posts_author" ON "blog_posts" USING btree ("author_id","created_at");--> statement-breakpoint
CREATE UNIQUE INDEX "uq_idx_bookings_active_property_hold" ON "booking_reservations" USING btree ("property_id") WHERE "booking_reservations"."deal_status" IN ('active', 'completed') AND "booking_reservations"."transfer_status" = 'verified' AND "booking_reservations"."seller_status" IN ('pending', 'approved');--> statement-breakpoint
CREATE UNIQUE INDEX "uq_idx_bookings_open_buyer_property" ON "booking_reservations" USING btree ("buyer_id","property_id") WHERE "booking_reservations"."deal_status" = 'active' AND "booking_reservations"."transfer_status" IN ('pending', 'verified') AND "booking_reservations"."seller_status" != 'rejected';--> statement-breakpoint
CREATE INDEX "idx_bookings_buyer" ON "booking_reservations" USING btree ("buyer_id","created_at");--> statement-breakpoint
CREATE INDEX "idx_bookings_property_seller" ON "booking_reservations" USING btree ("property_id","seller_status","created_at");--> statement-breakpoint
CREATE INDEX "idx_bookings_admin_ledger" ON "booking_reservations" USING btree ("transfer_status","created_at");--> statement-breakpoint
CREATE INDEX "idx_bookings_ultimatum_expiry" ON "booking_reservations" USING btree ("ultimatum_deadline_at") WHERE "booking_reservations"."deal_status" = 'active' AND "booking_reservations"."seller_status" = 'approved' AND ("booking_reservations"."full_payment_status" IS NULL OR "booking_reservations"."full_payment_status" = 'failed');--> statement-breakpoint
CREATE INDEX "idx_bookings_deal_status" ON "booking_reservations" USING btree ("deal_status","created_at");--> statement-breakpoint
CREATE INDEX "idx_properties_directory_filter" ON "properties" USING btree ("listing_type","category","currency_code","price") WHERE "properties"."moderation_status" = 'approved' AND "properties"."availability_status" = 'available' AND "properties"."deleted_at" IS NULL;--> statement-breakpoint
CREATE INDEX "idx_properties_newest" ON "properties" USING btree ("created_at") WHERE "properties"."moderation_status" = 'approved' AND "properties"."availability_status" = 'available' AND "properties"."deleted_at" IS NULL;--> statement-breakpoint
CREATE INDEX "idx_properties_featured" ON "properties" USING btree ("created_at") WHERE "properties"."is_featured" = true AND "properties"."moderation_status" = 'approved' AND "properties"."deleted_at" IS NULL;--> statement-breakpoint
CREATE INDEX "idx_properties_seller" ON "properties" USING btree ("seller_id","created_at") WHERE "properties"."deleted_at" IS NULL;--> statement-breakpoint
CREATE INDEX "idx_properties_moderation" ON "properties" USING btree ("moderation_status","created_at") WHERE "properties"."deleted_at" IS NULL;--> statement-breakpoint
CREATE INDEX "idx_property_media_gallery" ON "property_media" USING btree ("property_id","media_type","sort_order");--> statement-breakpoint
CREATE UNIQUE INDEX "uq_idx_property_media_primary" ON "property_media" USING btree ("property_id") WHERE "property_media"."is_primary" = true;--> statement-breakpoint
CREATE INDEX "idx_mortgage_buyer_recent" ON "saved_mortgage_analyses" USING btree ("buyer_id","created_at");--> statement-breakpoint
CREATE INDEX "idx_mortgage_property" ON "saved_mortgage_analyses" USING btree ("property_id") WHERE "saved_mortgage_analyses"."property_id" IS NOT NULL;--> statement-breakpoint
CREATE INDEX "idx_wishlists_buyer_recent" ON "wishlists" USING btree ("buyer_id","created_at");--> statement-breakpoint
CREATE INDEX "idx_wishlists_property" ON "wishlists" USING btree ("property_id");