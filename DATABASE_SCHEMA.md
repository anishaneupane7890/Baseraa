# Baseraa — Database Schema (PostgreSQL 16+)

## 1. Shared Conventions & Enums

- **Primary Keys**: `UUID` (`uuidv7()`) unless composite natural PK (`wishlists`).
- **Timestamps**: `TIMESTAMPTZ` stored in UTC (`DEFAULT now()`).
- **Currency**: `CHAR(3)` ISO 4217 code (e.g. `NPR`, `USD`) paired with `NUMERIC(15,2)`.
- **Soft Delete**: `deleted_at TIMESTAMPTZ` on `users` and `properties`, enforced via partial indexes (`WHERE deleted_at IS NULL`) and `ON DELETE RESTRICT` on financial/audit children.

| Enum Name | Values |
| :--- | :--- |
| `user_role` | `'user'`, `'admin'` |
| `property_category` | `'home'`, `'land'`, `'apartment'` |
| `listing_type` | `'sale'`, `'rent'` |
| `rent_interval` | `'monthly'`, `'yearly'` |
| `area_unit` | `'sqft'`, `'acres'`, `'ropani'`, `'aana'`, `'dhur'` |
| `moderation_status` | `'pending'`, `'approved'`, `'rejected'` |
| `availability_status` | `'available'`, `'reserved'`, `'sold'`, `'rented'` |
| `media_type` | `'photo'`, `'video'` |
| `appointment_status` | `'pending'`, `'approved'`, `'rejected'`, `'cancelled'` |
| `escrow_transfer_status` | `'pending'`, `'verified'`, `'failed'`, `'refunded'` |
| `seller_decision_status` | `'pending'`, `'approved'`, `'rejected'` |
| `escrow_deal_status` | `'active'`, `'completed'`, `'rejected'`, `'expired'`, `'cancelled'` |
| `down_payment_mode` | `'percent'`, `'amount'` |
| `blog_category` | `'market_trends'`, `'property_deals'`, `'buyer_guides'`, `'financing'` |
| `blog_status` | `'draft'`, `'published'` |

---

## 2. Tables

### 2.1 `users`

| Column | Type | Null | Default | Key / Notes |
| :--- | :--- | :--- | :--- | :--- |
| `id` | `UUID` | `NO` | `uuidv7()` | `PK` |
| `account_code` | `VARCHAR(20)` | `NO` | — | `UK` (`BSR-ACC-*`, `BSR-ADM-*`) |
| `role` | `user_role` | `NO` | — | Unified `'user'` or `'admin'` role |
| `full_name` | `VARCHAR(120)` | `NO` | — | Display name |
| `email` | `VARCHAR(255)` | `NO` | — | Lowercased email |
| `password_hash` | `TEXT` | `NO` | — | Argon2id / bcrypt hash |
| `whatsapp_number` | `VARCHAR(20)` | `YES` | `NULL` | E.164 owner/contact number |
| `is_verified` | `BOOLEAN` | `NO` | `false` | Verified Seller/Owner badge |
| `created_at` | `TIMESTAMPTZ` | `NO` | `now()` | — |
| `updated_at` | `TIMESTAMPTZ` | `NO` | `now()` | — |
| `deleted_at` | `TIMESTAMPTZ` | `YES` | `NULL` | Soft-delete timestamp |

**Constraints**
- `pk_users`: `PRIMARY KEY (id)`
- `uq_users_account_code`: `UNIQUE (account_code)`
- `ck_users_email_lower`: `CHECK (email = lower(email))`
- `ck_users_account_code_role`: `CHECK ((role = 'user' AND account_code ~ '^BSR-ACC-[0-9]{4,}$') OR (role = 'admin' AND account_code ~ '^BSR-ADM-[0-9]{4,}$'))`
- `ck_users_whatsapp_e164`: `CHECK (whatsapp_number IS NULL OR whatsapp_number ~ '^\+[1-9][0-9]{6,14}$')`

**Indexes**
- `uq_idx_users_email_active`: `UNIQUE BTREE (email) WHERE deleted_at IS NULL`
- `idx_users_role_created`: `BTREE (role, created_at DESC) WHERE deleted_at IS NULL`

---

### 2.2 `sessions`

