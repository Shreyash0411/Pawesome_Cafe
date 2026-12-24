# Café QR Menu & Admin App

A lightweight, 2-page React Single Page Application (SPA):
- **`/` (Guest Menu):** Mobile-friendly menu for guests scanning a table QR code. Unavailable items clearly display **"Not available anymore"**. Guests cannot navigate to the admin page from here.
- **`/bossMode` (Staff Admin):** PIN-protected control panel where the restaurant owner can create categories/subcategories, add/edit/delete menu items, and toggle item availability in one tap. Supports **Light & Dark mode**.

---

## How the App Communicates with the Database

All data persistence is handled by [`src/services/menuStore.js`](src/services/menuStore.js) using a zero-dependency adapter:

```text
Owner (/bossMode)
  └─▶ saveMenuState()
        ├─▶ Saves to localStorage + BroadcastChannel (instant same-browser sync)
        └─▶ If VITE_FIREBASE_PROJECT_ID is set:
              PATCH https://firestore.googleapis.com/v1/projects/<PROJECT_ID>/databases/(default)/documents/menu_state/current

Guest (/)
  └─▶ loadMenuState() on load + polls every 10s (when Cloud Sync is active)
        ├─▶ GET https://firestore.googleapis.com/v1/projects/<PROJECT_ID>/databases/(default)/documents/menu_state/current
        └─▶ Falls back to localStorage if offline or if Cloud Sync is not configured
```

- **Data Stored:** A single JSON payload containing `categories` (with `subcategories`), `items`, `availability` (`{ [itemId]: false }`), and `updatedAt`.
- **Local Mode (Default):** Works out of the box with `localStorage`—zero setup needed for local testing.
- **Cloud Sync Mode (Production QR):** Automatically activates when `VITE_FIREBASE_PROJECT_ID` is set, syncing `/bossMode` updates to all guests' phones.

---

## Free Setup: Firebase Firestore + Hosting (No Credit Card)

### 1. Set Up Free Firebase Firestore
1. Go to [console.firebase.google.com](https://console.firebase.google.com) and create a project (free **Spark** plan).
2. In the left sidebar, open **Build → Firestore Database** and click **Create database**.
3. Start in **Production mode**, then go to the **Rules** tab and allow access to the single menu document:
   ```
   rules_version = '2';
   service cloud.firestore {
     match /databases/{database}/documents {
       match /menu_state/current {
         allow read, write: if true;
       }
     }
   }
   ```
4. Copy your **Project ID** from **Project Settings**.

### 2. Configure Environment Variables
Copy `.env.example` to `.env` for local testing:
```env
VITE_FIREBASE_PROJECT_ID=your-firebase-project-id
VITE_ADMIN_PIN=1234
```

### 3. Deploy for Free (Vercel / Netlify / Cloudflare Pages)
1. Push this repository to **GitHub**.
2. Import the repo into **Vercel** (or Netlify / Cloudflare Pages).
   - `vercel.json` is already included so `/bossMode` works cleanly on page refresh.
3. In your hosting dashboard's **Environment Variables**, add:
   - `VITE_FIREBASE_PROJECT_ID` = your Firebase Project ID
   - `VITE_ADMIN_PIN` = your chosen staff PIN
4. Deploy! Share the root URL (`https://your-app.vercel.app/`) as your table **QR code**, and bookmark `/bossMode` for staff.

---

## Run Locally
```bash
npm install
npm run dev
```

## Updating the Menu
- **From `/bossMode` (Recommended):** Log in with your PIN and add categories, subcategories, and items directly in the browser.
- **From Code (`src/data/menu.js`):** Add starter categories/items in `MENU_CATEGORIES` and `MENU_ITEMS` before building. (If you already ran the app locally, click **Restore Original Starter Menu** in `/bossMode` to re-seed from `src/data/menu.js`.)
