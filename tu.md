# Baseraa — The Super-Simple Complete Guide (`tu.md`)

Welcome to **Baseraa**! 🏡
This guide explains **every single button, page, and step** on the Baseraa website in plain, friendly words — so simple that even a nursery kid (or someone using a website for the very first time) can follow along without getting stuck!

---

## 1. What is Baseraa? (The 30-Second Story)

Imagine a giant, super-safe **toy shop for houses, land, and apartments**:
- Some people want to **find** a house, land, or apartment to **Buy** or **Rent** (we call them **Buyers**).
- Some people have a house, land, or apartment they want to **put up for sale or rent** (we call them **Sellers**).
- **Important secret:** On Baseraa, **you do NOT need two separate accounts!** One regular account lets you be **both a Buyer AND a Seller** at the same time.
- And there is a **Super Helper** called the **Admin** who checks listings, holds money safely in a **Piggy Bank (Escrow)** so nobody gets cheated, approves/rejects items, and keeps the whole website tidy.

### The 3 Types of People on Baseraa

| Who are you? | Do you need to Sign In? | What can you do? |
| :--- | :--- | :--- |
| **1. Visitor (Guest)** | No | Search houses/land/apartments, view photos & maps, use the Mortgage Calculator, read the Market Blog. |
| **2. Regular User (`BSR-ACC-*`)** | Yes (1 account!) | Everything a Visitor can do **PLUS** save Favorites, book site visits, pay booking fees safely, AND add/manage your own property listings! |
| **3. Admin (`BSR-ADM-*`)** | Yes (Admin account) | **Unrestricted system-wide control**: add, edit, update, delete, approve, reject, verify, cancel, and manage all properties, escrow deals, appointments, users, and blog posts. |

---

### Demo Accounts (Ready to Try Right Away!)

If you are running Baseraa locally with the seeded demo data, you can sign in immediately with these accounts:

| Role | Name | Email | Password |
| :--- | :--- | :--- | :--- |
| **Admin** | Aarav Shrestha | `admin@baseraa.com` | `Password123!` |
| **Seller / User** | Sita Maharjan | `seller@baseraa.com` | `Password123!` |
| **Buyer / User** | Rohan Adhikari | `buyer@baseraa.com` | `Password123!` |

---

### Quick Map of Every Page on Baseraa

| Page URL | What is on this page? |
| :--- | :--- |
| `/` | **Home Page** — Search bar, featured listings, quick links. |
| `/properties` | **Browse Listings** — All approved homes, land, and apartments with filters. |
| `/properties/[slug]` | **Property Details** — Big photo/video gallery, map, visit form, booking fee button. |
| `/mortgage` | **Mortgage Calculator** — See how much you would pay each month for a home loan. |
| `/blog` | **Market Blog** — News, buyer guides, and property market stories. |
| `/auth` | **Sign In / Create Account / Reset Password** — Your front door to log in. |
| `/dashboard` | **My Workspace (Overview)** — Your summary, profile settings, and password change. |
| `/dashboard/buyer` | **Buyer Workspace** — Your Wishlist, Escrow Bookings, Visit Appointments, Saved Mortgages. |
| `/dashboard/seller` | **Seller Workspace** — Your Property Listings, Incoming Visits, Incoming Escrow Deals. |
| `/admin` | **Admin Console** — Full control center for Admins (Properties, Escrow, Appointments, Users, Blog). |

> **Tip (Light & Dark Mode):** Look at the top-right corner of the screen! Click the **Moon 🌙** button to turn on Dark Mode, or click the **Sun ☀️** button to switch back to Light Mode.

---

## 2. Part 1 — Visitor Guide (No Account Needed)

Even before signing in, you can explore the whole neighborhood!

### 2.1 Searching from the Home Page (`/`)
1. Open the **Home Page** (`/`).
2. In the big **Search Bar**:
   - Pick whether you want to **Buy** or **Rent**.
   - Type a place name (like `Lalitpur`, `Kathmandu`, `Sanepa`, or `Bhaktapur`).
   - Pick a **Price Range** (for example, `50L – 1.5Cr` or `Any Price`).
3. Click **Search**. You will jump straight to `/properties` with matching listings!

### 2.2 Filtering Properties (`/properties`)
1. Click **Buy** or **Rent** in the top menu bar.
2. Use the filter boxes to narrow down what you want:
   - **Category:** Home, Land, or Apartment.
   - **Price:** Minimum and maximum price.
   - **Rooms & Size:** Bedrooms, bathrooms, and area size.
   - **Sort By:** Newest, Price Low-to-High, or Price High-to-Low.
