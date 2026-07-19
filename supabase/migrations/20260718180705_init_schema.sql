/*
# AISO Initial Schema

## Description
Complete schema for the Autonomous Inventory & Sales OS (AISO) application.
This is a single-tenant admin dashboard — no user authentication required.

## New Tables

1. `customers`
   - `id` (uuid, primary key)
   - `telegram_chat_id` (text, unique) - Telegram chat identifier
   - `name` (text) - Customer display name
   - `phone` (text) - Phone number
   - `address` (text) - Delivery address
   - `created_at` (timestamptz) - Record creation timestamp

2. `products`
   - `id` (uuid, primary key)
   - `name` (text, not null) - Product name
   - `description` (text) - Product description
   - `description_embedding` (vector(1536)) - pgvector embedding for semantic search
   - `sale_price` (numeric, not null) - Selling price
   - `cost_price` (numeric, not null) - Cost/purchase price
   - `stock_quantity` (integer, not null, default 0) - Current stock count
   - `low_stock_threshold` (integer, not null, default 5) - Alert threshold
   - `is_active` (boolean, default true) - Whether product is listed
   - `created_at` (timestamptz) - Record creation timestamp

3. `orders`
   - `id` (uuid, primary key)
   - `customer_id` (uuid, FK to customers) - Who placed the order
   - `total_amount` (numeric, not null) - Order total
   - `status` (text, not null, default 'pending') - Order status
   - `created_at` (timestamptz) - Record creation timestamp

4. `order_items`
   - `id` (uuid, primary key)
   - `order_id` (uuid, FK to orders) - Parent order
   - `product_id` (uuid, FK to products) - Which product
   - `quantity` (integer, not null) - Quantity ordered
   - `unit_price` (numeric, not null) - Sale price at time of order
   - `unit_cost` (numeric, not null) - Cost price at time of order
   - `created_at` (timestamptz) - Record creation timestamp

5. `sales_reports`
   - `id` (uuid, primary key)
   - `report_date` (date, not null) - Report date
   - `total_sales` (numeric, not null) - Total sales amount
   - `total_profit` (numeric, not null) - Total profit amount
   - `raw_transactional_data` (jsonb) - Raw transaction data
   - `report_type` (text, not null, default 'daily') - Report type

## Security
- RLS enabled on all tables.
- Anon + authenticated access (single-tenant, no auth required).

## Extensions
- pgvector for vector embeddings
*/

-- Enable pgvector extension
CREATE EXTENSION IF NOT EXISTS vector WITH SCHEMA extensions;

-- Customers table
CREATE TABLE IF NOT EXISTS customers (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  telegram_chat_id text UNIQUE,
  name text NOT NULL,
  phone text,
  address text,
  created_at timestamptz DEFAULT now()
);

ALTER TABLE customers ENABLE ROW LEVEL SECURITY;

DROP POLICY IF EXISTS "anon_select_customers" ON customers;
CREATE POLICY "anon_select_customers" ON customers FOR SELECT
  TO anon, authenticated USING (true);

DROP POLICY IF EXISTS "anon_insert_customers" ON customers;
CREATE POLICY "anon_insert_customers" ON customers FOR INSERT
  TO anon, authenticated WITH CHECK (true);

DROP POLICY IF EXISTS "anon_update_customers" ON customers;
CREATE POLICY "anon_update_customers" ON customers FOR UPDATE
  TO anon, authenticated USING (true) WITH CHECK (true);

DROP POLICY IF EXISTS "anon_delete_customers" ON customers;
CREATE POLICY "anon_delete_customers" ON customers FOR DELETE
  TO anon, authenticated USING (true);

-- Products table
CREATE TABLE IF NOT EXISTS products (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  name text NOT NULL,
  description text,
  description_embedding vector(1536),
  sale_price numeric NOT NULL,
  cost_price numeric NOT NULL,
  stock_quantity integer NOT NULL DEFAULT 0,
  low_stock_threshold integer NOT NULL DEFAULT 5,
  is_active boolean NOT NULL DEFAULT true,
  created_at timestamptz DEFAULT now()
);

ALTER TABLE products ENABLE ROW LEVEL SECURITY;

DROP POLICY IF EXISTS "anon_select_products" ON products;
CREATE POLICY "anon_select_products" ON products FOR SELECT
  TO anon, authenticated USING (true);

DROP POLICY IF EXISTS "anon_insert_products" ON products;
CREATE POLICY "anon_insert_products" ON products FOR INSERT
  TO anon, authenticated WITH CHECK (true);

DROP POLICY IF EXISTS "anon_update_products" ON products;
CREATE POLICY "anon_update_products" ON products FOR UPDATE
  TO anon, authenticated USING (true) WITH CHECK (true);

