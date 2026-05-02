# 🍽️ Restaurant Menu SaaS — Full Product Specification
> **Project Name:** MenuDesk (or rebrand as needed)
> **Stack:** Next.js 14 (App Router) · Supabase · TypeScript · Tailwind CSS
> **Purpose:** Multi-tenant digital menu + ordering platform for restaurants

---

## 🧠 Product Overview

A single hosted platform where any restaurant can sign up, get their own menu page, and start accepting digital orders via QR code — without building their own app.

**Think:** One app, many restaurants, fully isolated data.

---

## 🏗️ Architecture Overview

```
[Customer] → scans QR → /menu/[slug]?table=3
                              ↓
                      Next.js App Router
                              ↓
                  Supabase (DB + Auth + Storage)
                              ↓
                  Restaurant Dashboard → /dashboard
                              ↑
                      [Restaurant Owner] logs in
```

---

## 👥 Two User Types

### 1. Restaurant Admin (authenticated)
- Signs up / logs in via Supabase Auth
- Manages their menu (CRUD)
- Views incoming orders
- Generates QR codes per table

### 2. Customer (unauthenticated)
- Scans QR code at table
- Browses menu
- Adds items to cart
- Places order with table number auto-filled

> ⚠️ Customers NEVER log in. Auth is for admins only.

---

## 🗃️ Database Schema

> All queries MUST include `WHERE restaurant_id = <current_user_id>` — this is the multi-tenancy security rule.

### Table: `restaurants`
```sql
id            uuid PRIMARY KEY DEFAULT gen_random_uuid()
owner_id      uuid REFERENCES auth.users(id)
name          text NOT NULL
slug          text UNIQUE NOT NULL        -- used in URL: /menu/[slug]
logo_url      text
created_at    timestamptz DEFAULT now()
```

### Table: `categories`
```sql
id             uuid PRIMARY KEY DEFAULT gen_random_uuid()
restaurant_id  uuid REFERENCES restaurants(id)
name           text NOT NULL
sort_order     int DEFAULT 0
```

### Table: `menu_items`
```sql
id             uuid PRIMARY KEY DEFAULT gen_random_uuid()
restaurant_id  uuid REFERENCES restaurants(id)
category_id    uuid REFERENCES categories(id)
name           text NOT NULL
description    text
price          numeric(10,2) NOT NULL
image_url      text
is_available   boolean DEFAULT true
is_veg         boolean DEFAULT false
sort_order     int DEFAULT 0
created_at     timestamptz DEFAULT now()
```

### Table: `orders`
```sql
id             uuid PRIMARY KEY DEFAULT gen_random_uuid()
restaurant_id  uuid REFERENCES restaurants(id)
table_number   int NOT NULL
items          jsonb NOT NULL             -- [{item_id, name, price, quantity}]
total_amount   numeric(10,2) NOT NULL
status         text DEFAULT 'pending'     -- pending | preparing | ready | done
note           text
created_at     timestamptz DEFAULT now()
```

### Table: `tables`
```sql
id             uuid PRIMARY KEY DEFAULT gen_random_uuid()
restaurant_id  uuid REFERENCES restaurants(id)
table_number   int NOT NULL
qr_url         text                       -- generated QR image URL
```

---

## 🔐 Supabase Row Level Security (RLS)

Enable RLS on ALL tables. Apply these policies:

```sql
-- restaurants: owner sees only their own
CREATE POLICY "owner_access" ON restaurants
  USING (owner_id = auth.uid());

-- menu_items: owner manages, public reads (for menu page)
CREATE POLICY "owner_manage" ON menu_items
  USING (restaurant_id IN (SELECT id FROM restaurants WHERE owner_id = auth.uid()));

CREATE POLICY "public_read" ON menu_items
  FOR SELECT USING (is_available = true);

-- orders: owner sees their restaurant's orders
CREATE POLICY "owner_orders" ON orders
  USING (restaurant_id IN (SELECT id FROM restaurants WHERE owner_id = auth.uid()));

-- public can INSERT orders (no auth needed)
CREATE POLICY "public_order" ON orders
  FOR INSERT WITH CHECK (true);
```

---

## 📁 Folder Structure