3. Click any property card to open its full page.

### 2.3 Looking Inside a Property (`/properties/[slug]`)
When you click a property card, you will see:
- **Photos & Videos Gallery:** Click thumbnails to switch photos or play walkthrough videos.
- **Price & Booking Fee:** Shows the full property price and the small refundable **Booking Fee** needed to reserve it.
- **Details:** Bedrooms, bathrooms, parking, built area (sq ft), or plot area (Aana / Ropani / Dhur / Acres / Sq Ft).
- **Location Map:** An embedded map showing the exact pin where the property is located.
- **Owner Contact (Safety Lock 🔒):**
  - You can see the owner's name and whether they are **Verified**.
  - **Why are their Email and WhatsApp hidden?** To protect everyone from spam and scams! Their Email and **WhatsApp Direct Link** unlock automatically once you pay the **Booking Fee** and the **Admin verifies it**.
  - **Good news:** You can STILL book a **Site Visit Appointment** right away after signing in — no booking fee needed just to visit!

### 2.4 Using the Mortgage Calculator (`/mortgage`)
Want to know *"How much money will I pay every month if I take a bank loan?"*
1. Go to `/mortgage`.
2. Enter:
   - **Property Price** (e.g., `25000000`)
   - **Down Payment** (choose `%` like `20%` or an exact `Amount`)
   - **Interest Rate (%)** (e.g., `10.5`)
   - **Loan Tenure (Years)** (e.g., `20`)
3. Instantly see your **Monthly Payment (EMI)**, **Total Interest**, **Total Payable**, and a year-by-year breakdown!
4. If you are signed in, you can click **Save Analysis** to keep it in your Buyer Workspace.

### 2.5 Reading the Market Blog (`/blog`)
1. Click **Market Blog** in the top menu.
2. Filter by topic (**Market Trends**, **Property Deals**, **Buyer Guides**, **Financing**) or use the search box.
3. Click any article card to read the full story on `/blog/[slug]`.

---

## 3. Part 2 — Creating an Account, Signing In & Profile Settings

### 3.1 Creating a New Account (`/auth?mode=register`)
1. Click **Sign In** in the top-right corner.
2. Click the **Create Account** tab.
3. Fill in:
   - **Full Name** (e.g., `Maya Tamang`)
   - **Email** (e.g., `maya@example.com`)
   - **Password** (must be at least **8 characters** long — click the Eye 👁️ icon if you want to peek at what you typed)
   - **WhatsApp Number** *(optional)* — use international format starting with `+`, like `+9779800000000`.
4. Click **Create Account**.
5. Hooray! 🎉 You now have your own unique account code like `BSR-ACC-1042` and you are automatically taken to `/dashboard`.

### 3.2 Signing In (`/auth`)
1. Click **Sign In** at the top-right.
2. Type your **Email** and **Password**.
3. Click **Sign In**.
   - Regular users go to `/dashboard`.
   - Admins go straight to `/admin`.

### 3.3 Forgot Password & Reset Password
1. On `/auth`, click **Forgot password?**.
2. Type your email and submit — Baseraa sends a secret reset code.
3. Paste the **Reset Token** and type your **New Password** (at least 8 characters).
4. Submit, then sign in with your new password!

### 3.4 Updating Your Profile or Signing Out (`/dashboard`)
- Inside `/dashboard`, you can see your **Overview** (both Buyer and Seller stats in one place!).
- You can update your **Full Name** or **WhatsApp Number**, or **Change Password**.
- To leave safely, click the **Sign Out** icon in the sidebar or top header.

---

## 4. Part 3 — Buyer Point of View (Finding, Visiting & Buying/Renting)

Everything you do as a Buyer lives in **Buyer Workspace** (`/dashboard/buyer`) and on individual property pages.

### 4.1 Saving Favorites (Wishlist ❤️)
1. See a house you love? Click the **Heart ❤️** icon on any property card or property details page.
2. The heart turns filled, and the number next to the Heart icon in the top bar goes up!
3. Click the **Heart ❤️** in the top bar (or go to `/dashboard/buyer#wishlist`) to see all your saved properties in one place.
4. Click the heart again anytime to remove it.

### 4.2 Booking a Site Visit (Appointment 📅)
You can ask to visit a property **before** paying any booking fee!
1. Open the property's page (`/properties/[slug]`).
2. Find the **Schedule a Visit / Appointment** form.
3. Fill in:
   - Your **Name** and **Contact** (phone or email)
   - **Preferred Date** (must be today or a future date)
   - **Time Slot** (Start Time and End Time — e.g., `10:00` to `11:00`)
   - Optional **Note** (e.g., *"Can I bring my parents?"*)
