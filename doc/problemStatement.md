# Problem Statement: Customizable QR Restaurant Menu & Admin App

## 1. Overview
A lightweight, two-view Single Page Application (SPA) built with **React** for a café/restaurant:
1. **Guest Menu Page (`/`)**: Accessed by restaurant guests via a **QR code**. Displays the full menu cleanly, with real-time/current item availability.
2. **Admin Page (`/bossMode`)**: Used by the restaurant owner to quickly toggle whether each menu item is **Available** or **Not Available** without needing to edit code or reprint menus.

---

## 2. Problem to Solve
- Printed or static image menus cannot reflect real-time stock changes (e.g., when a sandwich, cake, or specialty drink sells out).
- The restaurant has a **focused, limited menu**, so a full-featured, complex restaurant management system or heavy database setup is unnecessary.
- However, the solution must be **update-friendly and future-proof** so that:
  - The **owner** can toggle item availability effortlessly (and eventually add/manage items if needed).
  - The **developer** can easily add, edit, or reorganize categories, items, prices, and dietary tags from a single structured data source.

---

## 3. Target Users
- **Guest (Customer):** Scans a QR code at the table/counter to view the menu on their phone. Needs a fast, mobile-friendly, easy-to-read menu that clearly marks unavailable items (e.g., *"Not available anymore"* / *"Unavailable"*).
- **Restaurant Owner (Admin):** Opens the Admin view to mark items as available or unavailable in one tap/toggle.
- **Developer:** Maintains the codebase and updates the hardcoded menu configuration as the menu evolves.

---

## 4. Core Requirements

### 4.1 Guest Menu View
- Mobile-first, clean layout matching the café's menu aesthetic.
- Grouped by categories (`Hot Beverages`, `Cold Beverages`, `Hojicha & Matcha`, `Cakes`, `Sandwiches`, `Burger`).
- Displays item name, price (`/-` format), and dietary/allergen indicators (e.g., egg/non-veg icons where applicable).
- **Unavailable items:** Remain visible (or clearly badged/styled as muted) with a clear notice such as **"Not available anymore"** so guests know it's on the menu but currently out of stock.

### 4.2 Admin Control View
- Lists all menu items grouped by category.
- Simple toggle/switch per item to mark it **Available** or **Not Available**.
- Optional search/filter or category jump for quick updates during busy hours.
- Lightweight access protection (e.g., simple PIN/passcode gate) so guests scanning the QR code don't accidentally open or modify the admin page.

### 4.3 Update-Friendly & Future-Proof Data Design
- **Centralized Menu Config:** All menu categories, items, prices, dietary flags, and descriptions live in a single, well-typed JSON/JS/TS data file (e.g., `src/data/menu.js` or `menu.ts`) rather than being scattered across JSX components.
- **Extensible Schema:** Each item supports fields like `id`, `name`, `price`, `category`, `dietary` (`veg` | `egg` | `non-veg` | `none`), `defaultAvailable`, and optional `description`—making it trivial to add new items or categories later.
- **Future Owner Additions:** Structure state management cleanly so that adding a "Create New Item" form in the Admin UI later requires minimal refactoring.

---

## 5. Initial Menu Catalog (Reference)

### Hot Beverages
- Espresso — `90/-`
- Americano — `100/-`
- Cappuccino — `120/-`
- Latte — `150/-`
- Flat White — `150/-`
- Affogato — `100/-`
- Cinnamon Latte — `150/-`
- Maple Vanilla Latte — `170/-`
- Salted Maple Latte — `150/-`

### Cold Beverages
- Classic Cold Coffee — `120/-`
- Hazelnut Cold Coffee — `150/-`
- Choco Chip Frappuccino — `200/-`
- Chocolate Bomb Frappuccino — `200/-`
- Cinnamon Latte — `170/-`
- Maple Vanilla Iced Latte — `170/-`
- Salted Maple Latte — `170/-`
- Vietnamese Iced Coffee — `150/-`

### Hojicha & Matcha
- Classic Cold Hojicha — `250/-`
- Classic Matcha — `250/-`
- Strawberry Matcha — `250/-`

### Cakes
- Banana Bread Cake — `100/-`
- San Sebastian Cheesecake *(Egg / Yellow indicator)* — `200/-`
- New York Cheesecake — `180/-`
- Tres Leches — `170/-`

### Sandwiches
- The OG Meeawshroom Melt — `180/-`
- The Duke Chicken *(Non-veg / Red indicator)* — `220/-`
- Sugar Daddy — `150/-`
- Everyone's PBJ-C — `120/-`

### Burger
- The Bloody Affair — `180/-`

---

## 6. Technical Architecture & Free Hosting Plan
To keep hosting **100% free** while supporting **cross-device QR sync** (Admin updates on one device → Guests see updates on their phones):

- **Frontend (React SPA):** Hosted for free on **Vercel**, **Netlify**, or **Cloudflare Pages** (HTTPS URL ready for QR code generation).
- **Menu Source of Truth (`src/data/menu.js`):** Hardcoded, structured catalog for easy developer updates and zero-setup seeding.
- **Availability & Item Sync (Free-Tier Cloud DB):**
  - Uses a clean storage adapter (`localStorage` fallback for offline/local testing + **Firebase Firestore** *Spark free tier* or **Supabase** *free tier* for live cross-device sync without a credit card).
  - Stores item availability flags (and optionally owner-added custom items in the future) so changes made on `/admin` reflect for all QR guests.
