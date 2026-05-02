-- ==========================================
-- 🍽️ MenuDesk Database Schema
-- Run this in the Supabase SQL Editor
-- ==========================================

-- 1. Create Tables
CREATE TABLE public.restaurants (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  owner_id uuid REFERENCES auth.users(id) ON DELETE CASCADE,
  name text NOT NULL,
  slug text UNIQUE NOT NULL,
  logo_url text,
  created_at timestamptz DEFAULT now()
);

CREATE TABLE public.categories (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  restaurant_id uuid REFERENCES public.restaurants(id) ON DELETE CASCADE,
  name text NOT NULL,
  sort_order int DEFAULT 0
);

CREATE TABLE public.menu_items (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  restaurant_id uuid REFERENCES public.restaurants(id) ON DELETE CASCADE,
  category_id uuid REFERENCES public.categories(id) ON DELETE CASCADE,
  name text NOT NULL,
  description text,
  price numeric(10,2) NOT NULL,
  image_url text,
  is_available boolean DEFAULT true,
  is_veg boolean DEFAULT false,
  sort_order int DEFAULT 0,
  created_at timestamptz DEFAULT now()
);

CREATE TABLE public.orders (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  restaurant_id uuid REFERENCES public.restaurants(id) ON DELETE CASCADE,
  table_number int NOT NULL,
  items jsonb NOT NULL,
  total_amount numeric(10,2) NOT NULL,
  status text DEFAULT 'pending',
  note text,
  created_at timestamptz DEFAULT now()
);

CREATE TABLE public.tables (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  restaurant_id uuid REFERENCES public.restaurants(id) ON DELETE CASCADE,
  table_number int NOT NULL,
  qr_url text
);


-- ==========================================
-- 2. Enable Row Level Security (RLS)
-- ==========================================
ALTER TABLE public.restaurants ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.categories ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.menu_items ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.orders ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.tables ENABLE ROW LEVEL SECURITY;


-- ==========================================
-- 3. RLS Policies
-- ==========================================

-- ------------------------------------------
-- RESTAURANTS
-- ------------------------------------------
-- Owners can read/update/delete their own restaurant
CREATE POLICY "owner_access" ON public.restaurants
  FOR ALL
  USING (owner_id = auth.uid());

-- Public can read restaurant info to view the menu
CREATE POLICY "public_read_restaurants" ON public.restaurants
  FOR SELECT
  USING (true);

-- ------------------------------------------
-- CATEGORIES
-- ------------------------------------------
-- Owners can manage their categories
CREATE POLICY "owner_manage_categories" ON public.categories
  FOR ALL
  USING (restaurant_id IN (SELECT id FROM public.restaurants WHERE owner_id = auth.uid()));

-- Public can read categories to view the menu
CREATE POLICY "public_read_categories" ON public.categories
  FOR SELECT
  USING (true);

-- ------------------------------------------
-- MENU ITEMS
-- ------------------------------------------
-- Owners can manage their menu items
CREATE POLICY "owner_manage_menu_items" ON public.menu_items
  FOR ALL
  USING (restaurant_id IN (SELECT id FROM public.restaurants WHERE owner_id = auth.uid()));

-- Public can read available menu items
CREATE POLICY "public_read_menu_items" ON public.menu_items
  FOR SELECT 
  USING (is_available = true);

-- ------------------------------------------
-- ORDERS
-- ------------------------------------------
-- Owners can view and manage their restaurant's orders
CREATE POLICY "owner_manage_orders" ON public.orders
  FOR ALL
  USING (restaurant_id IN (SELECT id FROM public.restaurants WHERE owner_id = auth.uid()));

-- Public can insert new orders without authentication
CREATE POLICY "public_insert_orders" ON public.orders
  FOR INSERT
  WITH CHECK (true);

-- ------------------------------------------
-- TABLES
-- ------------------------------------------
-- Owners can manage tables
CREATE POLICY "owner_manage_tables" ON public.tables
  FOR ALL
  USING (restaurant_id IN (SELECT id FROM public.restaurants WHERE owner_id = auth.uid()));

-- Public can read tables
CREATE POLICY "public_read_tables" ON public.tables
  FOR SELECT
  USING (true);