4. Click **Schedule Visit**.
5. Go to **Buyer Workspace** (`/dashboard/buyer`) to watch its status:
   - `Pending` — Waiting for the Seller to answer.
   - `Approved` — Yay! Your visit is confirmed.
   - `Rejected` (shown as Declined) — The Seller couldn't make that time.
   - `Cancelled` — You (or an Admin) cancelled it.
6. Need to cancel? Click **Cancel** next to any pending or approved appointment in `/dashboard/buyer`.

### 4.3 The 7-Step Safe Escrow Booking Flow (The "Trusted Piggy Bank" 🐷)

Buying a house involves big money, so Baseraa uses a **Trusted Piggy Bank (Escrow)** so **neither the Buyer nor the Seller can ever get tricked**:
- The Buyer **never** sends big money directly to a stranger.
- Instead, money goes into **Baseraa's safe piggy bank**.
- The Seller only gets the full money **after** the Buyer pays in full **AND** the Seller confirms they handed over the property!

Here is the exact 7-step journey:

```text
Step 1: Buyer pays Booking Fee to Baseraa & clicks Reserve
   ↓
Step 2: Admin verifies Booking Fee  -->  🔓 Owner's Email & WhatsApp UNLOCK!
   ↓
Step 3: Seller Approves & sets a Deadline (Ultimatum)  -->  Property becomes RESERVED
   ↓
Step 4: Buyer pays Remaining Balance to Baseraa BEFORE the Deadline
   ↓
Step 5: Admin verifies Full Payment is safely inside Baseraa
   ↓
Step 6: Seller hands over property/deed & clicks "Confirm Transfer"
   ↓
Step 7: Admin releases full payout to Seller  -->  🎉 Deal COMPLETED (Sold / Rented)!
```

**What YOU do as the Buyer:**
1. **Step 1 (Reserve):** On the property page, click to submit a **Booking Reservation** after transferring the small **Booking Fee** to the Baseraa account.
2. **Step 2 (Wait for Admin):** Once the Admin verifies your booking fee, go back to the property page — the owner's **Email** and **WhatsApp Direct Link** are now unlocked so you can chat directly!
3. **Step 3 (Wait for Seller):** The Seller reviews your booking and either:
   - **Approves** it and sets a countdown deadline (**Ultimatum**), locking the property as `Reserved` just for you, OR
   - **Rejects** it (if rejected, the Admin can refund your verified booking fee).
4. **Step 4 (Pay Remaining Balance):** Go to **Buyer Workspace** (`/dashboard/buyer`), find your active booking, transfer the remaining amount (`Total Price - Booking Fee`) to Baseraa **before the deadline**, click **Submit Full Payment**, and enter your transfer reference code.
   - *What if you miss the deadline?* The deal becomes `Expired`, the property becomes `Available` again for others, and the Admin can mark your verified booking fee as `Refunded`.
5. **Steps 5–7:** Sit back while the Admin verifies your full payment, the Seller hands over the property and confirms transfer, and the Admin releases the payout to finish the deal!

> **Want to cancel early?** Before the Seller approves your booking (while `sellerStatus` is still `Pending`), you can click **Cancel Booking** in `/dashboard/buyer`.

---

## 5. Part 4 — Seller Point of View (Listing & Selling/Renting Your Property)

Remember: you use the **exact same account**! Just click **Sell** in the top menu or **Seller Workspace** (`/dashboard/seller`) in the sidebar.

