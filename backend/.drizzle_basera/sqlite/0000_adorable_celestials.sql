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
CREATE TABLE `blog_posts` (
	`created_at` text DEFAULT (strftime('%Y-%m-%dT%H:%M:%fZ', 'now')) NOT NULL,
	`updated_at` text DEFAULT (strftime('%Y-%m-%dT%H:%M:%fZ', 'now')) NOT NULL,
	`id` text PRIMARY KEY NOT NULL,
	`user_id` text NOT NULL,
	`title` text NOT NULL,
	`content` text DEFAULT '' NOT NULL,
	`image_urls` text DEFAULT '[]' NOT NULL,
	FOREIGN KEY (`user_id`) REFERENCES `user`(`id`) ON UPDATE no action ON DELETE cascade
);
--> statement-breakpoint
CREATE INDEX `posts_user_id_idx` ON `blog_posts` (`user_id`);--> statement-breakpoint
CREATE INDEX `posts_title_idx` ON `blog_posts` (`title`);--> statement-breakpoint
CREATE TABLE `booking_reservations` (
	`created_at` text DEFAULT (strftime('%Y-%m-%dT%H:%M:%fZ', 'now')) NOT NULL,
	`updated_at` text DEFAULT (strftime('%Y-%m-%dT%H:%M:%fZ', 'now')) NOT NULL,
	`id` text PRIMARY KEY NOT NULL,
	`buyer_id` text NOT NULL,
	`property_id` text NOT NULL,
	`proposed_meeting_time` text NOT NULL,
	`booking_price_paid` numeric NOT NULL,
	`booking_status` text DEFAULT 'reserved' NOT NULL,
	`cancelled_at` text,
	`refunded_at` text,
	FOREIGN KEY (`buyer_id`) REFERENCES `user`(`id`) ON UPDATE no action ON DELETE restrict,
	FOREIGN KEY (`property_id`) REFERENCES `properties`(`id`) ON UPDATE no action ON DELETE restrict,
	CONSTRAINT "ck_booking_reservations_price_positive" CHECK("booking_reservations"."booking_price_paid" > 0),
	CONSTRAINT "ck_booking_reservations_cancel_state" CHECK(("booking_reservations"."booking_status" != 'cancelled' AND "booking_reservations"."cancelled_at" IS NULL) OR ("booking_reservations"."booking_status" = 'cancelled' AND "booking_reservations"."cancelled_at" IS NOT NULL))
);
--> statement-breakpoint
CREATE UNIQUE INDEX `uq_idx_booking_reservations_active_property` ON `booking_reservations` (`property_id`) WHERE "booking_reservations"."booking_status" = 'reserved';--> statement-breakpoint
CREATE INDEX `idx_booking_reservations_buyer` ON `booking_reservations` (`buyer_id`,`created_at`);--> statement-breakpoint
CREATE INDEX `idx_booking_reservations_property` ON `booking_reservations` (`property_id`,`booking_status`);--> statement-breakpoint
CREATE TABLE `ownership_transfers` (
	`created_at` text DEFAULT (strftime('%Y-%m-%dT%H:%M:%fZ', 'now')) NOT NULL,
	`updated_at` text DEFAULT (strftime('%Y-%m-%dT%H:%M:%fZ', 'now')) NOT NULL,
	`id` text PRIMARY KEY NOT NULL,
	`booking_id` text NOT NULL,
	`seller_verified` integer DEFAULT false NOT NULL,
	`seller_verified_at` text,
	`seller_proof_images` text DEFAULT '[]' NOT NULL,
	`seller_note` text,
	`buyer_verified` integer DEFAULT false NOT NULL,
	`buyer_verified_at` text,
	`buyer_note` text,
	`payout_released` integer DEFAULT false NOT NULL,
	`payout_released_at` text,
	`payout_released_by` text,
	`payout_reference` text(120),
	FOREIGN KEY (`booking_id`) REFERENCES `property_bookings`(`id`) ON UPDATE no action ON DELETE restrict,
	FOREIGN KEY (`payout_released_by`) REFERENCES `user`(`id`) ON UPDATE no action ON DELETE set null,
	CONSTRAINT "ck_ownership_transfers_seller_audit" CHECK(("ownership_transfers"."seller_verified" = false) OR ("ownership_transfers"."seller_verified_at" IS NOT NULL)),
	CONSTRAINT "ck_ownership_transfers_buyer_audit" CHECK(("ownership_transfers"."buyer_verified" = false) OR ("ownership_transfers"."buyer_verified_at" IS NOT NULL)),
	CONSTRAINT "ck_ownership_transfers_payout_requires_both" CHECK(("ownership_transfers"."payout_released" = false) OR ("ownership_transfers"."seller_verified" = true AND "ownership_transfers"."buyer_verified" = true AND "ownership_transfers"."payout_released_at" IS NOT NULL AND "ownership_transfers"."payout_released_by" IS NOT NULL))
);
--> statement-breakpoint
CREATE UNIQUE INDEX `ownership_transfers_booking_id_unique` ON `ownership_transfers` (`booking_id`);--> statement-breakpoint
CREATE INDEX `idx_ownership_transfers_payout_status` ON `ownership_transfers` (`payout_released`,`created_at`);--> statement-breakpoint
CREATE TABLE `post_likes` (
	`created_at` text DEFAULT (strftime('%Y-%m-%dT%H:%M:%fZ', 'now')) NOT NULL,
	`updated_at` text DEFAULT (strftime('%Y-%m-%dT%H:%M:%fZ', 'now')) NOT NULL,
	`post_id` text NOT NULL,
	`user_id` text NOT NULL,
	PRIMARY KEY(`post_id`, `user_id`),
	FOREIGN KEY (`post_id`) REFERENCES `blog_posts`(`id`) ON UPDATE no action ON DELETE cascade,
	FOREIGN KEY (`user_id`) REFERENCES `user`(`id`) ON UPDATE no action ON DELETE cascade
);
--> statement-breakpoint
CREATE TABLE `properties` (
	`created_at` text DEFAULT (strftime('%Y-%m-%dT%H:%M:%fZ', 'now')) NOT NULL,
	`updated_at` text DEFAULT (strftime('%Y-%m-%dT%H:%M:%fZ', 'now')) NOT NULL,
	`id` text PRIMARY KEY NOT NULL,
	`seller_id` text NOT NULL,
	`title` text(160) NOT NULL,
	`description` text NOT NULL,
	`category` text NOT NULL,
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
	`property_status` text DEFAULT 'available' NOT NULL,
	`photos` text,
	`video` text(255),
	`deleted_at` text,
	FOREIGN KEY (`seller_id`) REFERENCES `user`(`id`) ON UPDATE no action ON DELETE restrict,
	CONSTRAINT "ck_properties_prices" CHECK("properties"."price" > 0 AND "properties"."booking_fee_amount" >= 0 AND "properties"."booking_fee_amount" <= "properties"."price"),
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
CREATE INDEX `idx_properties_directory_filter` ON `properties` (`category`,`currency_code`,`price`) WHERE "properties"."property_status" = 'available' AND "properties"."deleted_at" IS NULL;--> statement-breakpoint
CREATE INDEX `idx_properties_newest` ON `properties` (`created_at`) WHERE "properties"."property_status" = 'available' AND "properties"."deleted_at" IS NULL;--> statement-breakpoint
CREATE INDEX `idx_properties_seller` ON `properties` (`seller_id`,`created_at`) WHERE "properties"."deleted_at" IS NULL;--> statement-breakpoint
CREATE TABLE `property_bookings` (
	`created_at` text DEFAULT (strftime('%Y-%m-%dT%H:%M:%fZ', 'now')) NOT NULL,
	`updated_at` text DEFAULT (strftime('%Y-%m-%dT%H:%M:%fZ', 'now')) NOT NULL,
	`id` text PRIMARY KEY NOT NULL,
	`buyer_id` text NOT NULL,
	`property_id` text NOT NULL,
	`reservation_id` text,
	`amount_paid` numeric NOT NULL,
	`payment_reference` text(120),
	`cancel_requested` integer DEFAULT false NOT NULL,
	`cancel_requested_at` text,
	`cancel_reason` text,
	`cancelled_at` text,
	FOREIGN KEY (`buyer_id`) REFERENCES `user`(`id`) ON UPDATE no action ON DELETE restrict,
	FOREIGN KEY (`property_id`) REFERENCES `properties`(`id`) ON UPDATE no action ON DELETE restrict,
	FOREIGN KEY (`reservation_id`) REFERENCES `booking_reservations`(`id`) ON UPDATE no action ON DELETE set null,
	CONSTRAINT "ck_property_bookings_amount_positive" CHECK("property_bookings"."amount_paid" > 0)
);
--> statement-breakpoint
CREATE UNIQUE INDEX `uq_idx_property_bookings_property` ON `property_bookings` (`property_id`) WHERE "property_bookings"."cancelled_at" IS NULL;--> statement-breakpoint
CREATE INDEX `idx_property_bookings_buyer` ON `property_bookings` (`buyer_id`,`created_at`);--> statement-breakpoint
CREATE INDEX `idx_property_bookings_reservation` ON `property_bookings` (`reservation_id`);--> statement-breakpoint
CREATE TABLE `property_comment_likes` (
	`comment_id` text NOT NULL,
	`user_id` text NOT NULL,
	`created_at` text DEFAULT (strftime('%Y-%m-%dT%H:%M:%fZ', 'now')) NOT NULL,
	PRIMARY KEY(`comment_id`, `user_id`),
	FOREIGN KEY (`comment_id`) REFERENCES `property_comments`(`id`) ON UPDATE no action ON DELETE cascade,
	FOREIGN KEY (`user_id`) REFERENCES `user`(`id`) ON UPDATE no action ON DELETE cascade
);
--> statement-breakpoint
CREATE TABLE `property_comments` (
	`created_at` text DEFAULT (strftime('%Y-%m-%dT%H:%M:%fZ', 'now')) NOT NULL,
	`updated_at` text DEFAULT (strftime('%Y-%m-%dT%H:%M:%fZ', 'now')) NOT NULL,
	`id` text PRIMARY KEY NOT NULL,
	`property_id` text NOT NULL,
	`user_id` text NOT NULL,
	`parent_id` text,
	`body` text NOT NULL,
	FOREIGN KEY (`property_id`) REFERENCES `properties`(`id`) ON UPDATE no action ON DELETE cascade,
	FOREIGN KEY (`user_id`) REFERENCES `user`(`id`) ON UPDATE no action ON DELETE cascade,
	FOREIGN KEY (`parent_id`) REFERENCES `property_comments`(`id`) ON UPDATE no action ON DELETE cascade
);
--> statement-breakpoint
CREATE INDEX `idx_property_comments_property` ON `property_comments` (`property_id`,`parent_id`);--> statement-breakpoint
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