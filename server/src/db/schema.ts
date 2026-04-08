import db from "./connection.js";

export function initializeSchema(): void {
  db.exec(`
    -- Products (catalog items for search/lookup)
    CREATE TABLE IF NOT EXISTS products (
      product_id TEXT PRIMARY KEY,
      url_key TEXT NOT NULL,
      style_id TEXT,
      product_type TEXT NOT NULL DEFAULT 'sneakers',
      title TEXT,
      brand TEXT,
      gender TEXT,
      season TEXT,
      release_date TEXT,
      retail_price REAL,
      colorway TEXT,
      color TEXT,
      created_at TEXT NOT NULL DEFAULT (datetime('now'))
    );

    -- Product variants (sizes)
    CREATE TABLE IF NOT EXISTS product_variants (
      variant_id TEXT PRIMARY KEY,
      product_id TEXT NOT NULL REFERENCES products(product_id) ON DELETE CASCADE,
      variant_name TEXT,
      variant_value TEXT,
      created_at TEXT NOT NULL DEFAULT (datetime('now'))
    );

    -- Listings
    CREATE TABLE IF NOT EXISTS listings (
      listing_id TEXT PRIMARY KEY,
      variant_id TEXT NOT NULL,
      product_id TEXT,
      amount TEXT,
      currency_code TEXT NOT NULL DEFAULT 'USD',
      inventory_type TEXT NOT NULL DEFAULT 'STANDARD',
      status TEXT NOT NULL DEFAULT 'ACTIVE',
      ask_id TEXT,
      ask_amount TEXT,
      created_at TEXT NOT NULL DEFAULT (datetime('now')),
      updated_at TEXT NOT NULL DEFAULT (datetime('now'))
    );

    -- Operations (async operation tracking)
    CREATE TABLE IF NOT EXISTS operations (
      id TEXT PRIMARY KEY,
      listing_id TEXT NOT NULL,
      type TEXT NOT NULL,
      status TEXT NOT NULL DEFAULT 'PENDING',
      errors TEXT,
      created_at TEXT NOT NULL DEFAULT (datetime('now')),
      updated_at TEXT NOT NULL DEFAULT (datetime('now'))
    );

    -- Orders
    CREATE TABLE IF NOT EXISTS orders (
      order_number TEXT PRIMARY KEY,
      listing_id TEXT,
      ask_id TEXT,
      amount TEXT,
      currency_code TEXT NOT NULL DEFAULT 'USD',
      status TEXT NOT NULL DEFAULT 'CREATED',
      inventory_type TEXT NOT NULL DEFAULT 'STANDARD',
      product_id TEXT,
      product_name TEXT,
      style_id TEXT,
      product_type TEXT,
      variant_id TEXT,
      variant_name TEXT,
      payout_total TEXT,
      payout_sale_price TEXT,
      created_at TEXT NOT NULL DEFAULT (datetime('now')),
      updated_at TEXT NOT NULL DEFAULT (datetime('now'))
    );

    -- Indexes
    CREATE INDEX IF NOT EXISTS idx_listings_status ON listings(status);
    CREATE INDEX IF NOT EXISTS idx_listings_variant ON listings(variant_id);
    CREATE INDEX IF NOT EXISTS idx_operations_listing ON operations(listing_id);
    CREATE INDEX IF NOT EXISTS idx_operations_status ON operations(status);
    CREATE INDEX IF NOT EXISTS idx_orders_listing ON orders(listing_id);
    CREATE INDEX IF NOT EXISTS idx_orders_status ON orders(status);
    CREATE INDEX IF NOT EXISTS idx_product_variants_product ON product_variants(product_id);
  `);

  console.log("[db] Schema initialized");
}