| Column | Type | Null | Default | Key / Notes |
| :--- | :--- | :--- | :--- | :--- |
| `id` | `UUID` | `NO` | `uuidv7()` | `PK` |
| `user_id` | `UUID` | `NO` | — | `FK -> users.id` |
| `token_hash` | `CHAR(64)` | `NO` | — | `UK`, SHA-256 refresh/session token digest |
| `user_agent` | `VARCHAR(255)` | `YES` | `NULL` | Client metadata |
| `ip_address` | `INET` | `YES` | `NULL` | Client IP |
| `expires_at` | `TIMESTAMPTZ` | `NO` | — | Expiration timestamp |
| `revoked_at` | `TIMESTAMPTZ` | `YES` | `NULL` | Revocation timestamp |
| `created_at` | `TIMESTAMPTZ` | `NO` | `now()` | — |

**Constraints**
- `pk_sessions`: `PRIMARY KEY (id)`
- `fk_sessions_user`: `FOREIGN KEY (user_id) REFERENCES users(id) ON DELETE CASCADE`
- `uq_sessions_token_hash`: `UNIQUE (token_hash)`
- `ck_sessions_expiry`: `CHECK (expires_at > created_at)`

**Indexes**
- `idx_sessions_user_active`: `BTREE (user_id, expires_at) WHERE revoked_at IS NULL`

---

### 2.3 `password_reset_tokens`

| Column | Type | Null | Default | Key / Notes |
| :--- | :--- | :--- | :--- | :--- |
| `id` | `UUID` | `NO` | `uuidv7()` | `PK` |
| `user_id` | `UUID` | `NO` | — | `FK -> users.id` |
| `token_hash` | `CHAR(64)` | `NO` | — | `UK`, SHA-256 reset token digest |
| `expires_at` | `TIMESTAMPTZ` | `NO` | — | Expiration timestamp |
| `used_at` | `TIMESTAMPTZ` | `YES` | `NULL` | Single-use consumption timestamp |
| `created_at` | `TIMESTAMPTZ` | `NO` | `now()` | — |

**Constraints**
- `pk_password_reset_tokens`: `PRIMARY KEY (id)`
- `fk_pwd_reset_user`: `FOREIGN KEY (user_id) REFERENCES users(id) ON DELETE CASCADE`
- `uq_pwd_reset_token_hash`: `UNIQUE (token_hash)`
- `ck_pwd_reset_expiry`: `CHECK (expires_at > created_at)`

**Indexes**
- `idx_pwd_reset_user_unused`: `BTREE (user_id, expires_at) WHERE used_at IS NULL`

---

### 2.4 `properties`

| Column | Type | Null | Default | Key / Notes |
| :--- | :--- | :--- | :--- | :--- |
| `id` | `UUID` | `NO` | `uuidv7()` | `PK` |
| `listing_code` | `VARCHAR(24)` | `NO` | — | `UK` (e.g. `BSR-LST-1042`) |
| `slug` | `VARCHAR(160)` | `NO` | — | `UK`, URL slug |
| `seller_id` | `UUID` | `NO` | — | `FK -> users.id` (owner) |
| `moderated_by` | `UUID` | `YES` | `NULL` | `FK -> users.id` (admin) |
| `title` | `VARCHAR(160)` | `NO` | — | Listing title |
| `description` | `TEXT` | `NO` | — | Architectural overview |
| `category` | `property_category` | `NO` | — | `'home'`, `'land'`, `'apartment'` |
| `subtype_label` | `VARCHAR(80)` | `YES` | `NULL` | e.g. `'Detached Courtyard Home'`, `'Corner Plot'` |
| `listing_type` | `listing_type` | `NO` | — | `'sale'` or `'rent'` |
| `rent_interval` | `rent_interval` | `YES` | `NULL` | Required only when `listing_type = 'rent'` |
| `currency_code` | `CHAR(3)` | `NO` | `'NPR'` | ISO 4217 (`NPR`, `USD`, etc.) |
| `price` | `NUMERIC(15,2)` | `NO` | — | Sale price or periodic rent |
| `booking_fee_amount` | `NUMERIC(15,2)` | `NO` | — | Refundable Baseraa escrow hold fee |
| `bedrooms` | `SMALLINT` | `YES` | `NULL` | `NULL` for `'land'` |
| `bathrooms` | `SMALLINT` | `YES` | `NULL` | `NULL` for `'land'` |
| `parking_spaces` | `SMALLINT` | `YES` | `NULL` | Covered/allocated vehicle slots |
| `built_area_sqft` | `NUMERIC(12,2)` | `YES` | `NULL` | Built-up area (`NULL` for `'land'`) |
| `plot_area_value` | `NUMERIC(12,4)` | `YES` | `NULL` | Raw land/plot display value |
| `plot_area_unit` | `area_unit` | `YES` | `NULL` | Display unit (`sqft`, `acres`, `ropani`, `aana`, `dhur`) |
| `plot_area_sqft` | `NUMERIC(14,2)` | `YES` | `NULL` | Normalized plot area in sq ft for range filters |
| `address_line` | `VARCHAR(255)` | `NO` | — | Street/lane/plot address |
| `locality` | `VARCHAR(120)` | `NO` | — | Neighborhood / corridor |
| `city` | `VARCHAR(100)` | `NO` | — | City / municipality |
| `region` | `VARCHAR(100)` | `YES` | `NULL` | State / province / district |
| `postal_code` | `VARCHAR(20)` | `YES` | `NULL` | Postal / PIN / ZIP code |
| `latitude` | `NUMERIC(9,6)` | `NO` | — | Map pin latitude |
| `longitude` | `NUMERIC(9,6)` | `NO` | — | Map pin longitude |
| `is_title_verified` | `BOOLEAN` | `NO` | `false` | Verified Title status |
| `is_featured` | `BOOLEAN` | `NO` | `false` | Curated Listings showcase flag |
| `moderation_status` | `moderation_status` | `NO` | `'pending'` | Admin approval state |
| `availability_status` | `availability_status` | `NO` | `'available'` | Market availability state |
| `moderated_at` | `TIMESTAMPTZ` | `YES` | `NULL` | Timestamp of admin decision |
| `created_at` | `TIMESTAMPTZ` | `NO` | `now()` | — |
| `updated_at` | `TIMESTAMPTZ` | `NO` | `now()` | — |
| `deleted_at` | `TIMESTAMPTZ` | `YES` | `NULL` | Soft-delete timestamp |