### 5.1 Adding a New Property Listing
1. Go to **Seller Workspace** (`/dashboard/seller`).
2. Click **+ New Listing**. A form modal pops open.
3. Fill in every required box (marked with a red `*`):
   - **Title:** A clear name (e.g., *"Sunlit Courtyard Home in Lalitpur"*).
   - **Category:** Choose **Home**, **Land**, or **Apartment**.
   - **Subtype Label** *(optional)*: e.g., *"Courtyard Villa"* or *"Corner Plot"*.
   - **Listing Type:** **For Sale** or **For Rent** (if For Rent, also pick **Monthly** or **Yearly**).
   - **Currency, Price & Baseraa Booking Fee:** Enter the price and how much booking fee a buyer must pay to reserve it.
   - **Description:** Tell buyers what makes your place special.
   - **Rooms & Size:**
     - For **Home / Apartment**: Bedrooms, Bathrooms, and **Built Area (sqft)** are required.
     - For **Land**: **Plot Area Value** and **Plot Unit** (`Sq. Ft.`, `Aana`, `Ropani`, `Dhur`, or `Acres`) are required.
   - **Location & Map Pin:** Address Line, Locality, City, optional Region/Postal Code, and **Latitude & Longitude** so the map pin lands in the right spot.
   - **Photos & Videos (Required `*`):**
     - Click **Upload Files** to pick photos/videos from your computer (photos must be under 10 MB), **OR**
     - Paste an image/video URL (like `/images/featured-home.jpg` or `https://...`) and click **Add URL**.
     - *Note:* You **must** add at least **1 photo or video**! If you forget and click **Submit Listing**, a red validation pop-up will appear right on the image box to remind you.
4. Click **Submit Listing**.
5. Your listing starts as **`Pending`** until an Admin checks and approves it. Once approved, it appears publicly on the website!

### 5.2 Editing or Deleting Your Listing
1. In **Seller Workspace** (`/dashboard/seller`), find your listing in the table.
2. Click **Edit** to change details, upload more photos/videos, reorder photos (`↑` / `↓`), pick a **Primary** cover photo, or delete extra photos (you must always keep at least 1 photo/video).
   - *Important rule:* If you edit a listing that was already `Approved`, it automatically goes back to `Pending` so the Admin can re-verify your changes.
3. Click the **Trash 🗑️** button to delete a listing (you cannot delete a listing while it is `Reserved` in an active escrow deal).

### 5.3 Managing Incoming Visit Appointments
1. In `/dashboard/seller`, scroll to **Incoming Appointments**.
2. Filter by status (`All`, `Pending`, `Approved`, `Rejected`, `Cancelled`).
3. For any `Pending` visit request, click **Approve** (blocks overlapping slots on that day) or **Reject**.

### 5.4 Managing Incoming Escrow Bookings
1. In `/dashboard/seller`, scroll to **Incoming Escrow Reservations**.
2. Once the Admin verifies a buyer's booking fee (`Fee Verified`):
   - Click **Approve** → pick a future **Ultimatum Deadline** (the date & time by which the buyer must pay the rest) → submit! The property immediately becomes `Reserved`.
   - Or click **Reject** if you do not want to proceed with that buyer.
3. Once the Buyer pays the remaining balance and the Admin verifies the full funds:
   - Hand over the property/deed to the buyer.
   - Click **Confirm Transfer**, add an optional handover/deed note, and submit.
   - The Admin will then release your full payout and mark the deal **Completed**!

---

## 6. Part 5 — Admin Point of View (Unrestricted System-Wide Control on `/admin`)

The **Admin Console** (`/admin`) gives administrators **full, unrestricted system-wide permissions** — add, edit, update, delete, approve, reject, verify, cancel, and revoke sessions across the entire platform.

### 6.1 The 5 KPI Summary Cards (Top of `/admin`)
At a glance, the Admin sees:
1. **Pending Moderation** (listings waiting for approval + total active listings)
2. **Pending Fee Checks** (booking fees & full payments waiting for verification)
3. **Awaiting Payout Release** (deals ready to pay out to sellers + completed deals)
4. **Pending Appointments** (site visits waiting for approval + approved visits)
5. **Active Users** (total active users, verified count, and live blog posts)

Click **Refresh** anytime to reload all 5 tabs at once.

---

### 6.2 Tab 1 — Properties (`Properties`)
Full control over every property on the platform:
- **Search & Filter:** Search by title, listing code, city, locality, or seller name; filter by **Moderation Status** (`All`, `Pending`, `Approved`, `Rejected`) and **Availability Status** (`Available`, `Reserved`, `Sold`, `Rented`).
- **Add (`+ New Listing`):** Create a new listing directly — Admin-created listings are **auto-approved immediately**, and you can optionally assign the listing to **any user account** via the **Assign Owner** dropdown!
- **Approve / Reject:** Approve pending/rejected listings to publish them, or Reject listings to hide them.
- **Edit:** Edit any property's details or media gallery — **Admin edits preserve moderation status** (they do not reset to pending).
- **Verify Title / Unverify:** Toggle the `Title OK` badge on any listing.
- **Feature / Unfeature:** Highlight approved listings on the Home page showcase.
- **Delete (🗑️):** Soft-delete any listing (with confirmation).
- **Inspect:** Click any property title to open its live page (Admins can view even unapproved/pending listings and always see full owner contact info).