DROP POLICY IF EXISTS "anon_delete_products" ON products;
CREATE POLICY "anon_delete_products" ON products FOR DELETE
  TO anon, authenticated USING (true);

-- Orders table
CREATE TABLE IF NOT EXISTS orders (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  customer_id uuid REFERENCES customers(id) ON DELETE SET NULL,
  total_amount numeric NOT NULL,
  status text NOT NULL DEFAULT 'pending',
  created_at timestamptz DEFAULT now()
);

ALTER TABLE orders ENABLE ROW LEVEL SECURITY;

DROP POLICY IF EXISTS "anon_select_orders" ON orders;
CREATE POLICY "anon_select_orders" ON orders FOR SELECT
  TO anon, authenticated USING (true);

DROP POLICY IF EXISTS "anon_insert_orders" ON orders;
CREATE POLICY "anon_insert_orders" ON orders FOR INSERT
  TO anon, authenticated WITH CHECK (true);

DROP POLICY IF EXISTS "anon_update_orders" ON orders;
CREATE POLICY "anon_update_orders" ON orders FOR UPDATE
  TO anon, authenticated USING (true) WITH CHECK (true);

DROP POLICY IF EXISTS "anon_delete_orders" ON orders;
CREATE POLICY "anon_delete_orders" ON orders FOR DELETE
  TO anon, authenticated USING (true);

-- Order items table
CREATE TABLE IF NOT EXISTS order_items (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  order_id uuid NOT NULL REFERENCES orders(id) ON DELETE CASCADE,
  product_id uuid NOT NULL REFERENCES products(id) ON DELETE RESTRICT,
  quantity integer NOT NULL,
  unit_price numeric NOT NULL,
  unit_cost numeric NOT NULL,
  created_at timestamptz DEFAULT now()
);

ALTER TABLE order_items ENABLE ROW LEVEL SECURITY;

DROP POLICY IF EXISTS "anon_select_order_items" ON order_items;
CREATE POLICY "anon_select_order_items" ON order_items FOR SELECT
  TO anon, authenticated USING (true);

DROP POLICY IF EXISTS "anon_insert_order_items" ON order_items;
CREATE POLICY "anon_insert_order_items" ON order_items FOR INSERT
  TO anon, authenticated WITH CHECK (true);

DROP POLICY IF EXISTS "anon_update_order_items" ON order_items;
CREATE POLICY "anon_update_order_items" ON order_items FOR UPDATE
  TO anon, authenticated USING (true) WITH CHECK (true);

DROP POLICY IF EXISTS "anon_delete_order_items" ON order_items;
CREATE POLICY "anon_delete_order_items" ON order_items FOR DELETE
  TO anon, authenticated USING (true);

-- Sales reports table
CREATE TABLE IF NOT EXISTS sales_reports (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  report_date date NOT NULL,
  total_sales numeric NOT NULL,
  total_profit numeric NOT NULL,
  raw_transactional_data jsonb,
  report_type text NOT NULL DEFAULT 'daily',
  created_at timestamptz DEFAULT now()
);

ALTER TABLE sales_reports ENABLE ROW LEVEL SECURITY;

DROP POLICY IF EXISTS "anon_select_sales_reports" ON sales_reports;
CREATE POLICY "anon_select_sales_reports" ON sales_reports FOR SELECT
  TO anon, authenticated USING (true);

DROP POLICY IF EXISTS "anon_insert_sales_reports" ON sales_reports;
CREATE POLICY "anon_insert_sales_reports" ON sales_reports FOR INSERT
  TO anon, authenticated WITH CHECK (true);

DROP POLICY IF EXISTS "anon_update_sales_reports" ON sales_reports;
CREATE POLICY "anon_update_sales_reports" ON sales_reports FOR UPDATE
  TO anon, authenticated USING (true) WITH CHECK (true);

DROP POLICY IF EXISTS "anon_delete_sales_reports" ON sales_reports;
CREATE POLICY "anon_delete_sales_reports" ON sales_reports FOR DELETE
  TO anon, authenticated USING (true);

-- Indexes for common queries
CREATE INDEX IF NOT EXISTS idx_products_is_active ON products(is_active);
CREATE INDEX IF NOT EXISTS idx_products_stock ON products(stock_quantity);
CREATE INDEX IF NOT EXISTS idx_orders_status ON orders(status);
CREATE INDEX IF NOT EXISTS idx_orders_customer ON orders(customer_id);
CREATE INDEX IF NOT EXISTS idx_orders_created_at ON orders(created_at);
CREATE INDEX IF NOT EXISTS idx_order_items_order ON order_items(order_id);
CREATE INDEX IF NOT EXISTS idx_sales_reports_date ON sales_reports(report_date);