**Constraints**
- `pk_properties`: `PRIMARY KEY (id)`
- `fk_properties_seller`: `FOREIGN KEY (seller_id) REFERENCES users(id) ON DELETE RESTRICT`
- `fk_properties_moderator`: `FOREIGN KEY (moderated_by) REFERENCES users(id) ON DELETE SET NULL`
- `uq_properties_listing_code`: `UNIQUE (listing_code)`
- `uq_properties_slug`: `UNIQUE (slug)`
- `ck_properties_prices`: `CHECK (price > 0 AND booking_fee_amount >= 0 AND booking_fee_amount <= price)`
- `ck_properties_currency`: `CHECK (currency_code ~ '^[A-Z]{3}$')`
- `ck_properties_rent_interval`: `CHECK ((listing_type = 'sale' AND rent_interval IS NULL) OR (listing_type = 'rent' AND rent_interval IS NOT NULL))`
- `ck_properties_category_specs`: `CHECK ((category = 'land' AND built_area_sqft IS NULL AND plot_area_sqft IS NOT NULL AND bedrooms IS NULL AND bathrooms IS NULL) OR (category IN ('home', 'apartment') AND built_area_sqft > 0))`
- `ck_properties_plot_area_consistency`: `CHECK ((plot_area_value IS NULL AND plot_area_unit IS NULL AND plot_area_sqft IS NULL) OR (plot_area_value > 0 AND plot_area_unit IS NOT NULL AND plot_area_sqft > 0))`
- `ck_properties_room_counts`: `CHECK ((bedrooms IS NULL OR bedrooms >= 0) AND (bathrooms IS NULL OR bathrooms >= 0) AND (parking_spaces IS NULL OR parking_spaces >= 0))`
- `ck_properties_coords`: `CHECK (latitude BETWEEN -90 AND 90 AND longitude BETWEEN -180 AND 180)`

**Indexes**
- `idx_properties_directory_filter`: `BTREE (listing_type, category, currency_code, price) WHERE moderation_status = 'approved' AND availability_status = 'available' AND deleted_at IS NULL`
- `idx_properties_newest`: `BTREE (created_at DESC) WHERE moderation_status = 'approved' AND availability_status = 'available' AND deleted_at IS NULL`
- `idx_properties_featured`: `BTREE (created_at DESC) WHERE is_featured = true AND moderation_status = 'approved' AND deleted_at IS NULL`
- `idx_properties_map_bounds`: `BTREE (latitude, longitude) WHERE moderation_status = 'approved' AND deleted_at IS NULL`
- `idx_properties_location_fts`: `GIN (to_tsvector('simple', coalesce(title, '') || ' ' || coalesce(locality, '') || ' ' || coalesce(city, '') || ' ' || coalesce(address_line, ''))) WHERE deleted_at IS NULL`
- `idx_properties_seller`: `BTREE (seller_id, created_at DESC) WHERE deleted_at IS NULL`
- `idx_properties_moderation`: `BTREE (moderation_status, created_at DESC) WHERE deleted_at IS NULL`

