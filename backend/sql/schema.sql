-- Safe to run many times (everything is IF NOT EXISTS).
CREATE EXTENSION IF NOT EXISTS pg_trgm;

CREATE TABLE IF NOT EXISTS products (
  id         text PRIMARY KEY,
  brand      text NOT NULL,
  cat        text NOT NULL,
  name       text NOT NULL,
  sub        text,
  img        text,
  gst        numeric(5,2),
  variants   jsonb NOT NULL DEFAULT '[]',
  bullets    jsonb NOT NULL DEFAULT '[]',
  active     boolean NOT NULL DEFAULT true,
  updated_at timestamptz NOT NULL DEFAULT now()
);
-- list by brand/category (the most common filter)
CREATE INDEX IF NOT EXISTS products_brand_cat_idx ON products (brand, cat) WHERE active;
-- fast "contains" search on name: ILIKE '%fogg%'
CREATE INDEX IF NOT EXISTS products_name_trgm_idx ON products USING gin (lower(name) gin_trgm_ops);

CREATE TABLE IF NOT EXISTS orders (
  id         bigserial PRIMARY KEY,
  code       text NOT NULL UNIQUE,
  status     text NOT NULL DEFAULT 'new' CHECK (status IN ('new','contacted','confirmed','dispatched','delivered','cancelled')),
  name       text NOT NULL,
  shop       text,
  phone      text NOT NULL,
  gstin      text,
  city       text,
  region     text NOT NULL DEFAULT 'same' CHECK (region IN ('same','other')),
  notes      text,
  items      jsonb NOT NULL,
  item_count integer NOT NULL,
  taxable    numeric(12,2) NOT NULL DEFAULT 0,
  gst        numeric(12,2) NOT NULL DEFAULT 0,
  total      numeric(12,2) NOT NULL DEFAULT 0,
  ip_hash    text,
  created_at timestamptz NOT NULL DEFAULT now()
);
CREATE INDEX IF NOT EXISTS orders_created_idx ON orders (created_at DESC);
CREATE INDEX IF NOT EXISTS orders_status_created_idx ON orders (status, created_at DESC);
CREATE INDEX IF NOT EXISTS orders_phone_idx ON orders (phone);

CREATE TABLE IF NOT EXISTS enquiries (
  id         bigserial PRIMARY KEY,
  name       text NOT NULL,
  phone      text,
  message    text NOT NULL,
  ip_hash    text,
  created_at timestamptz NOT NULL DEFAULT now()
);
CREATE INDEX IF NOT EXISTS enquiries_created_idx ON enquiries (created_at DESC);
