-- ============================================================================
-- IDIOTS.CIRCLE — Clothing Pre-Order Management Platform
-- Complete Supabase PostgreSQL Migration (Tables, Relations, Indexes, RLS, Storage)
-- ============================================================================

-- 1. Extensions
CREATE EXTENSION IF NOT EXISTS "pgcrypto";

-- 2. Enum / Check Constraints & Helper Trigger Function
CREATE OR REPLACE FUNCTION public.set_updated_at()
RETURNS TRIGGER
LANGUAGE plpgsql
AS $$
BEGIN
  NEW.updated_at = NOW();
  RETURN NEW;
END;
$$;

-- 3. TABLE: admins
CREATE TABLE IF NOT EXISTS public.admins (
  id UUID PRIMARY KEY REFERENCES auth.users(id) ON DELETE CASCADE,
  email TEXT NOT NULL UNIQUE,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

-- 4. TABLE: products
CREATE TABLE IF NOT EXISTS public.products (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  name TEXT NOT NULL,
  slug TEXT NOT NULL UNIQUE,
  category TEXT NOT NULL DEFAULT 'Heavyweight Tee',
  description TEXT NOT NULL,
  price INTEGER NOT NULL CHECK (price >= 0),
  images JSONB NOT NULL DEFAULT '[]'::jsonb,
  colors JSONB NOT NULL DEFAULT '[]'::jsonb,
  sizes JSONB NOT NULL DEFAULT '["S","M","L","XL","XXL","XXXL"]'::jsonb,
  size_chart JSONB NOT NULL DEFAULT '[]'::jsonb,
  po_start_date DATE,
  po_end_date DATE,
  estimated_production TEXT,
  status TEXT NOT NULL DEFAULT 'OPEN' CHECK (status IN ('OPEN', 'CLOSED', 'SOLD OUT')),
  is_featured BOOLEAN NOT NULL DEFAULT FALSE,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE TRIGGER trg_products_updated_at
BEFORE UPDATE ON public.products
FOR EACH ROW
EXECUTE FUNCTION public.set_updated_at();

-- 5. TABLE: production_batches
CREATE TABLE IF NOT EXISTS public.production_batches (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  product_id UUID NOT NULL REFERENCES public.products(id) ON DELETE CASCADE,
  batch_name TEXT NOT NULL DEFAULT 'Batch 1',
  current_stage TEXT NOT NULL DEFAULT 'PO OPEN' CHECK (
    current_stage IN (
      'PO OPEN',
      'PO CLOSED',
      'PREPARATION',
      'PRODUCTION',
      'FINISHING',
      'PRODUCTION COMPLETED',
      'SHIPPING / READY TO PICK UP'
    )
  ),
  status TEXT NOT NULL DEFAULT 'In Progress' CHECK (
    status IN ('Pending', 'In Progress', 'Completed')
  ),
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE TRIGGER trg_production_batches_updated_at
BEFORE UPDATE ON public.production_batches
FOR EACH ROW
EXECUTE FUNCTION public.set_updated_at();

-- 6. TABLE: production_updates
CREATE TABLE IF NOT EXISTS public.production_updates (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  batch_id UUID NOT NULL REFERENCES public.production_batches(id) ON DELETE CASCADE,
  stage TEXT NOT NULL CHECK (
    stage IN (
      'PO OPEN',
      'PO CLOSED',
      'PREPARATION',
      'PRODUCTION',
      'FINISHING',
      'PRODUCTION COMPLETED',
      'SHIPPING / READY TO PICK UP'
    )
  ),
  status TEXT NOT NULL DEFAULT 'In Progress' CHECK (
    status IN ('Pending', 'In Progress', 'Completed')
  ),
  description TEXT,
  documentation_image TEXT,
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

-- 7. TABLE: customers
CREATE SEQUENCE IF NOT EXISTS public.customer_order_seq START 1;

CREATE TABLE IF NOT EXISTS public.customers (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  order_id TEXT NOT NULL UNIQUE,
  full_name TEXT NOT NULL,
  address TEXT NOT NULL,
  postal_code TEXT NOT NULL CHECK (postal_code ~ '^\d{5}$'),
  whatsapp_number TEXT NOT NULL,
  product_id UUID NOT NULL REFERENCES public.products(id) ON DELETE RESTRICT,
  batch_id UUID REFERENCES public.production_batches(id) ON DELETE SET NULL,
  color TEXT NOT NULL,
  size TEXT NOT NULL CHECK (size IN ('S', 'M', 'L', 'XL', 'XXL', 'XXXL')),
  total_price INTEGER NOT NULL CHECK (total_price >= 0),
  dp_amount INTEGER NOT NULL DEFAULT 0 CHECK (dp_amount >= 0),
  remaining_payment INTEGER NOT NULL CHECK (remaining_payment >= 0),
  payment_status TEXT NOT NULL DEFAULT 'BELUM BAYAR' CHECK (
    payment_status IN ('BELUM BAYAR', 'DP', 'LUNAS')
  ),
  order_date TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

-- Auto-generate Order ID (e.g., PO-2026-0001) when order_id is empty/null
CREATE OR REPLACE FUNCTION public.assign_customer_order_id()
RETURNS TRIGGER
LANGUAGE plpgsql
AS $$
DECLARE
  next_num BIGINT;
  yr TEXT;
BEGIN
  IF NEW.order_id IS NULL OR BTRIM(NEW.order_id) = '' THEN
    next_num := NEXTVAL('public.customer_order_seq');
    yr := TO_CHAR(COALESCE(NEW.order_date, NOW()), 'YYYY');
    NEW.order_id := 'PO-' || yr || '-' || LPAD(next_num::TEXT, 4, '0');
  END IF;

  -- Enforce consistent payment math at DB level
  IF NEW.payment_status = 'LUNAS' THEN
    NEW.dp_amount := NEW.total_price;
    NEW.remaining_payment := 0;
  ELSIF NEW.payment_status = 'BELUM BAYAR' THEN
    NEW.dp_amount := 0;
    NEW.remaining_payment := NEW.total_price;
  ELSE
    NEW.dp_amount := LEAST(NEW.total_price, GREATEST(0, NEW.dp_amount));
    NEW.remaining_payment := GREATEST(0, NEW.total_price - NEW.dp_amount);
  END IF;

  RETURN NEW;
END;
$$;

CREATE TRIGGER trg_customers_before_write
BEFORE INSERT OR UPDATE ON public.customers
FOR EACH ROW
EXECUTE FUNCTION public.assign_customer_order_id();

CREATE TRIGGER trg_customers_updated_at
BEFORE UPDATE ON public.customers
FOR EACH ROW
EXECUTE FUNCTION public.set_updated_at();

-- 8. Indexes for fast search & filtering
CREATE INDEX IF NOT EXISTS idx_products_slug ON public.products (slug);
CREATE INDEX IF NOT EXISTS idx_products_status ON public.products (status);
CREATE INDEX IF NOT EXISTS idx_products_featured ON public.products (is_featured);
CREATE INDEX IF NOT EXISTS idx_customers_order_id ON public.customers (order_id);
CREATE INDEX IF NOT EXISTS idx_customers_lookup ON public.customers (postal_code, LOWER(TRIM(full_name)));
CREATE INDEX IF NOT EXISTS idx_customers_product_id ON public.customers (product_id);
CREATE INDEX IF NOT EXISTS idx_customers_batch_id ON public.customers (batch_id);
CREATE INDEX IF NOT EXISTS idx_customers_payment_status ON public.customers (payment_status);
CREATE INDEX IF NOT EXISTS idx_batches_product_id ON public.production_batches (product_id);
CREATE INDEX IF NOT EXISTS idx_updates_batch_id ON public.production_updates (batch_id, updated_at DESC);

-- 9. Admin Verification Helper Function for RLS
CREATE OR REPLACE FUNCTION public.is_admin()
RETURNS BOOLEAN
LANGUAGE sql
STABLE
SECURITY DEFINER
SET search_path = public
AS $$
  SELECT EXISTS (
    SELECT 1 FROM public.admins WHERE id = auth.uid()
  );
$$;

-- 10. Enable Row Level Security (RLS)
ALTER TABLE public.admins ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.products ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.production_batches ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.production_updates ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.customers ENABLE ROW LEVEL SECURITY;

-- Policies: admins
DROP POLICY IF EXISTS "Admins can read own profile" ON public.admins;
CREATE POLICY "Admins can read own profile"
  ON public.admins FOR SELECT
  USING (auth.uid() = id);

-- Policies: products (public catalog read; admin-only write)
DROP POLICY IF EXISTS "Public can view products" ON public.products;
CREATE POLICY "Public can view products"
  ON public.products FOR SELECT
  USING (TRUE);

DROP POLICY IF EXISTS "Admins can insert products" ON public.products;
CREATE POLICY "Admins can insert products"
  ON public.products FOR INSERT
  WITH CHECK (public.is_admin());

DROP POLICY IF EXISTS "Admins can update products" ON public.products;
CREATE POLICY "Admins can update products"
  ON public.products FOR UPDATE
  USING (public.is_admin())
  WITH CHECK (public.is_admin());

DROP POLICY IF EXISTS "Admins can delete products" ON public.products;
CREATE POLICY "Admins can delete products"
  ON public.products FOR DELETE
  USING (public.is_admin());

-- Policies: customers (NO PUBLIC SELECT — admin only; public lookup goes through server-side /api/check-order)
DROP POLICY IF EXISTS "Admins full access on customers" ON public.customers;
CREATE POLICY "Admins full access on customers"
  ON public.customers FOR ALL
  USING (public.is_admin())
  WITH CHECK (public.is_admin());

-- Policies: production_batches (admin only; public reads via /api/check-order)
DROP POLICY IF EXISTS "Admins full access on production_batches" ON public.production_batches;
CREATE POLICY "Admins full access on production_batches"
  ON public.production_batches FOR ALL
  USING (public.is_admin())
  WITH CHECK (public.is_admin());

-- Policies: production_updates (admin only; public reads via /api/check-order)
DROP POLICY IF EXISTS "Admins full access on production_updates" ON public.production_updates;
CREATE POLICY "Admins full access on production_updates"
  ON public.production_updates FOR ALL
  USING (public.is_admin())
  WITH CHECK (public.is_admin());

-- 11. Supabase Storage Buckets & Policies
INSERT INTO storage.buckets (id, name, public, file_size_limit, allowed_mime_types)
VALUES
  ('product-images', 'product-images', TRUE, 5242880, ARRAY['image/jpeg', 'image/png', 'image/webp']),
  ('production-docs', 'production-docs', TRUE, 5242880, ARRAY['image/jpeg', 'image/png', 'image/webp'])
ON CONFLICT (id) DO NOTHING;

DROP POLICY IF EXISTS "Public read product-images" ON storage.objects;
CREATE POLICY "Public read product-images"
  ON storage.objects FOR SELECT
  USING (bucket_id IN ('product-images', 'production-docs'));

DROP POLICY IF EXISTS "Admins upload images" ON storage.objects;
CREATE POLICY "Admins upload images"
  ON storage.objects FOR INSERT
  WITH CHECK (
    bucket_id IN ('product-images', 'production-docs')
    AND public.is_admin()
  );

DROP POLICY IF EXISTS "Admins update images" ON storage.objects;
CREATE POLICY "Admins update images"
  ON storage.objects FOR UPDATE
  USING (
    bucket_id IN ('product-images', 'production-docs')
    AND public.is_admin()
  );

DROP POLICY IF EXISTS "Admins delete images" ON storage.objects;
CREATE POLICY "Admins delete images"
  ON storage.objects FOR DELETE
  USING (
    bucket_id IN ('product-images', 'production-docs')
    AND public.is_admin()
  );