---

### 2.5 `property_media`

| Column | Type | Null | Default | Key / Notes |
| :--- | :--- | :--- | :--- | :--- |
| `id` | `UUID` | `NO` | `uuidv7()` | `PK` |
| `property_id` | `UUID` | `NO` | — | `FK -> properties.id` |
| `media_type` | `media_type` | `NO` | — | `'photo'` or `'video'` |
| `url` | `TEXT` | `NO` | — | Object storage / CDN URL |
| `thumbnail_url` | `TEXT` | `YES` | `NULL` | Preview frame for video walkthroughs |
| `alt_text` | `VARCHAR(255)` | `YES` | `NULL` | Accessible caption |
| `file_size_bytes` | `INTEGER` | `NO` | — | Uploaded asset byte size |
| `sort_order` | `SMALLINT` | `NO` | `0` | Display sequence inside gallery |
| `is_primary` | `BOOLEAN` | `NO` | `false` | Primary listing cover photo |
| `created_at` | `TIMESTAMPTZ` | `NO` | `now()` | — |

**Constraints**
- `pk_property_media`: `PRIMARY KEY (id)`
- `fk_property_media_property`: `FOREIGN KEY (property_id) REFERENCES properties(id) ON DELETE CASCADE`
- `ck_property_media_size`: `CHECK (file_size_bytes > 0 AND (media_type = 'video' OR file_size_bytes <= 10485760))`
- `ck_property_media_primary_photo`: `CHECK (NOT is_primary OR media_type = 'photo')`
- `ck_property_media_sort`: `CHECK (sort_order >= 0)`

**Indexes**
- `idx_property_media_gallery`: `BTREE (property_id, media_type, sort_order)`
- `uq_idx_property_media_primary`: `UNIQUE BTREE (property_id) WHERE is_primary = true`

---

### 2.6 `wishlists`

| Column | Type | Null | Default | Key / Notes |
| :--- | :--- | :--- | :--- | :--- |
| `buyer_id` | `UUID` | `NO` | — | `PK`, `FK -> users.id` |
| `property_id` | `UUID` | `NO` | — | `PK`, `FK -> properties.id` |
| `created_at` | `TIMESTAMPTZ` | `NO` | `now()` | — |

**Constraints**
- `pk_wishlists`: `PRIMARY KEY (buyer_id, property_id)`
- `fk_wishlists_buyer`: `FOREIGN KEY (buyer_id) REFERENCES users(id) ON DELETE CASCADE`
- `fk_wishlists_property`: `FOREIGN KEY (property_id) REFERENCES properties(id) ON DELETE CASCADE`

**Indexes**
- `idx_wishlists_buyer_recent`: `BTREE (buyer_id, created_at DESC)`
- `idx_wishlists_property`: `BTREE (property_id)`

---

### 2.7 `appointments`

| Column | Type | Null | Default | Key / Notes |
| :--- | :--- | :--- | :--- | :--- |
| `id` | `UUID` | `NO` | `uuidv7()` | `PK` |
| `property_id` | `UUID` | `NO` | — | `FK -> properties.id` |
| `buyer_id` | `UUID` | `NO` | — | `FK -> users.id` |
| `requester_name` | `VARCHAR(120)` | `NO` | — | Attendee full name |
| `requester_contact` | `VARCHAR(255)` | `NO` | — | Contact phone or email |
| `preferred_date` | `DATE` | `NO` | — | Requested site visit date |
| `slot_start` | `TIME` | `NO` | — | Window start (e.g. `10:00`) |
| `slot_end` | `TIME` | `NO` | — | Window end (e.g. `11:30`) |
| `note` | `TEXT` | `YES` | `NULL` | Optional buyer inquiry note |
| `status` | `appointment_status` | `NO` | `'pending'` | Seller/buyer state (`'rejected'` renders as Declined to buyer) |
| `decided_at` | `TIMESTAMPTZ` | `YES` | `NULL` | Seller decision timestamp |
| `created_at` | `TIMESTAMPTZ` | `NO` | `now()` | — |
| `updated_at` | `TIMESTAMPTZ` | `NO` | `now()` | — |