```
/
├── app/
│   ├── (auth)/
│   │   ├── login/page.tsx
│   │   └── register/page.tsx
│   ├── dashboard/
│   │   ├── page.tsx                  # Overview
│   │   ├── menu/page.tsx             # Manage menu items
│   │   ├── orders/page.tsx           # Live orders
│   │   ├── tables/page.tsx           # QR code generator
│   │   └── settings/page.tsx         # Restaurant profile
│   ├── menu/
│   │   └── [slug]/
│   │       └── page.tsx              # Public menu page
│   ├── api/
│   │   └── orders/route.ts           # POST: create order
│   ├── layout.tsx
│   └── page.tsx                      # Landing / marketing page
│
├── components/
│   ├── dashboard/
│   │   ├── MenuItemForm.tsx
│   │   ├── OrderCard.tsx
│   │   └── Sidebar.tsx
│   ├── menu/
│   │   ├── MenuPage.tsx
│   │   ├── CategoryTabs.tsx
│   │   ├── ItemCard.tsx
│   │   └── CartDrawer.tsx
│   └── ui/                           # shadcn/ui components
│
├── lib/
│   ├── supabase/
│   │   ├── client.ts                 # browser client
│   │   └── server.ts                 # server-side client
│   ├── types.ts                      # all TypeScript types
│   └── utils.ts
│
├── hooks/
│   ├── useCart.ts
│   ├── useOrders.ts
│   └── useMenu.ts
│
├── public/
│   └── qr/                           # generated QR images (or use Supabase Storage)
│
├── middleware.ts                      # Auth guard for /dashboard routes
└── .env.local
```

---

## 🧩 Module Breakdown

---

### Module 1 — Auth System

**Route:** `/login`, `/register`

**Tech:** Supabase Auth (email + password)

**On register:**
1. Create user in `auth.users`
2. Insert row into `restaurants` table with `owner_id` and unique `slug`

**Middleware (`middleware.ts`):**
```ts
// Protect /dashboard/* routes
// Redirect unauthenticated users to /login
```

---

### Module 2 — Dashboard (Admin Panel)

**Route:** `/dashboard`

**Features:**

| Page | Feature |
|------|---------|
| `/dashboard` | Stats: total orders today, revenue, pending count |
| `/dashboard/menu` | Add / Edit / Delete menu items + categories |
| `/dashboard/orders` | Real-time order list with status toggle |
| `/dashboard/tables` | Generate QR codes per table number |
| `/dashboard/settings` | Update restaurant name, logo, slug |

**Real-time orders:**
Use Supabase Realtime subscription on `orders` table filtered by `restaurant_id`.

```ts
supabase
  .channel('orders')
  .on('postgres_changes', {
    event: 'INSERT',
    schema: 'public',
    table: 'orders',
    filter: `restaurant_id=eq.${restaurantId}`
  }, handleNewOrder)
  .subscribe()
```

---

### Module 3 — Public Menu Page

**Route:** `/menu/[slug]`

**Flow:**
1. Read `slug` from URL params
2. Query `restaurants` WHERE `slug = slug` → get `restaurant_id`
3. Fetch `categories` and `menu_items` for that `restaurant_id`
4. Read `?table=3` from query string → auto-fill table number in cart

**UI Layout:**
- Sticky header with restaurant name + logo
- Category tabs (horizontal scroll)
- Grid of item cards (name, price, image, veg badge)
- Floating cart button showing item count
- Bottom cart drawer → review → place order

---

### Module 4 — Cart & Order System

**Cart State:** Managed client-side via `useCart` hook (localStorage or Zustand)

**Cart Item Shape:**
```ts
{
  item_id: string
  name: string
  price: number
  quantity: number
}
```

**Order Placement Flow:**
1. Customer clicks "Place Order"
2. Table number read from URL param or input
3. POST to `/api/orders`
4. Server inserts into `orders` table
5. Customer sees confirmation screen
6. Dashboard receives realtime notification

**API Route (`/api/orders/route.ts`):**
```ts
// POST /api/orders
// Body: { restaurant_id, table_number, items[], total_amount, note }
// No auth required — public endpoint
```

---

### Module 5 — QR Code Generator

**Route:** `/dashboard/tables`

**Per table:**
- URL encoded: `https://yourapp.com/menu/[slug]?table=[number]`
- Generate QR using `qrcode` npm package
- Display + download as PNG
- Optionally store in Supabase Storage

```ts
import QRCode from 'qrcode'
const url = `${BASE_URL}/menu/${slug}?table=${tableNumber}`
const qrDataUrl = await QRCode.toDataURL(url)
```

---

## 🌐 Key Routes Reference

| Route | Access | Description |
|-------|--------|-------------|
| `/` | Public | Landing page |
| `/register` | Public | Restaurant signup |
| `/login` | Public | Restaurant login |
| `/dashboard` | Auth only | Admin home |
| `/dashboard/menu` | Auth only | Manage menu |
| `/dashboard/orders` | Auth only | View orders |
| `/dashboard/tables` | Auth only | QR generator |
| `/menu/[slug]` | Public | Customer menu |
| `/menu/[slug]?table=N` | Public | Menu with table pre-filled |
| `/api/orders` | Public POST | Place an order |

