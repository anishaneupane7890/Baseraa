# Baseraa — Property Finding Platform

**Baseraa** is a property-finding website for **buying, selling, and renting** properties such as homes, land, and apartments.

---

## Working

1. **Property Discovery**
    - Users land on the home screen and search for properties using a search bar filtered by **location** and **price range**.
    - Selecting a listing opens the property details view showing description, price, location (with an embedded map), photos, videos, and owner details.

2. **User Roles & Workflows**
    - **Admin:** Oversees the entire platform with full control to add, edit, update, delete, approve, and reject listings and platform items.
    - **Seller:** Lists and manages their own properties (add, edit, update, delete, approve/reject requests related to their listings).
    - **Buyer:** Browses properties to buy or rent (and participate in listings), evaluates affordability using the mortgage calculator, saves favorites to a wishlist, books appointments, contacts owners, and pays a booking fee to reserve/save a property.

    There is no difference in seller and buyer though, because they have role of just user and if they listed for sale then they are seller, no seperate logins for them at all,

3. **Inquiry & Booking Flow**
    - Buyers can reach property owners directly via a **WhatsApp direct link** or schedule a visit by submitting an **appointment booking form**.
    - To reserve/save a property through booking, a specified **booking fee** is transferred to the Baseraa account. then only the contact info is given.

4. **the confirmation flow**, the seller must confirm that they have transferred the property to buyer then only the seller gets, full amount, the buyer gives money to us not directly to the seller. After the buyer gives the full amount to the baseraa account, then only the seller gets the full amount.

- the seller gives us a ultimatem of time to transfer,
- buyer should pay within that ultimatm,

---

## Features

- **Home Search Bar:** Filter properties by **location** and **price range**.
- **Property Categories:** Support for homes, land, apartments, and other property types for **buy**, **sell**, and **rent**.
- **Detailed Property Listings:**
    - Property overview & pricing
    - Photos and videos gallery
    - Owner contact details
    - Embedded **location map** on every property details page
- **Role-Based Dashboards:** Dedicated access and capabilities for **Admin**, **Seller**, and **Buyer** accounts.
- **Mortgage Calculator:** Helps buyers analyze property rates and payment estimates before purchasing.
- **Wishlist / Favorites:** Allows buyers to save favorite properties for later review.
- **Booking Fee Payment:** Mechanism to transfer a booking fee into the Baseraa account when securing/saving a property.
- **Owner Communication & Scheduling:**
    - Direct **WhatsApp** link to message property owners
    - **Appointment booking form** to schedule property visits
- **Blog & Market News:** Dedicated blog page covering recent property market trends and news about property deals.

---

## Rules

1. **Role-Based Access Control**
    - **Admin** has unrestricted system-wide permissions (add, edit, delete, update, approve, reject, etc.).
    - **Seller** permissions (add, edit, delete, update, approve, reject, etc.) are strictly scoped to seller-owned resources and actions.
    - **Buyer** permissions (buy, sell, rent, wishlist, mortgage analysis, booking, etc.) are strictly scoped to buyer-related features and actions.

2. **Listing Requirements**
    - Every property listing must include core details: property type, price, location (with a map), media (photos/videos), and owner details.

3. **Booking & Financial Rules**
    - Securing/saving a property through the booking flow requires transferring the designated **booking fee** to the **Baseraa account**.

4. **Communication & Appointments**
    - Owner contact is handled through the provided **WhatsApp direct link** or by submitting the **appointment booking form**.

5. **Admin Dashboard**
    - the admin should get its own dashboard
