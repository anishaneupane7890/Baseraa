CREATE TABLE `account` (
	`created_at` text DEFAULT (strftime('%Y-%m-%dT%H:%M:%fZ', 'now')) NOT NULL,
	`updated_at` text DEFAULT (strftime('%Y-%m-%dT%H:%M:%fZ', 'now')) NOT NULL,
	`id` text PRIMARY KEY NOT NULL,
	`user_id` text NOT NULL,
	`account_id` text NOT NULL,
	`provider_id` text NOT NULL,
	`access_token` text,
	`refresh_token` text,
	`access_token_expires_at` text,
	`refresh_token_expires_at` text,
	`scope` text,
	`id_token` text,
	`password` text,
	FOREIGN KEY (`user_id`) REFERENCES `user`(`id`) ON UPDATE no action ON DELETE cascade
);
--> statement-breakpoint
CREATE INDEX `account_userId_idx` ON `account` (`user_id`);--> statement-breakpoint
CREATE TABLE `session` (
	`created_at` text DEFAULT (strftime('%Y-%m-%dT%H:%M:%fZ', 'now')) NOT NULL,
	`updated_at` text DEFAULT (strftime('%Y-%m-%dT%H:%M:%fZ', 'now')) NOT NULL,
	`id` text PRIMARY KEY NOT NULL,
	`user_id` text NOT NULL,
	`token` text(255) NOT NULL,
	`expires_at` text NOT NULL,
	`ip_address` text,
	`user_agent` text,
	`impersonated_by` text,
	FOREIGN KEY (`user_id`) REFERENCES `user`(`id`) ON UPDATE no action ON DELETE cascade
);
--> statement-breakpoint
CREATE UNIQUE INDEX `session_token_unique` ON `session` (`token`);--> statement-breakpoint
CREATE INDEX `session_userId_idx` ON `session` (`user_id`);--> statement-breakpoint
CREATE TABLE `user` (
	`created_at` text DEFAULT (strftime('%Y-%m-%dT%H:%M:%fZ', 'now')) NOT NULL,
	`updated_at` text DEFAULT (strftime('%Y-%m-%dT%H:%M:%fZ', 'now')) NOT NULL,
	`id` text PRIMARY KEY NOT NULL,
	`name` text NOT NULL,
	`email` text(255) NOT NULL,
	`email_verified` integer NOT NULL,
	`image` text,
	`whatsapp_number` text(20),
	`role` text DEFAULT 'user' NOT NULL,
	`banned` integer,
	`ban_reason` text,
	`ban_expires` text
);
--> statement-breakpoint
CREATE UNIQUE INDEX `user_email_unique` ON `user` (`email`);--> statement-breakpoint
CREATE TABLE `verification` (
	`created_at` text DEFAULT (strftime('%Y-%m-%dT%H:%M:%fZ', 'now')) NOT NULL,
	`updated_at` text DEFAULT (strftime('%Y-%m-%dT%H:%M:%fZ', 'now')) NOT NULL,
	`id` text PRIMARY KEY NOT NULL,
	`identifier` text NOT NULL,
	`value` text NOT NULL,
	`expires_at` text NOT NULL
);
--> statement-breakpoint
CREATE INDEX `verification_identifier_idx` ON `verification` (`identifier`);--> statement-breakpoint
CREATE TABLE `appointments` (
	`created_at` text DEFAULT (strftime('%Y-%m-%dT%H:%M:%fZ', 'now')) NOT NULL,
	`updated_at` text DEFAULT (strftime('%Y-%m-%dT%H:%M:%fZ', 'now')) NOT NULL,
	`id` text PRIMARY KEY NOT NULL,
	`property_id` text NOT NULL,
	`buyer_id` text NOT NULL,
	`requester_name` text(120) NOT NULL,
	`requester_contact` text(255) NOT NULL,
	`slot` text NOT NULL,
	`note` text,
	`status` text DEFAULT 'pending' NOT NULL,
	`decided_at` text,
	FOREIGN KEY (`property_id`) REFERENCES `properties`(`id`) ON UPDATE no action ON DELETE restrict,
	FOREIGN KEY (`buyer_id`) REFERENCES `user`(`id`) ON UPDATE no action ON DELETE restrict,
	CONSTRAINT "ck_appointments_slot" CHECK((
      json_valid(slot)
      AND json_type(slot) = 'array'
      AND json_array_length(slot) = 2
      AND json_type(slot, '$[0]') = 'text'
      AND json_type(slot, '$[1]') = 'text'
      AND json_extract(slot, '$[0]') GLOB ?
      AND json_extract(slot, '$[1]') GLOB ?
      AND json_extract(slot, '$[0]') < json_extract(slot, '$[1]')
    ))
);
--> statement-breakpoint
CREATE UNIQUE INDEX `uq_idx_appointments_active_slot` ON `appointments` (`property_id`,`buyer_id`,`slot`) WHERE "appointments"."status" IN ('pending', 'approved');--> statement-breakpoint
CREATE INDEX `idx_appointments_buyer` ON `appointments` (`buyer_id`,`slot`);--> statement-breakpoint
CREATE INDEX `idx_appointments_property_status` ON `appointments` (`property_id`,`status`,`slot`);--> statement-breakpoint
CREATE TABLE `blog_posts` (
	`created_at` text DEFAULT (strftime('%Y-%m-%dT%H:%M:%fZ', 'now')) NOT NULL,
	`updated_at` text DEFAULT (strftime('%Y-%m-%dT%H:%M:%fZ', 'now')) NOT NULL,
	`id` text PRIMARY KEY NOT NULL,
	`author_id` text NOT NULL,
	`slug` text(160) NOT NULL,
	`title` text(200) NOT NULL,
	`excerpt` text NOT NULL,
	`content` text NOT NULL,
	`cover_image_url` text,
	`cover_image_alt` text(255),
	`category` text NOT NULL,
	`read_time_minutes` integer NOT NULL,
	`is_featured` integer DEFAULT false NOT NULL,
	`status` text DEFAULT 'draft' NOT NULL,
	`published_at` text,
	FOREIGN KEY (`author_id`) REFERENCES `user`(`id`) ON UPDATE no action ON DELETE restrict,
	CONSTRAINT "ck_blog_posts_read_time" CHECK("blog_posts"."read_time_minutes" > 0),
	CONSTRAINT "ck_blog_posts_publish_state" CHECK(("blog_posts"."status" = 'draft' AND "blog_posts"."published_at" IS NULL) OR ("blog_posts"."status" = 'published' AND "blog_posts"."published_at" IS NOT NULL))
);
--> statement-breakpoint
CREATE UNIQUE INDEX `uq_idx_blog_posts_featured` ON `blog_posts` (`is_featured`) WHERE "blog_posts"."is_featured" = true AND "blog_posts"."status" = 'published';--> statement-breakpoint
CREATE INDEX `idx_blog_posts_feed` ON `blog_posts` (`category`,`published_at`) WHERE "blog_posts"."status" = 'published';--> statement-breakpoint
CREATE INDEX `idx_blog_posts_recent_published` ON `blog_posts` (`published_at`) WHERE "blog_posts"."status" = 'published';--> statement-breakpoint
CREATE INDEX `idx_blog_posts_author` ON `blog_posts` (`author_id`,`created_at`);--> statement-breakpoint
CREATE UNIQUE INDEX `uq_blog_posts_slug` ON `blog_posts` (`slug`);--> statement-breakpoint
CREATE TABLE `booking_reservations` (
	`created_at` text DEFAULT (strftime('%Y-%m-%dT%H:%M:%fZ', 'now')) NOT NULL,
	`updated_at` text DEFAULT (strftime('%Y-%m-%dT%H:%M:%fZ', 'now')) NOT NULL,
	`id` text PRIMARY KEY NOT NULL,
	`reference_code` text(24) NOT NULL,
	`property_id` text NOT NULL,
	`buyer_id` text NOT NULL,
	`verified_by` text,
	`currency_code` text(3) NOT NULL,
	`total_price_amount` numeric NOT NULL,
	`fee_amount` numeric NOT NULL,
	`remaining_amount` numeric NOT NULL,
	`deal_status` text DEFAULT 'active' NOT NULL,
	`transfer_status` text DEFAULT 'pending' NOT NULL,
	`verified_at` text,
	`seller_status` text DEFAULT 'pending' NOT NULL,
	`seller_decided_at` text,
	`ultimatum_deadline_at` text,
	`full_payment_reference` text(64),
	`full_payment_status` text,
	`full_payment_submitted_at` text,
	`full_payment_verified_by` text,
	`full_payment_verified_at` text,
	`seller_transfer_confirmed_at` text,
	`seller_transfer_note` text,
	`payout_reference` text(64),
	`payout_released_by` text,
	`payout_released_at` text,
	`expired_at` text,
	FOREIGN KEY (`property_id`) REFERENCES `properties`(`id`) ON UPDATE no action ON DELETE restrict,
	FOREIGN KEY (`buyer_id`) REFERENCES `user`(`id`) ON UPDATE no action ON DELETE restrict,
	FOREIGN KEY (`verified_by`) REFERENCES `user`(`id`) ON UPDATE no action ON DELETE set null,
	FOREIGN KEY (`full_payment_verified_by`) REFERENCES `user`(`id`) ON UPDATE no action ON DELETE set null,
	FOREIGN KEY (`payout_released_by`) REFERENCES `user`(`id`) ON UPDATE no action ON DELETE set null,
	CONSTRAINT "ck_bookings_amounts" CHECK("booking_reservations"."fee_amount" > 0 AND "booking_reservations"."total_price_amount" >= "booking_reservations"."fee_amount" AND "booking_reservations"."remaining_amount" = ("booking_reservations"."total_price_amount" - "booking_reservations"."fee_amount")),
	CONSTRAINT "ck_bookings_verified_audit" CHECK(("booking_reservations"."transfer_status" != 'verified') OR ("booking_reservations"."verified_by" IS NOT NULL AND "booking_reservations"."verified_at" IS NOT NULL)),
	CONSTRAINT "ck_bookings_seller_ultimatum" CHECK(("booking_reservations"."seller_status" != 'approved') OR ("booking_reservations"."seller_decided_at" IS NOT NULL AND "booking_reservations"."ultimatum_deadline_at" IS NOT NULL AND "booking_reservations"."ultimatum_deadline_at" > "booking_reservations"."seller_decided_at")),
	CONSTRAINT "ck_bookings_full_payment_audit" CHECK(("booking_reservations"."full_payment_status" IS NULL AND "booking_reservations"."full_payment_submitted_at" IS NULL) OR ("booking_reservations"."full_payment_status" IS NOT NULL AND "booking_reservations"."full_payment_submitted_at" IS NOT NULL AND "booking_reservations"."full_payment_reference" IS NOT NULL)),
	CONSTRAINT "ck_bookings_full_payment_verified_audit" CHECK(("booking_reservations"."full_payment_status" IS NULL OR "booking_reservations"."full_payment_status" != 'verified') OR ("booking_reservations"."full_payment_verified_by" IS NOT NULL AND "booking_reservations"."full_payment_verified_at" IS NOT NULL)),
	CONSTRAINT "ck_bookings_transfer_requires_full_payment" CHECK(("booking_reservations"."seller_transfer_confirmed_at" IS NULL) OR ("booking_reservations"."full_payment_status" = 'verified')),
	CONSTRAINT "ck_bookings_payout_requires_transfer" CHECK(("booking_reservations"."payout_released_at" IS NULL AND "booking_reservations"."payout_released_by" IS NULL) OR ("booking_reservations"."payout_released_at" IS NOT NULL AND "booking_reservations"."payout_released_by" IS NOT NULL AND "booking_reservations"."payout_reference" IS NOT NULL AND "booking_reservations"."seller_transfer_confirmed_at" IS NOT NULL AND "booking_reservations"."deal_status" = 'completed'))
);
--> statement-breakpoint
CREATE UNIQUE INDEX `uq_idx_bookings_active_property_hold` ON `booking_reservations` (`property_id`) WHERE "booking_reservations"."deal_status" IN ('active', 'completed') AND "booking_reservations"."transfer_status" = 'verified' AND "booking_reservations"."seller_status" IN ('pending', 'approved');--> statement-breakpoint
CREATE UNIQUE INDEX `uq_idx_bookings_open_buyer_property` ON `booking_reservations` (`buyer_id`,`property_id`) WHERE "booking_reservations"."deal_status" = 'active' AND "booking_reservations"."transfer_status" IN ('pending', 'verified') AND "booking_reservations"."seller_status" != 'rejected';--> statement-breakpoint
CREATE INDEX `idx_bookings_buyer` ON `booking_reservations` (`buyer_id`,`created_at`);--> statement-breakpoint
CREATE INDEX `idx_bookings_property_seller` ON `booking_reservations` (`property_id`,`seller_status`,`created_at`);--> statement-breakpoint
CREATE INDEX `idx_bookings_admin_ledger` ON `booking_reservations` (`transfer_status`,`created_at`);--> statement-breakpoint
CREATE INDEX `idx_bookings_ultimatum_expiry` ON `booking_reservations` (`ultimatum_deadline_at`) WHERE "booking_reservations"."deal_status" = 'active' AND "booking_reservations"."seller_status" = 'approved' AND ("booking_reservations"."full_payment_status" IS NULL OR "booking_reservations"."full_payment_status" = 'failed');--> statement-breakpoint
CREATE INDEX `idx_bookings_deal_status` ON `booking_reservations` (`deal_status`,`created_at`);--> statement-breakpoint
CREATE UNIQUE INDEX `uq_bookings_reference_code` ON `booking_reservations` (`reference_code`);--> statement-breakpoint
CREATE TABLE `properties` (
	`created_at` text DEFAULT (strftime('%Y-%m-%dT%H:%M:%fZ', 'now')) NOT NULL,
	`updated_at` text DEFAULT (strftime('%Y-%m-%dT%H:%M:%fZ', 'now')) NOT NULL,
	`id` text PRIMARY KEY NOT NULL,
	`listing_code` text(24) NOT NULL,
	`slug` text(160) NOT NULL,
	`seller_id` text NOT NULL,
	`moderated_by` text,
	`title` text(160) NOT NULL,
	`description` text NOT NULL,
	`category` text NOT NULL,
	`subtype_label` text(80),
	`listing_type` text NOT NULL,
	`rent_interval` text,
	`currency_code` text(3) DEFAULT 'NPR' NOT NULL,
	`price` numeric NOT NULL,
	`booking_fee_amount` numeric NOT NULL,
	`bedrooms` integer,
	`bathrooms` integer,
	`parking_spaces` integer,
	`built_area_sqft` numeric,
	`plot_area_value` numeric,
	`plot_area_unit` text,
	`plot_area_sqft` numeric,
	`address_line` text(255) NOT NULL,
	`locality` text(120) NOT NULL,
	`city` text(100) NOT NULL,
	`region` text(100),
	`postal_code` text(20),
	`location` text NOT NULL,
	`is_title_verified` integer DEFAULT false NOT NULL,
	`is_featured` integer DEFAULT false NOT NULL,
	`moderation_status` text DEFAULT 'pending' NOT NULL,
	`availability_status` text DEFAULT 'available' NOT NULL,
	`moderated_at` text,
	`deleted_at` text,
	FOREIGN KEY (`seller_id`) REFERENCES `user`(`id`) ON UPDATE no action ON DELETE restrict,
	FOREIGN KEY (`moderated_by`) REFERENCES `user`(`id`) ON UPDATE no action ON DELETE set null,
	CONSTRAINT "ck_properties_prices" CHECK("properties"."price" > 0 AND "properties"."booking_fee_amount" >= 0 AND "properties"."booking_fee_amount" <= "properties"."price"),
	CONSTRAINT "ck_properties_rent_interval" CHECK(("properties"."listing_type" = 'sale' AND "properties"."rent_interval" IS NULL) OR ("properties"."listing_type" = 'rent' AND "properties"."rent_interval" IS NOT NULL)),
	CONSTRAINT "ck_properties_category_specs" CHECK(("properties"."category" = 'land' AND "properties"."built_area_sqft" IS NULL AND "properties"."plot_area_sqft" IS NOT NULL AND "properties"."bedrooms" IS NULL AND "properties"."bathrooms" IS NULL) OR ("properties"."category" IN ('home', 'apartment') AND "properties"."built_area_sqft" > 0)),
	CONSTRAINT "ck_properties_plot_area_consistency" CHECK(("properties"."plot_area_value" IS NULL AND "properties"."plot_area_unit" IS NULL AND "properties"."plot_area_sqft" IS NULL) OR ("properties"."plot_area_value" > 0 AND "properties"."plot_area_unit" IS NOT NULL AND "properties"."plot_area_sqft" > 0)),
	CONSTRAINT "ck_properties_room_counts" CHECK(("properties"."bedrooms" IS NULL OR "properties"."bedrooms" >= 0) AND ("properties"."bathrooms" IS NULL OR "properties"."bathrooms" >= 0) AND ("properties"."parking_spaces" IS NULL OR "properties"."parking_spaces" >= 0)),
	CONSTRAINT "ck_properties_location" CHECK((
      json_valid(location)
      AND json_type(location) = 'array'
      AND json_array_length(location) = 2
      AND json_type(location, '$[0]') IN ('integer', 'real')
      AND json_type(location, '$[1]') IN ('integer', 'real')
      AND json_extract(location, '$[0]') BETWEEN -90 AND 90
      AND json_extract(location, '$[1]') BETWEEN -180 AND 180
    ))
);
--> statement-breakpoint
CREATE INDEX `idx_properties_directory_filter` ON `properties` (`listing_type`,`category`,`currency_code`,`price`) WHERE "properties"."moderation_status" = 'approved' AND "properties"."availability_status" = 'available' AND "properties"."deleted_at" IS NULL;--> statement-breakpoint
CREATE INDEX `idx_properties_newest` ON `properties` (`created_at`) WHERE "properties"."moderation_status" = 'approved' AND "properties"."availability_status" = 'available' AND "properties"."deleted_at" IS NULL;--> statement-breakpoint
CREATE INDEX `idx_properties_featured` ON `properties` (`created_at`) WHERE "properties"."is_featured" = true AND "properties"."moderation_status" = 'approved' AND "properties"."deleted_at" IS NULL;--> statement-breakpoint
CREATE INDEX `idx_properties_seller` ON `properties` (`seller_id`,`created_at`) WHERE "properties"."deleted_at" IS NULL;--> statement-breakpoint
CREATE INDEX `idx_properties_moderation` ON `properties` (`moderation_status`,`created_at`) WHERE "properties"."deleted_at" IS NULL;--> statement-breakpoint
CREATE UNIQUE INDEX `uq_properties_listing_code` ON `properties` (`listing_code`);--> statement-breakpoint
CREATE UNIQUE INDEX `uq_properties_slug` ON `properties` (`slug`);--> statement-breakpoint
CREATE TABLE `property_media` (
	`created_at` text DEFAULT (strftime('%Y-%m-%dT%H:%M:%fZ', 'now')) NOT NULL,
	`updated_at` text DEFAULT (strftime('%Y-%m-%dT%H:%M:%fZ', 'now')) NOT NULL,
	`id` text PRIMARY KEY NOT NULL,
	`property_id` text NOT NULL,
	`media_type` text NOT NULL,
	`url` text NOT NULL,
	`thumbnail_url` text,
	`alt_text` text(255),
	`file_size_bytes` integer NOT NULL,
	`sort_order` integer DEFAULT 0 NOT NULL,
	`is_primary` integer DEFAULT false NOT NULL,
	FOREIGN KEY (`property_id`) REFERENCES `properties`(`id`) ON UPDATE no action ON DELETE cascade,
	CONSTRAINT "ck_property_media_size" CHECK("property_media"."file_size_bytes" > 0 AND ("property_media"."media_type" = 'video' OR "property_media"."file_size_bytes" <= 10485760)),
	CONSTRAINT "ck_property_media_primary_photo" CHECK(NOT "property_media"."is_primary" OR "property_media"."media_type" = 'photo'),
	CONSTRAINT "ck_property_media_sort" CHECK("property_media"."sort_order" >= 0)
);
--> statement-breakpoint
CREATE INDEX `idx_property_media_gallery` ON `property_media` (`property_id`,`media_type`,`sort_order`);--> statement-breakpoint
CREATE UNIQUE INDEX `uq_idx_property_media_primary` ON `property_media` (`property_id`) WHERE "property_media"."is_primary" = true;--> statement-breakpoint
CREATE TABLE `saved_mortgage_analyses` (
	`created_at` text DEFAULT (strftime('%Y-%m-%dT%H:%M:%fZ', 'now')) NOT NULL,
	`updated_at` text DEFAULT (strftime('%Y-%m-%dT%H:%M:%fZ', 'now')) NOT NULL,
	`id` text PRIMARY KEY NOT NULL,
	`buyer_id` text NOT NULL,
	`property_id` text,
	`label` text(120),
	`currency_code` text(3) DEFAULT 'NPR' NOT NULL,
	`property_price` numeric NOT NULL,
	`down_payment_mode` text DEFAULT 'percent' NOT NULL,
	`down_payment_value` numeric NOT NULL,
	`annual_interest_rate` numeric NOT NULL,
	`loan_tenure_years` integer NOT NULL,
	FOREIGN KEY (`buyer_id`) REFERENCES `user`(`id`) ON UPDATE no action ON DELETE cascade,
	FOREIGN KEY (`property_id`) REFERENCES `properties`(`id`) ON UPDATE no action ON DELETE set null,
	CONSTRAINT "ck_mortgage_price" CHECK("saved_mortgage_analyses"."property_price" > 0),
	CONSTRAINT "ck_mortgage_down_payment" CHECK(("saved_mortgage_analyses"."down_payment_mode" = 'percent' AND "saved_mortgage_analyses"."down_payment_value" > 0 AND "saved_mortgage_analyses"."down_payment_value" < 100) OR ("saved_mortgage_analyses"."down_payment_mode" = 'amount' AND "saved_mortgage_analyses"."down_payment_value" >= 0 AND "saved_mortgage_analyses"."down_payment_value" < "saved_mortgage_analyses"."property_price")),
	CONSTRAINT "ck_mortgage_rate_tenure" CHECK("saved_mortgage_analyses"."annual_interest_rate" >= 0 AND "saved_mortgage_analyses"."annual_interest_rate" <= 100 AND "saved_mortgage_analyses"."loan_tenure_years" BETWEEN 1 AND 50)
);
--> statement-breakpoint
CREATE INDEX `idx_mortgage_buyer_recent` ON `saved_mortgage_analyses` (`buyer_id`,`created_at`);--> statement-breakpoint
CREATE INDEX `idx_mortgage_property` ON `saved_mortgage_analyses` (`property_id`) WHERE "saved_mortgage_analyses"."property_id" IS NOT NULL;--> statement-breakpoint
CREATE TABLE `wishlists` (
	`buyer_id` text NOT NULL,
	`property_id` text NOT NULL,
	`created_at` text DEFAULT (strftime('%Y-%m-%dT%H:%M:%fZ', 'now')) NOT NULL,
	`updated_at` text DEFAULT (strftime('%Y-%m-%dT%H:%M:%fZ', 'now')) NOT NULL,
	PRIMARY KEY(`buyer_id`, `property_id`),
	FOREIGN KEY (`buyer_id`) REFERENCES `user`(`id`) ON UPDATE no action ON DELETE cascade,
	FOREIGN KEY (`property_id`) REFERENCES `properties`(`id`) ON UPDATE no action ON DELETE cascade
);
--> statement-breakpoint
CREATE INDEX `idx_wishlists_buyer_recent` ON `wishlists` (`buyer_id`,`created_at`);--> statement-breakpoint
CREATE INDEX `idx_wishlists_property` ON `wishlists` (`property_id`);