---

## 📦 NPM Dependencies

```json
{
  "dependencies": {
    "next": "14.x",
    "react": "18.x",
    "@supabase/ssr": "latest",
    "@supabase/supabase-js": "latest",
    "qrcode": "^1.5.3",
    "zustand": "^4.x",
    "tailwindcss": "^3.x",
    "lucide-react": "latest",
    "clsx": "latest"
  },
  "devDependencies": {
    "typescript": "^5.x",
    "@types/qrcode": "latest"
  }
}
```

> Optional: `shadcn/ui` for polished dashboard components

---

## 🔧 Environment Variables (`.env.local`)

```env
NEXT_PUBLIC_SUPABASE_URL=https://your-project.supabase.co
NEXT_PUBLIC_SUPABASE_ANON_KEY=your-anon-key
SUPABASE_SERVICE_ROLE_KEY=your-service-role-key   # server-side only
NEXT_PUBLIC_BASE_URL=http://localhost:3000
```

---

## 🔄 Data Flow Summary

### Restaurant Owner Signs Up
```
/register form
  → supabase.auth.signUp()
  → insert into restaurants { owner_id, name, slug }
  → redirect to /dashboard
```

### Owner Adds Menu Item
```
/dashboard/menu form
  → upload image to supabase storage
  → insert into menu_items { restaurant_id, name, price, image_url, ... }
```

### Customer Scans QR
```
QR URL: /menu/cafe-royal?table=5
  → fetch restaurant by slug
  → fetch categories + menu_items where restaurant_id = X
  → render menu
  → customer adds items to cart
  → POST /api/orders { restaurant_id, table_number: 5, items, total }
  → insert into orders table
  → dashboard receives realtime update
```

---

## 🔒 Security Rules (Non-Negotiable)

1. Every DB query from dashboard must scope to `restaurant_id = auth.uid()` (enforced by RLS)
2. Customers never receive a JWT or session
3. Menu and order creation are the only public (unauthenticated) Supabase operations
4. Service role key is NEVER exposed to the client
5. Image uploads are owner-only; public read via storage policy

---

## 🚀 Build Order (Recommended Sequence)

```
Phase 1 — Foundation
  ✅ Supabase project setup (tables + RLS)
  ✅ Next.js project init with Tailwind + TypeScript
  ✅ Supabase client helpers (client.ts, server.ts)
  ✅ Auth: register + login + middleware

Phase 2 — Admin Dashboard
  ✅ Dashboard layout + sidebar
  ✅ Menu management (add/edit/delete items + categories)
  ✅ Image upload to Supabase Storage
  ✅ Settings page (restaurant profile)

Phase 3 — Public Menu
  ✅ /menu/[slug] page with dynamic data
  ✅ Category tabs + item cards
  ✅ Cart hook (useCart with Zustand)
  ✅ Cart drawer + order form

Phase 4 — Ordering + QR
  ✅ /api/orders POST endpoint
  ✅ Order confirmation screen
  ✅ Dashboard orders page with realtime updates
  ✅ QR code generator per table

Phase 5 — Polish
  ✅ Mobile-first responsive design
  ✅ Loading states + error handling
  ✅ Empty states (no items, no orders)
  ✅ Order status toggle (pending → preparing → ready)
```

---

## 💡 Added Improvements Over Original Spec

| Feature | Reason |
|---------|--------|
| `categories` table separated | Enables per-category menu sections |
| `is_veg` flag on items | High relevance for Indian market |
| `note` field on orders | Customers can add special instructions |
| `status` flow on orders | Kitchen workflow: pending → preparing → ready |
| `tables` table in DB | Persist QR data, avoid re-generating |
| Zustand for cart | More scalable than useState drilling |
| RLS on all tables | Supabase-native multi-tenancy security |
| Realtime subscription | Live order updates without polling |
| `/api/orders` server route | Validates data server-side before insert |

---

## 🏷️ Business Positioning (Tech Desk / Bhiwandi Local SaaS)

- Target: cafes, restaurants, dhabas, food courts in Bhiwandi, Thane, Mumbai
- Pricing model: ₹299–₹999/month per restaurant
- Differentiation: zero app install for customer, instant QR setup, Hindi-ready UI
- Future: WhatsApp order notifications, UPI payment integration, monthly reports

---

*Generated for use with AI IDEs (Cursor, Windsurf, GitHub Copilot Workspace, etc.)*
*Every module above maps 1:1 to a buildable unit — implement phase by phase.*
