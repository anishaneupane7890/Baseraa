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
      AND json_extract(slot, '$[0]') GLOB '[0-9][0-9][0-9][0-9]-*'
      AND json_extract(slot, '$[1]') GLOB '[0-9][0-9][0-9][0-9]-*'
      AND json_extract(slot, '$[0]') < json_extract(slot, '$[1]')
    ))
);
--> statement-breakpoint
CREATE UNIQUE INDEX `uq_idx_appointments_active_slot` ON `appointments` (`property_id`,`buyer_id`,`slot`) WHERE "appointments"."status" IN ('pending', 'approved');--> statement-breakpoint
CREATE INDEX `idx_appointments_buyer` ON `appointments` (`buyer_id`,`slot`);--> statement-breakpoint
CREATE INDEX `idx_appointments_property_status` ON `appointments` (`property_id`,`status`,`slot`);--> statement-breakpoint
PRAGMA foreign_keys=OFF;--> statement-breakpoint
CREATE TABLE `__new_ownership_transfers` (
	`created_at` text DEFAULT (strftime('%Y-%m-%dT%H:%M:%fZ', 'now')) NOT NULL,
	`updated_at` text DEFAULT (strftime('%Y-%m-%dT%H:%M:%fZ', 'now')) NOT NULL,
	`id` text PRIMARY KEY NOT NULL,
	`booking_id` text NOT NULL,
	`seller_verified` integer DEFAULT false NOT NULL,
	`seller_verified_at` text,
	`seller_proof_images` text DEFAULT '[]' NOT NULL,
	`seller_note` text,
	`admin_status` text DEFAULT 'pending' NOT NULL,
	`admin_reviewed_at` text,
	`admin_reviewed_by` text,
	`admin_note` text,
	`buyer_verified` integer DEFAULT false NOT NULL,
	`buyer_verified_at` text,
	`buyer_note` text,
	`payout_released` integer DEFAULT false NOT NULL,
	`payout_released_at` text,
	`payout_released_by` text,
	`payout_reference` text(120),
	FOREIGN KEY (`booking_id`) REFERENCES `property_bookings`(`id`) ON UPDATE no action ON DELETE restrict,
	FOREIGN KEY (`admin_reviewed_by`) REFERENCES `user`(`id`) ON UPDATE no action ON DELETE set null,
	FOREIGN KEY (`payout_released_by`) REFERENCES `user`(`id`) ON UPDATE no action ON DELETE set null,
	CONSTRAINT "ck_ownership_transfers_seller_audit" CHECK(("__new_ownership_transfers"."seller_verified" = false) OR ("__new_ownership_transfers"."seller_verified_at" IS NOT NULL)),
	CONSTRAINT "ck_ownership_transfers_admin_audit" CHECK(("__new_ownership_transfers"."admin_status" = 'pending') OR ("__new_ownership_transfers"."admin_reviewed_at" IS NOT NULL AND "__new_ownership_transfers"."admin_reviewed_by" IS NOT NULL)),
	CONSTRAINT "ck_ownership_transfers_buyer_audit" CHECK(("__new_ownership_transfers"."buyer_verified" = false) OR ("__new_ownership_transfers"."buyer_verified_at" IS NOT NULL)),
	CONSTRAINT "ck_ownership_transfers_payout_requires_both" CHECK(("__new_ownership_transfers"."payout_released" = false) OR ("__new_ownership_transfers"."seller_verified" = true AND "__new_ownership_transfers"."admin_status" = 'approved' AND "__new_ownership_transfers"."buyer_verified" = true AND "__new_ownership_transfers"."payout_released_at" IS NOT NULL AND "__new_ownership_transfers"."payout_released_by" IS NOT NULL))
);
--> statement-breakpoint
INSERT INTO `__new_ownership_transfers`("created_at", "updated_at", "id", "booking_id", "seller_verified", "seller_verified_at", "seller_proof_images", "seller_note", "admin_status", "admin_reviewed_at", "admin_reviewed_by", "admin_note", "buyer_verified", "buyer_verified_at", "buyer_note", "payout_released", "payout_released_at", "payout_released_by", "payout_reference") SELECT "created_at", "updated_at", "id", "booking_id", "seller_verified", "seller_verified_at", "seller_proof_images", "seller_note", 'pending', NULL, NULL, NULL, "buyer_verified", "buyer_verified_at", "buyer_note", "payout_released", "payout_released_at", "payout_released_by", "payout_reference" FROM `ownership_transfers`;--> statement-breakpoint
DROP TABLE `ownership_transfers`;--> statement-breakpoint
ALTER TABLE `__new_ownership_transfers` RENAME TO `ownership_transfers`;--> statement-breakpoint
PRAGMA foreign_keys=ON;--> statement-breakpoint
CREATE UNIQUE INDEX `ownership_transfers_booking_id_unique` ON `ownership_transfers` (`booking_id`);--> statement-breakpoint
CREATE INDEX `idx_ownership_transfers_admin_status` ON `ownership_transfers` (`admin_status`,`created_at`);--> statement-breakpoint
CREATE INDEX `idx_ownership_transfers_payout_status` ON `ownership_transfers` (`payout_released`,`created_at`);--> statement-breakpoint
CREATE TABLE `__new_blog_posts` (
	`created_at` text DEFAULT (strftime('%Y-%m-%dT%H:%M:%fZ', 'now')) NOT NULL,
	`updated_at` text DEFAULT (strftime('%Y-%m-%dT%H:%M:%fZ', 'now')) NOT NULL,
	`id` text PRIMARY KEY NOT NULL,
	`user_id` text NOT NULL,
	`title` text NOT NULL,
	`content` text DEFAULT '' NOT NULL,
	`category` text DEFAULT 'market_trends' NOT NULL,
	`excerpt` text DEFAULT '' NOT NULL,
	`read_time_minutes` integer DEFAULT 1 NOT NULL,
	`is_featured` integer DEFAULT false NOT NULL,
	`status` text DEFAULT 'published' NOT NULL,
	`published_at` text,
	`image_urls` text DEFAULT '[]' NOT NULL,
	FOREIGN KEY (`user_id`) REFERENCES `user`(`id`) ON UPDATE no action ON DELETE cascade,
	CONSTRAINT "ck_blog_posts_read_time" CHECK("__new_blog_posts"."read_time_minutes" > 0)
);
--> statement-breakpoint
INSERT INTO `__new_blog_posts`("created_at", "updated_at", "id", "user_id", "title", "content", "category", "excerpt", "read_time_minutes", "is_featured", "status", "published_at", "image_urls") SELECT "created_at", "updated_at", "id", "user_id", "title", "content", 'market_trends', '', 1, 0, 'published', NULL, "image_urls" FROM `blog_posts`;--> statement-breakpoint
DROP TABLE `blog_posts`;--> statement-breakpoint
ALTER TABLE `__new_blog_posts` RENAME TO `blog_posts`;--> statement-breakpoint
CREATE INDEX `posts_user_id_idx` ON `blog_posts` (`user_id`);--> statement-breakpoint
CREATE INDEX `posts_title_idx` ON `blog_posts` (`title`);--> statement-breakpoint
CREATE INDEX `idx_blog_posts_feed` ON `blog_posts` (`category`,`status`,`published_at`);