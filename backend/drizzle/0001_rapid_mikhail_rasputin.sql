CREATE TYPE "public"."escrow_deal_status" AS ENUM('active', 'completed', 'rejected', 'expired', 'cancelled');--> statement-breakpoint
ALTER TABLE "users" DROP CONSTRAINT "ck_users_account_code_role";--> statement-breakpoint
ALTER TABLE "booking_reservations" DROP CONSTRAINT "ck_bookings_fee_positive";--> statement-breakpoint
ALTER TABLE "users" ALTER COLUMN "role" SET DATA TYPE text;--> statement-breakpoint
UPDATE "users" SET "role" = 'user' WHERE "role" IN ('buyer', 'seller');--> statement-breakpoint
UPDATE "users" SET "account_code" = regexp_replace("account_code", '^BSR-SLR-', 'BSR-ACC-') WHERE "account_code" ~ '^BSR-SLR-';--> statement-breakpoint
DROP TYPE "public"."user_role";--> statement-breakpoint
CREATE TYPE "public"."user_role" AS ENUM('user', 'admin');--> statement-breakpoint
ALTER TABLE "users" ALTER COLUMN "role" SET DATA TYPE "public"."user_role" USING "role"::"public"."user_role";--> statement-breakpoint
DROP INDEX "uq_idx_bookings_active_property_hold";--> statement-breakpoint
DROP INDEX "uq_idx_bookings_open_buyer_property";--> statement-breakpoint
ALTER TABLE "booking_reservations" ADD COLUMN "total_price_amount" numeric(15, 2) NOT NULL;--> statement-breakpoint
ALTER TABLE "booking_reservations" ADD COLUMN "remaining_amount" numeric(15, 2) NOT NULL;--> statement-breakpoint
ALTER TABLE "booking_reservations" ADD COLUMN "deal_status" "escrow_deal_status" DEFAULT 'active' NOT NULL;--> statement-breakpoint
ALTER TABLE "booking_reservations" ADD COLUMN "ultimatum_deadline_at" timestamp with time zone;--> statement-breakpoint
ALTER TABLE "booking_reservations" ADD COLUMN "full_payment_reference" varchar(64);--> statement-breakpoint
ALTER TABLE "booking_reservations" ADD COLUMN "full_payment_status" "escrow_transfer_status";--> statement-breakpoint
ALTER TABLE "booking_reservations" ADD COLUMN "full_payment_submitted_at" timestamp with time zone;--> statement-breakpoint
ALTER TABLE "booking_reservations" ADD COLUMN "full_payment_verified_by" uuid;--> statement-breakpoint
ALTER TABLE "booking_reservations" ADD COLUMN "full_payment_verified_at" timestamp with time zone;--> statement-breakpoint
ALTER TABLE "booking_reservations" ADD COLUMN "seller_transfer_confirmed_at" timestamp with time zone;--> statement-breakpoint
ALTER TABLE "booking_reservations" ADD COLUMN "seller_transfer_note" text;--> statement-breakpoint
ALTER TABLE "booking_reservations" ADD COLUMN "payout_reference" varchar(64);--> statement-breakpoint
ALTER TABLE "booking_reservations" ADD COLUMN "payout_released_by" uuid;--> statement-breakpoint
ALTER TABLE "booking_reservations" ADD COLUMN "payout_released_at" timestamp with time zone;--> statement-breakpoint
ALTER TABLE "booking_reservations" ADD COLUMN "expired_at" timestamp with time zone;--> statement-breakpoint
ALTER TABLE "booking_reservations" ADD CONSTRAINT "fk_bookings_full_payment_verifier" FOREIGN KEY ("full_payment_verified_by") REFERENCES "public"."users"("id") ON DELETE set null ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "booking_reservations" ADD CONSTRAINT "fk_bookings_payout_releaser" FOREIGN KEY ("payout_released_by") REFERENCES "public"."users"("id") ON DELETE set null ON UPDATE no action;--> statement-breakpoint
CREATE INDEX "idx_bookings_ultimatum_expiry" ON "booking_reservations" USING btree ("ultimatum_deadline_at") WHERE "booking_reservations"."deal_status" = 'active' AND "booking_reservations"."seller_status" = 'approved' AND ("booking_reservations"."full_payment_status" IS NULL OR "booking_reservations"."full_payment_status" = 'failed');--> statement-breakpoint
CREATE INDEX "idx_bookings_deal_status" ON "booking_reservations" USING btree ("deal_status","created_at" DESC NULLS LAST);--> statement-breakpoint
CREATE UNIQUE INDEX "uq_idx_bookings_active_property_hold" ON "booking_reservations" USING btree ("property_id") WHERE "booking_reservations"."deal_status" IN ('active', 'completed') AND "booking_reservations"."transfer_status" = 'verified' AND "booking_reservations"."seller_status" IN ('pending', 'approved');--> statement-breakpoint
CREATE UNIQUE INDEX "uq_idx_bookings_open_buyer_property" ON "booking_reservations" USING btree ("buyer_id","property_id") WHERE "booking_reservations"."deal_status" = 'active' AND "booking_reservations"."transfer_status" IN ('pending', 'verified') AND "booking_reservations"."seller_status" != 'rejected';--> statement-breakpoint
ALTER TABLE "users" ADD CONSTRAINT "ck_users_account_code_role" CHECK (("users"."role" = 'user' AND "users"."account_code" ~ '^BSR-ACC-[0-9]{4,}$') OR ("users"."role" = 'admin' AND "users"."account_code" ~ '^BSR-ADM-[0-9]{4,}$'));--> statement-breakpoint
ALTER TABLE "booking_reservations" ADD CONSTRAINT "ck_bookings_amounts" CHECK ("booking_reservations"."fee_amount" > 0 AND "booking_reservations"."total_price_amount" >= "booking_reservations"."fee_amount" AND "booking_reservations"."remaining_amount" = ("booking_reservations"."total_price_amount" - "booking_reservations"."fee_amount") AND "booking_reservations"."currency_code" ~ '^[A-Z]{3}$');--> statement-breakpoint
ALTER TABLE "booking_reservations" ADD CONSTRAINT "ck_bookings_seller_ultimatum" CHECK (("booking_reservations"."seller_status" != 'approved') OR ("booking_reservations"."seller_decided_at" IS NOT NULL AND "booking_reservations"."ultimatum_deadline_at" IS NOT NULL AND "booking_reservations"."ultimatum_deadline_at" > "booking_reservations"."seller_decided_at"));--> statement-breakpoint
ALTER TABLE "booking_reservations" ADD CONSTRAINT "ck_bookings_full_payment_audit" CHECK (("booking_reservations"."full_payment_status" IS NULL AND "booking_reservations"."full_payment_submitted_at" IS NULL) OR ("booking_reservations"."full_payment_status" IS NOT NULL AND "booking_reservations"."full_payment_submitted_at" IS NOT NULL AND "booking_reservations"."full_payment_reference" IS NOT NULL));--> statement-breakpoint
ALTER TABLE "booking_reservations" ADD CONSTRAINT "ck_bookings_full_payment_verified_audit" CHECK (("booking_reservations"."full_payment_status" IS DISTINCT FROM 'verified') OR ("booking_reservations"."full_payment_verified_by" IS NOT NULL AND "booking_reservations"."full_payment_verified_at" IS NOT NULL));--> statement-breakpoint
ALTER TABLE "booking_reservations" ADD CONSTRAINT "ck_bookings_transfer_requires_full_payment" CHECK (("booking_reservations"."seller_transfer_confirmed_at" IS NULL) OR ("booking_reservations"."full_payment_status" = 'verified'));--> statement-breakpoint
ALTER TABLE "booking_reservations" ADD CONSTRAINT "ck_bookings_payout_requires_transfer" CHECK (("booking_reservations"."payout_released_at" IS NULL AND "booking_reservations"."payout_released_by" IS NULL) OR ("booking_reservations"."payout_released_at" IS NOT NULL AND "booking_reservations"."payout_released_by" IS NOT NULL AND "booking_reservations"."payout_reference" IS NOT NULL AND "booking_reservations"."seller_transfer_confirmed_at" IS NOT NULL AND "booking_reservations"."deal_status" = 'completed'));