**Constraints**
- `pk_appointments`: `PRIMARY KEY (id)`
- `fk_appointments_property`: `FOREIGN KEY (property_id) REFERENCES properties(id) ON DELETE RESTRICT`
- `fk_appointments_buyer`: `FOREIGN KEY (buyer_id) REFERENCES users(id) ON DELETE RESTRICT`
- `ck_appointments_slot_order`: `CHECK (slot_end > slot_start)`

**Indexes**
- `uq_idx_appointments_active_slot`: `UNIQUE BTREE (property_id, buyer_id, preferred_date, slot_start) WHERE status IN ('pending', 'approved')`
- `idx_appointments_buyer`: `BTREE (buyer_id, preferred_date DESC, slot_start DESC)`
- `idx_appointments_property_status`: `BTREE (property_id, status, preferred_date ASC)`

---

### 2.8 `booking_reservations`

| Column | Type | Null | Default | Key / Notes |
| :--- | :--- | :--- | :--- | :--- |
| `id` | `UUID` | `NO` | `uuidv7()` | `PK` |
| `reference_code` | `VARCHAR(24)` | `NO` | — | `UK` (e.g. `BSR-TXN-90421`) |
| `property_id` | `UUID` | `NO` | — | `FK -> properties.id` |
| `buyer_id` | `UUID` | `NO` | — | `FK -> users.id` |
| `verified_by` | `UUID` | `YES` | `NULL` | `FK -> users.id` (admin verifying escrow fee) |
| `currency_code` | `CHAR(3)` | `NO` | — | Immutable snapshot currency |
| `total_price_amount` | `NUMERIC(15,2)` | `NO` | — | Immutable snapshot total property price |
| `fee_amount` | `NUMERIC(15,2)` | `NO` | — | Immutable escrow deposit amount |
| `remaining_amount` | `NUMERIC(15,2)` | `NO` | — | Immutable remaining balance (`total_price_amount - fee_amount`) |
| `deal_status` | `escrow_deal_status` | `NO` | `'active'` | Overall escrow settlement lifecycle state |
| `transfer_status` | `escrow_transfer_status` | `NO` | `'pending'` | Admin booking-fee verification state |
| `verified_at` | `TIMESTAMPTZ` | `YES` | `NULL` | Admin booking-fee verification timestamp |
| `seller_status` | `seller_decision_status` | `NO` | `'pending'` | Seller reservation approval state |
| `seller_decided_at` | `TIMESTAMPTZ` | `YES` | `NULL` | Seller decision timestamp |
| `ultimatum_deadline_at` | `TIMESTAMPTZ` | `YES` | `NULL` | Seller ultimatum deadline for remaining full payment |
| `full_payment_reference` | `VARCHAR(64)` | `YES` | `NULL` | Buyer remaining-balance transfer reference |
| `full_payment_status` | `escrow_transfer_status` | `YES` | `NULL` | Admin full-payment verification state |
| `full_payment_submitted_at` | `TIMESTAMPTZ` | `YES` | `NULL` | Buyer full-payment submission timestamp |
| `full_payment_verified_by` | `UUID` | `YES` | `NULL` | `FK -> users.id` (admin verifying full funds) |
| `full_payment_verified_at` | `TIMESTAMPTZ` | `YES` | `NULL` | Admin full-payment verification timestamp |
| `seller_transfer_confirmed_at` | `TIMESTAMPTZ` | `YES` | `NULL` | Seller property transfer confirmation timestamp |
| `seller_transfer_note` | `TEXT` | `YES` | `NULL` | Optional seller handover/deed note |
| `payout_reference` | `VARCHAR(64)` | `YES` | `NULL` | Admin payout reference released to seller |
| `payout_released_by` | `UUID` | `YES` | `NULL` | `FK -> users.id` (admin releasing payout) |
| `payout_released_at` | `TIMESTAMPTZ` | `YES` | `NULL` | Payout release timestamp |
| `expired_at` | `TIMESTAMPTZ` | `YES` | `NULL` | Ultimatum expiration timestamp |
| `created_at` | `TIMESTAMPTZ` | `NO` | `now()` | — |
| `updated_at` | `TIMESTAMPTZ` | `NO` | `now()` | — |

