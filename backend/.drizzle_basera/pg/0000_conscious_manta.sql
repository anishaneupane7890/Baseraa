CREATE TYPE "public"."appointment_status" AS ENUM('pending', 'approved', 'rejected', 'cancelled');--> statement-breakpoint
CREATE TYPE "public"."area_measure" AS ENUM('kattha', 'meter', 'acre', 'sq_ft', 'sq_m', 'ropani', 'aana', 'dhur');--> statement-breakpoint
CREATE TYPE "public"."availability_status" AS ENUM('available', 'booked', 'sold');--> statement-breakpoint
CREATE TYPE "public"."blog_category" AS ENUM('market_trends', 'property_deals', 'buyer_guides', 'financing');--> statement-breakpoint
CREATE TYPE "public"."blog_status" AS ENUM('draft', 'published');--> statement-breakpoint
CREATE TYPE "public"."down_payment_mode" AS ENUM('percent', 'amount');--> statement-breakpoint
CREATE TYPE "public"."escrow_deal_status" AS ENUM('active', 'completed', 'rejected', 'expired', 'cancelled');--> statement-breakpoint
CREATE TYPE "public"."escrow_transfer_status" AS ENUM('pending', 'verified', 'failed', 'refunded');--> statement-breakpoint
CREATE TYPE "public"."listing_type" AS ENUM('sale', 'rent');--> statement-breakpoint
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
CREATE TABLE "blog_posts" (
	"created_at" timestamp with time zone DEFAULT now() NOT NULL,
	"updated_at" timestamp with time zone DEFAULT now() NOT NULL,
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"user_id" uuid NOT NULL,
	"title" text NOT NULL,
	"content" text DEFAULT '' NOT NULL,
	"image_urls" jsonb DEFAULT '[]'::jsonb NOT NULL
);
--> statement-breakpoint
CREATE TABLE "post_likes" (
	"created_at" timestamp with time zone DEFAULT now() NOT NULL,
	"updated_at" timestamp with time zone DEFAULT now() NOT NULL,
	"post_id" uuid NOT NULL,
	"user_id" uuid NOT NULL,
	CONSTRAINT "pk_post_likes" PRIMARY KEY("post_id","user_id")
);
--> statement-breakpoint
CREATE TABLE "properties" (
	"created_at" timestamp with time zone DEFAULT now() NOT NULL,
	"updated_at" timestamp with time zone DEFAULT now() NOT NULL,
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"seller_id" uuid NOT NULL,
	"title" varchar(160) NOT NULL,
	"description" text NOT NULL,
	"category" "property_category" NOT NULL,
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
	"is_featured" boolean DEFAULT false NOT NULL,
	"availability_status" "availability_status" DEFAULT 'available' NOT NULL,
	"photos" json,
	"video" varchar(255),
	"deleted_at" timestamp with time zone,
	CONSTRAINT "ck_properties_prices" CHECK ("properties"."price" > 0 AND "properties"."booking_fee_amount" >= 0 AND "properties"."booking_fee_amount" <= "properties"."price"),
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
CREATE TABLE "property_comment_likes" (
	"comment_id" uuid NOT NULL,
	"user_id" uuid NOT NULL,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL,
	CONSTRAINT "pk_property_comment_likes" PRIMARY KEY("comment_id","user_id")
);
--> statement-breakpoint
CREATE TABLE "property_comments" (
	"created_at" timestamp with time zone DEFAULT now() NOT NULL,
	"updated_at" timestamp with time zone DEFAULT now() NOT NULL,
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"property_id" uuid NOT NULL,
	"user_id" uuid NOT NULL,
	"parent_id" uuid,
	"body" text NOT NULL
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
ALTER TABLE "blog_posts" ADD CONSTRAINT "blog_posts_user_id_user_id_fk" FOREIGN KEY ("user_id") REFERENCES "public"."user"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "post_likes" ADD CONSTRAINT "post_likes_post_id_blog_posts_id_fk" FOREIGN KEY ("post_id") REFERENCES "public"."blog_posts"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "post_likes" ADD CONSTRAINT "post_likes_user_id_user_id_fk" FOREIGN KEY ("user_id") REFERENCES "public"."user"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "properties" ADD CONSTRAINT "fk_properties_seller" FOREIGN KEY ("seller_id") REFERENCES "public"."user"("id") ON DELETE restrict ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "property_comment_likes" ADD CONSTRAINT "property_comment_likes_comment_id_property_comments_id_fk" FOREIGN KEY ("comment_id") REFERENCES "public"."property_comments"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "property_comment_likes" ADD CONSTRAINT "property_comment_likes_user_id_user_id_fk" FOREIGN KEY ("user_id") REFERENCES "public"."user"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "property_comments" ADD CONSTRAINT "property_comments_property_id_properties_id_fk" FOREIGN KEY ("property_id") REFERENCES "public"."properties"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "property_comments" ADD CONSTRAINT "property_comments_user_id_user_id_fk" FOREIGN KEY ("user_id") REFERENCES "public"."user"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "property_comments" ADD CONSTRAINT "property_comments_parent_id_property_comments_id_fk" FOREIGN KEY ("parent_id") REFERENCES "public"."property_comments"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "wishlists" ADD CONSTRAINT "fk_wishlists_buyer" FOREIGN KEY ("buyer_id") REFERENCES "public"."user"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "wishlists" ADD CONSTRAINT "fk_wishlists_property" FOREIGN KEY ("property_id") REFERENCES "public"."properties"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
CREATE INDEX "account_userId_idx" ON "account" USING btree ("user_id");--> statement-breakpoint
CREATE INDEX "session_userId_idx" ON "session" USING btree ("user_id");--> statement-breakpoint
CREATE INDEX "verification_identifier_idx" ON "verification" USING btree ("identifier");--> statement-breakpoint
CREATE INDEX "posts_user_id_idx" ON "blog_posts" USING btree ("user_id");--> statement-breakpoint
CREATE INDEX "posts_fts_idx" ON "blog_posts" USING gin (to_tsvector('english', coalesce("title", '') || ' ' || coalesce("content", '')));--> statement-breakpoint
CREATE INDEX "posts_title_idx" ON "blog_posts" USING btree ("title");--> statement-breakpoint
CREATE INDEX "idx_properties_directory_filter" ON "properties" USING btree ("category","currency_code","price") WHERE "properties"."availability_status" = 'available' AND "properties"."deleted_at" IS NULL;--> statement-breakpoint
CREATE INDEX "idx_properties_newest" ON "properties" USING btree ("created_at") WHERE "properties"."availability_status" = 'available' AND "properties"."deleted_at" IS NULL;--> statement-breakpoint
CREATE INDEX "idx_properties_featured" ON "properties" USING btree ("created_at") WHERE "properties"."is_featured" = true AND "properties"."deleted_at" IS NULL;--> statement-breakpoint
CREATE INDEX "idx_properties_seller" ON "properties" USING btree ("seller_id","created_at") WHERE "properties"."deleted_at" IS NULL;--> statement-breakpoint
CREATE INDEX "idx_property_comments_property" ON "property_comments" USING btree ("property_id","parent_id");--> statement-breakpoint
CREATE INDEX "idx_wishlists_buyer_recent" ON "wishlists" USING btree ("buyer_id","created_at");--> statement-breakpoint
CREATE INDEX "idx_wishlists_property" ON "wishlists" USING btree ("property_id");