---

### 6.3 Tab 2 — Escrow Ledger (`Escrow Ledger`)
Full control over every escrow deal on the platform:
- **Filter:** Filter by **Deal Status**, **Fee Status**, and **Seller Decision**.
- **Sweep Expired Ultimatums:** Click **Sweep Expired Ultimatums** to automatically expire all overdue bookings and release their properties back to `Available`.
- **Every Stage Action (including Admin Overrides):**
  - **Verify Fee / Fail Fee:** Verify the buyer's booking fee (unlocks owner contact) or mark it failed.
  - **Approve & Set Ultimatum / Reject Reservation:** Override the seller's decision by approving with a deadline or rejecting the reservation.
  - **Submit Full Payment:** Record a buyer's full-payment transfer reference on their behalf.
  - **Verify Full Payment / Fail Full Payment:** Confirm the remaining balance arrived in Baseraa's account.
  - **Confirm Transfer:** Confirm property handover on behalf of the seller (with optional note).
  - **Release Payout:** Enter the payout reference code to release funds to the seller, complete the deal, and mark the property `Sold` or `Rented`.
  - **Cancel Booking:** Cancel an active booking before seller approval.
  - **Mark Refunded:** Mark verified funds as refunded on rejected, expired, or cancelled deals.

---

### 6.4 Tab 3 — Appointments (`Appointments`)
Full control over every site-visit appointment across all users and properties:
- **Filter:** `All`, `Pending`, `Approved`, `Rejected`, `Cancelled`.
- **Approve / Reject:** Decide any `Pending` appointment.
- **Cancel:** Cancel any `Pending` or `Approved` appointment.
- **Delete (🗑️):** Permanently delete an appointment record (with confirmation).

---

### 6.5 Tab 4 — Users (`Users`)
Full control over all platform accounts:
- **Search & Filter:** Search by name, email, or account code; filter by **Role** (`User`, `Admin`) and **Verification** (`Verified`, `Standard`).
- **Add Account (`+ Add Account`):** Create a new **User** (`BSR-ACC-*`) or **Admin** (`BSR-ADM-*`) account with name, email, password, optional WhatsApp, and verification toggle.
- **Edit:** Update any user's **Full Name** and **WhatsApp Number**.
- **Verify User / Remove Badge:** Toggle the verified owner/user badge.
- **Revoke Sessions:** Force-sign-out a user from all their active devices immediately.
- **Delete (🗑️):** Soft-delete any user account (your own currently signed-in admin account is protected from accidental self-deletion).

---

### 6.6 Tab 5 — Market Blog (`Market Blog`)
Full editorial control over `/blog`:
- **Search & Filter:** Search articles by keyword or filter by `Published` / `Draft`.
- **Add (`+ New Article`):** Write a new article with Title, Category, Cover Image (paste URL or click **Upload**), Excerpt, Content, and **Publish immediately** option.
- **Edit:** Update any article's content or cover image.
- **Publish / Unpublish:** Move articles between `Published` (live) and `Draft` (hidden).
- **Feature / Unfeature:** Pin a published article as the lead featured story on `/blog`.
- **Delete (🗑️):** Permanently delete an article.

---

## 7. Quick Cheat Sheet & Common Questions (FAQ)

- **Q: Why can't I see the property owner's WhatsApp or email?**
  - **A:** For safety, owner contact details stay locked until you submit a **Booking Fee** reservation and the **Admin verifies it**. (Owners and Admins always see contact info.)
- **Q: Can I visit a property before paying the booking fee?**
  - **A:** Yes! Just sign in, open the property page, and fill out the **Schedule a Visit** form.
- **Q: I just added a property as a Seller — why isn't it on the Home page yet?**
  - **A:** Every seller-submitted listing starts as **`Pending`** so an Admin can review and **Approve** it first. Once approved, it appears immediately!
- **Q: Why can't I submit the Add Property form without a photo?**
  - **A:** Every listing on Baseraa must have **at least 1 photo or video** so buyers can see what they are buying. Upload a file or paste a URL and click **Add URL**.
- **Q: What happens if a buyer misses the Seller's ultimatum deadline?**
  - **A:** The reservation expires (`Expired`), the property goes back to `Available` so other buyers can book it, and the Admin can refund the verified booking fee.
- **Q: Do I need two accounts to both buy and sell?**
  - **A:** Nope! One single Baseraa account (`BSR-ACC-*`) gives you both **Buyer Workspace** and **Seller Workspace**.