**Constraints**
- `pk_booking_reservations`: `PRIMARY KEY (id)`
- `fk_bookings_property`: `FOREIGN KEY (property_id) REFERENCES properties(id) ON DELETE RESTRICT`
- `fk_bookings_buyer`: `FOREIGN KEY (buyer_id) REFERENCES users(id) ON DELETE RESTRICT`
- `fk_bookings_verifier`: `FOREIGN KEY (verified_by) REFERENCES users(id) ON DELETE SET NULL`
- `fk_bookings_full_payment_verifier`: `FOREIGN KEY (full_payment_verified_by) REFERENCES users(id) ON DELETE SET NULL`
- `fk_bookings_payout_releaser`: `FOREIGN KEY (payout_released_by) REFERENCES users(id) ON DELETE SET NULL`
- `uq_bookings_reference_code`: `UNIQUE (reference_code)`
- `ck_bookings_amounts`: `CHECK (fee_amount > 0 AND total_price_amount >= fee_amount AND remaining_amount = (total_price_amount - fee_amount) AND currency_code ~ '^[A-Z]{3}$')`
- `ck_bookings_verified_audit`: `CHECK ((transfer_status != 'verified') OR (verified_by IS NOT NULL AND verified_at IS NOT NULL))`
- `ck_bookings_seller_ultimatum`: `CHECK ((seller_status != 'approved') OR (seller_decided_at IS NOT NULL AND ultimatum_deadline_at IS NOT NULL AND ultimatum_deadline_at > seller_decided_at))`
- `ck_bookings_full_payment_audit`: `CHECK ((full_payment_status IS NULL AND full_payment_submitted_at IS NULL) OR (full_payment_status IS NOT NULL AND full_payment_submitted_at IS NOT NULL AND full_payment_reference IS NOT NULL))`
- `ck_bookings_full_payment_verified_audit`: `CHECK ((full_payment_status IS DISTINCT FROM 'verified') OR (full_payment_verified_by IS NOT NULL AND full_payment_verified_at IS NOT NULL))`
- `ck_bookings_transfer_requires_full_payment`: `CHECK ((seller_transfer_confirmed_at IS NULL) OR (full_payment_status = 'verified'))`
- `ck_bookings_payout_requires_transfer`: `CHECK ((payout_released_at IS NULL AND payout_released_by IS NULL) OR (payout_released_at IS NOT NULL AND payout_released_by IS NOT NULL AND payout_reference IS NOT NULL AND seller_transfer_confirmed_at IS NOT NULL AND deal_status = 'completed'))`

**Indexes**
- `uq_idx_bookings_active_property_hold`: `UNIQUE BTREE (property_id) WHERE deal_status IN ('active', 'completed') AND transfer_status = 'verified' AND seller_status IN ('pending', 'approved')`
- `uq_idx_bookings_open_buyer_property`: `UNIQUE BTREE (buyer_id, property_id) WHERE deal_status = 'active' AND transfer_status IN ('pending', 'verified') AND seller_status != 'rejected'`
- `idx_bookings_buyer`: `BTREE (buyer_id, created_at DESC)`
- `idx_bookings_property_seller`: `BTREE (property_id, seller_status, created_at DESC)`
- `idx_bookings_admin_ledger`: `BTREE (transfer_status, created_at DESC)`
- `idx_bookings_ultimatum_expiry`: `BTREE (ultimatum_deadline_at) WHERE deal_status = 'active' AND seller_status = 'approved' AND (full_payment_status IS NULL OR full_payment_status = 'failed')`
- `idx_bookings_deal_status`: `BTREE (deal_status, created_at DESC)`

---

### 2.9 `saved_mortgage_analyses`

| Column | Type | Null | Default | Key / Notes |
| :--- | :--- | :--- | :--- | :--- |
| `id` | `UUID` | `NO` | `uuidv7()` | `PK` |
| `buyer_id` | `UUID` | `NO` | — | `FK -> users.id` |
| `property_id` | `UUID` | `YES` | `NULL` | `FK -> properties.id` (`NULL` = custom budget) |
| `label` | `VARCHAR(120)` | `YES` | `NULL` | Optional scenario label |
| `currency_code` | `CHAR(3)` | `NO` | `'NPR'` | ISO 4217 currency |
| `property_price` | `NUMERIC(15,2)` | `NO` | — | Principal property budget |
| `down_payment_mode` | `down_payment_mode` | `NO` | `'percent'` | `'percent'` or `'amount'` |
| `down_payment_value` | `NUMERIC(15,2)` | `NO` | — | Percentage or currency value |
| `annual_interest_rate` | `NUMERIC(5,2)` | `NO` | — | Annual rate `%` |
| `loan_tenure_years` | `SMALLINT` | `NO` | — | Amortization term in years |
| `created_at` | `TIMESTAMPTZ` | `NO` | `now()` | — |
| `updated_at` | `TIMESTAMPTZ` | `NO` | `now()` | — |

