-- ============================================================================
-- SESH ONLINE - Supabase Database Schema, Row Level Security & Storage Policies
-- Run this entire script inside the Supabase Dashboard -> SQL Editor.
-- ============================================================================

-- 1. Admin Users Table (authorizes specific Supabase Auth UIDs for dashboard writes)
CREATE TABLE IF NOT EXISTS public.admin_users (
  user_id UUID PRIMARY KEY REFERENCES auth.users(id) ON DELETE CASCADE,
  username TEXT UNIQUE NOT NULL,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

-- Security helper checking whether the current caller is an authorized admin
CREATE OR REPLACE FUNCTION public.is_admin()
RETURNS BOOLEAN
LANGUAGE SQL
SECURITY DEFINER
STABLE
AS $$
  SELECT EXISTS (
    SELECT 1 FROM public.admin_users WHERE user_id = auth.uid()
  );
$$;

-- 2. Products Table
CREATE TABLE IF NOT EXISTS public.products (
  id TEXT PRIMARY KEY,
  name TEXT NOT NULL,
  category TEXT NOT NULL,
  is_new_arrival BOOLEAN NOT NULL DEFAULT FALSE,
  is_best_seller BOOLEAN NOT NULL DEFAULT FALSE,
  description TEXT DEFAULT '',
  original_price NUMERIC NOT NULL CHECK (original_price >= 0),
  discount_percent INTEGER NOT NULL DEFAULT 0 CHECK (discount_percent >= 0 AND discount_percent <= 95),
  sale_price NUMERIC NULL,
  discount_start DATE NULL,
  discount_end DATE NULL,
  sizes JSONB NOT NULL DEFAULT '["S","M","L","XL"]'::jsonb,
  colors JSONB NOT NULL DEFAULT '[{"name":"Obsidian Black","hex":"#0d0d0d"}]'::jsonb,
  image_url TEXT NOT NULL,
  active BOOLEAN NOT NULL DEFAULT TRUE,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

-- 3. Customer Reviews Table
CREATE TABLE IF NOT EXISTS public.reviews (
  id TEXT PRIMARY KEY,
  customer_name TEXT NOT NULL,
  location TEXT DEFAULT '',
  rating INTEGER NOT NULL DEFAULT 5 CHECK (rating >= 1 AND rating <= 5),
  comment TEXT NOT NULL,
  product_purchased TEXT DEFAULT '',
  avatar_url TEXT DEFAULT '',
  is_demo BOOLEAN NOT NULL DEFAULT FALSE,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

-- 4. Orders Table (supports both store cart orders and custom shirt orders)
CREATE TABLE IF NOT EXISTS public.orders (
  id TEXT PRIMARY KEY,
  customer_name TEXT NOT NULL,
  contact_number TEXT NOT NULL,
  delivery_address TEXT DEFAULT '',
  city TEXT DEFAULT '',
  notes TEXT DEFAULT '',
  items JSONB NOT NULL DEFAULT '[]'::jsonb,
  total_amount NUMERIC NOT NULL DEFAULT 0,
  status TEXT NOT NULL DEFAULT 'Pending Seller Confirmation',
  source TEXT NOT NULL DEFAULT 'WhatsApp Checkout',
  custom_artwork_url TEXT NULL,
  is_demo BOOLEAN NOT NULL DEFAULT FALSE,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

-- Enable Row Level Security across all tables
ALTER TABLE public.admin_users ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.products ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.reviews ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.orders ENABLE ROW LEVEL SECURITY;

-- Admin table policies (users can check their own row)
CREATE POLICY "Admins can view own row"
  ON public.admin_users FOR SELECT
  USING (auth.uid() = user_id);

-- Products policies: public sees active products; admins see and manage all
CREATE POLICY "Public reads active products"
  ON public.products FOR SELECT
  USING (active = TRUE OR public.is_admin());

CREATE POLICY "Admins insert products"
  ON public.products FOR INSERT
  WITH CHECK (public.is_admin());

CREATE POLICY "Admins update products"
  ON public.products FOR UPDATE
  USING (public.is_admin())
  WITH CHECK (public.is_admin());

CREATE POLICY "Admins delete products"
  ON public.products FOR DELETE
  USING (public.is_admin());

-- Reviews policies: public reads all; only admins write
CREATE POLICY "Public reads reviews"
  ON public.reviews FOR SELECT
  USING (TRUE);

CREATE POLICY "Admins insert reviews"
  ON public.reviews FOR INSERT
  WITH CHECK (public.is_admin());

CREATE POLICY "Admins update reviews"
  ON public.reviews FOR UPDATE
  USING (public.is_admin())
  WITH CHECK (public.is_admin());

CREATE POLICY "Admins delete reviews"
  ON public.reviews FOR DELETE
  USING (public.is_admin());

-- Orders policies: customers may insert new pending orders; only admins read/update/delete
CREATE POLICY "Customers create pending orders"
  ON public.orders FOR INSERT
  WITH CHECK (status = 'Pending Seller Confirmation');

CREATE POLICY "Admins read orders"
  ON public.orders FOR SELECT
  USING (public.is_admin());

CREATE POLICY "Admins update orders"
  ON public.orders FOR UPDATE
  USING (public.is_admin())
  WITH CHECK (public.is_admin());

CREATE POLICY "Admins delete orders"
  ON public.orders FOR DELETE
  USING (public.is_admin());

-- 5. Storage Buckets & Policies
INSERT INTO storage.buckets (id, name, public)
VALUES
  ('product-images', 'product-images', TRUE),
  ('custom-artwork', 'custom-artwork', TRUE),
  ('review-avatars', 'review-avatars', TRUE)
ON CONFLICT (id) DO NOTHING;

-- Public read access for product images, review avatars, and shared artwork links
CREATE POLICY "Public reads SESH storage"
  ON storage.objects FOR SELECT
  USING (bucket_id IN ('product-images', 'custom-artwork', 'review-avatars'));

-- Only admins upload/delete product images & review avatars
CREATE POLICY "Admins upload product and review images"
  ON storage.objects FOR INSERT
  WITH CHECK (
    bucket_id IN ('product-images', 'review-avatars')
    AND public.is_admin()
  );

CREATE POLICY "Admins delete product and review images"
  ON storage.objects FOR DELETE
  USING (
    bucket_id IN ('product-images', 'review-avatars')
    AND public.is_admin()
  );

-- Customers can upload personalized shirt artwork into custom-artwork/uploads/*
CREATE POLICY "Customers upload custom shirt artwork"
  ON storage.objects FOR INSERT
  WITH CHECK (
    bucket_id = 'custom-artwork'
    AND (storage.foldername(name))[1] = 'uploads'
  );