**Constraints**
- `pk_saved_mortgage_analyses`: `PRIMARY KEY (id)`
- `fk_mortgage_buyer`: `FOREIGN KEY (buyer_id) REFERENCES users(id) ON DELETE CASCADE`
- `fk_mortgage_property`: `FOREIGN KEY (property_id) REFERENCES properties(id) ON DELETE SET NULL`
- `ck_mortgage_price`: `CHECK (property_price > 0 AND currency_code ~ '^[A-Z]{3}$')`
- `ck_mortgage_down_payment`: `CHECK ((down_payment_mode = 'percent' AND down_payment_value > 0 AND down_payment_value < 100) OR (down_payment_mode = 'amount' AND down_payment_value >= 0 AND down_payment_value < property_price))`
- `ck_mortgage_rate_tenure`: `CHECK (annual_interest_rate >= 0 AND annual_interest_rate <= 100 AND loan_tenure_years BETWEEN 1 AND 50)`

**Indexes**
- `idx_mortgage_buyer_recent`: `BTREE (buyer_id, created_at DESC)`
- `idx_mortgage_property`: `BTREE (property_id) WHERE property_id IS NOT NULL`

---

### 2.10 `blog_posts`

| Column | Type | Null | Default | Key / Notes |
| :--- | :--- | :--- | :--- | :--- |
| `id` | `UUID` | `NO` | `uuidv7()` | `PK` |
| `author_id` | `UUID` | `NO` | — | `FK -> users.id` (admin/editor) |
| `slug` | `VARCHAR(160)` | `NO` | — | `UK`, URL slug |
| `title` | `VARCHAR(200)` | `NO` | — | Headline |
| `excerpt` | `TEXT` | `NO` | — | Editorial summary card text |
| `content` | `TEXT` | `NO` | — | Article body (Markdown/HTML) |
| `cover_image_url` | `TEXT` | `YES` | `NULL` | Lead architectural photo URL |
| `cover_image_alt` | `VARCHAR(255)` | `YES` | `NULL` | Photo alt text |
| `category` | `blog_category` | `NO` | — | Editorial pillar |
| `read_time_minutes` | `SMALLINT` | `NO` | — | Estimated reading minutes |
| `is_featured` | `BOOLEAN` | `NO` | `false` | Lead story banner flag |
| `status` | `blog_status` | `NO` | `'draft'` | Publication lifecycle |
| `published_at` | `TIMESTAMPTZ` | `YES` | `NULL` | Publication timestamp |
| `created_at` | `TIMESTAMPTZ` | `NO` | `now()` | — |
| `updated_at` | `TIMESTAMPTZ` | `NO` | `now()` | — |

**Constraints**
- `pk_blog_posts`: `PRIMARY KEY (id)`
- `fk_blog_posts_author`: `FOREIGN KEY (author_id) REFERENCES users(id) ON DELETE RESTRICT`
- `uq_blog_posts_slug`: `UNIQUE (slug)`
- `ck_blog_posts_read_time`: `CHECK (read_time_minutes > 0)`
- `ck_blog_posts_publish_state`: `CHECK ((status = 'draft' AND published_at IS NULL) OR (status = 'published' AND published_at IS NOT NULL))`

**Indexes**
- `uq_idx_blog_posts_featured`: `UNIQUE BTREE (is_featured) WHERE is_featured = true AND status = 'published'`
- `idx_blog_posts_feed`: `BTREE (category, published_at DESC) WHERE status = 'published'`
- `idx_blog_posts_recent_published`: `BTREE (published_at DESC) WHERE status = 'published'`
- `idx_blog_posts_author`: `BTREE (author_id, created_at DESC)`

---

## 3. Relationships

| Parent Table | Child Table | Cardinality | Foreign Key | On Delete |
| :--- | :--- | :--- | :--- | :--- |
| `users` | `sessions` | `1 : N` | `sessions.user_id -> users.id` | `CASCADE` |
| `users` | `password_reset_tokens` | `1 : N` | `password_reset_tokens.user_id -> users.id` | `CASCADE` |
| `users` | `properties` | `1 : N` | `properties.seller_id -> users.id` | `RESTRICT` |
| `users` | `properties` | `1 : N` | `properties.moderated_by -> users.id` | `SET NULL` |
| `properties` | `property_media` | `1 : N` | `property_media.property_id -> properties.id` | `CASCADE` |
| `users` | `wishlists` | `1 : N` | `wishlists.buyer_id -> users.id` | `CASCADE` |
| `properties` | `wishlists` | `1 : N` | `wishlists.property_id -> properties.id` | `CASCADE` |
| `users` | `appointments` | `1 : N` | `appointments.buyer_id -> users.id` | `RESTRICT` |
| `properties` | `appointments` | `1 : N` | `appointments.property_id -> properties.id` | `RESTRICT` |
| `users` | `booking_reservations` | `1 : N` | `booking_reservations.buyer_id -> users.id` | `RESTRICT` |
| `users` | `booking_reservations` | `1 : N` | `booking_reservations.verified_by -> users.id` | `SET NULL` |
| `users` | `booking_reservations` | `1 : N` | `booking_reservations.full_payment_verified_by -> users.id` | `SET NULL` |
| `users` | `booking_reservations` | `1 : N` | `booking_reservations.payout_released_by -> users.id` | `SET NULL` |
| `properties` | `booking_reservations` | `1 : N` | `booking_reservations.property_id -> properties.id` | `RESTRICT` |
| `users` | `saved_mortgage_analyses` | `1 : N` | `saved_mortgage_analyses.buyer_id -> users.id` | `CASCADE` |
| `properties` | `saved_mortgage_analyses` | `1 : N` | `saved_mortgage_analyses.property_id -> properties.id` | `SET NULL` |
| `users` | `blog_posts` | `1 : N` | `blog_posts.author_id -> users.id` | `RESTRICT` |

---

## 4. Entity-Relationship Diagram

```mermaid
erDiagram
    users ||--o{ sessions : "owns"
    users ||--o{ password_reset_tokens : "requests"
    users ||--o{ properties : "lists (seller_id)"
    users ||--o{ properties : "moderates (moderated_by)"
    users ||--o{ wishlists : "saves (buyer_id)"
    users ||--o{ appointments : "books (buyer_id)"
    users ||--o{ booking_reservations : "submits (buyer_id)"
    users ||--o{ booking_reservations : "verifies (verified_by)"
    users ||--o{ booking_reservations : "verifies_full (full_payment_verified_by)"
    users ||--o{ booking_reservations : "releases_payout (payout_released_by)"
    users ||--o{ saved_mortgage_analyses : "saves (buyer_id)"
    users ||--o{ blog_posts : "authors (author_id)"
    properties ||--o{ property_media : "has"
    properties ||--o{ wishlists : "saved_in"
    properties ||--o{ appointments : "scheduled_for"
    properties ||--o{ booking_reservations : "reserved_by"
    properties ||--o{ saved_mortgage_analyses : "analyzed_in"

    users {
        uuid id PK
        varchar account_code UK
        user_role role
        varchar email
        timestamptz deleted_at
    }

    sessions {
        uuid id PK
        uuid user_id FK
        char token_hash UK
        timestamptz expires_at
    }

    password_reset_tokens {
        uuid id PK
        uuid user_id FK
        char token_hash UK
        timestamptz expires_at
    }

    properties {
        uuid id PK
        varchar listing_code UK
        varchar slug UK
        uuid seller_id FK
        uuid moderated_by FK
        property_category category
        listing_type listing_type
        char currency_code
        numeric price
        numeric booking_fee_amount
        moderation_status moderation_status
        availability_status availability_status
        timestamptz deleted_at
    }

    property_media {
        uuid id PK
        uuid property_id FK
        media_type media_type
        smallint sort_order
        boolean is_primary
    }

    wishlists {
        uuid buyer_id PK,FK
        uuid property_id PK,FK
    }

    appointments {
        uuid id PK
        uuid property_id FK
        uuid buyer_id FK
        date preferred_date
        time slot_start
        appointment_status status
    }

    booking_reservations {
        uuid id PK
        varchar reference_code UK
        uuid property_id FK
        uuid buyer_id FK
        uuid verified_by FK
        uuid full_payment_verified_by FK
        uuid payout_released_by FK
        numeric total_price_amount
        numeric fee_amount
        numeric remaining_amount
        escrow_deal_status deal_status
        escrow_transfer_status transfer_status
        seller_decision_status seller_status
        timestamptz ultimatum_deadline_at
        escrow_transfer_status full_payment_status
        timestamptz seller_transfer_confirmed_at
        timestamptz payout_released_at
    }

    saved_mortgage_analyses {
        uuid id PK
        uuid buyer_id FK
        uuid property_id FK
        char currency_code
        numeric property_price
        down_payment_mode down_payment_mode
    }

    blog_posts {
        uuid id PK
        uuid author_id FK
        varchar slug UK
        blog_category category
        boolean is_featured
        blog_status status
    }
```
