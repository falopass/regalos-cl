-- Migración inicial D1: Plataforma de Regalos y Ofertas Chile
CREATE TABLE IF NOT EXISTS products (
  id TEXT PRIMARY KEY NOT NULL,
  ml_item_id TEXT UNIQUE,
  slug TEXT NOT NULL UNIQUE,
  title TEXT NOT NULL,
  short_pitch TEXT NOT NULL,
  watch_out TEXT,
  public_ml_url TEXT NOT NULL,
  affiliate_url TEXT,
  image_url TEXT,
  r2_image_key TEXT,
  price_clp INTEGER NOT NULL,
  original_price_clp INTEGER,
  discount_pct INTEGER NOT NULL DEFAULT 0,
  is_full INTEGER NOT NULL DEFAULT 0,
  seller_reputation TEXT NOT NULL DEFAULT 'green',
  rating REAL,
  reviews_count INTEGER NOT NULL DEFAULT 0,
  ml_category TEXT,
  commission_tier INTEGER NOT NULL DEFAULT 8,
  occasions_json TEXT NOT NULL DEFAULT '[]',
  audiences_json TEXT NOT NULL DEFAULT '[]',
  is_deal INTEGER NOT NULL DEFAULT 0,
  is_featured INTEGER NOT NULL DEFAULT 0,
  deal_expires_at TEXT,
  status TEXT NOT NULL DEFAULT 'published',
  source TEXT NOT NULL DEFAULT 'manual',
  last_checked_at TEXT NOT NULL,
  created_at TEXT NOT NULL,
  updated_at TEXT NOT NULL
);

CREATE INDEX IF NOT EXISTS idx_products_status_price ON products (status, price_clp);
CREATE INDEX IF NOT EXISTS idx_products_deals ON products (status, is_deal, deal_expires_at);
CREATE INDEX IF NOT EXISTS idx_products_ml_item ON products (ml_item_id);

CREATE TABLE IF NOT EXISTS product_taxonomy (
  product_id TEXT NOT NULL REFERENCES products(id) ON DELETE CASCADE,
  kind TEXT NOT NULL,
  slug TEXT NOT NULL,
  PRIMARY KEY (product_id, kind, slug)
);

CREATE INDEX IF NOT EXISTS idx_taxonomy_lookup ON product_taxonomy (kind, slug);

CREATE TABLE IF NOT EXISTS video_collections (
  id TEXT PRIMARY KEY NOT NULL,
  code TEXT NOT NULL UNIQUE,
  slug TEXT NOT NULL UNIQUE,
  title TEXT NOT NULL,
  description TEXT NOT NULL,
  platform TEXT NOT NULL DEFAULT 'tiktok',
  video_url TEXT,
  cover_image_url TEXT,
  is_featured INTEGER NOT NULL DEFAULT 1,
  is_published INTEGER NOT NULL DEFAULT 1,
  created_at TEXT NOT NULL,
  updated_at TEXT NOT NULL
);

CREATE INDEX IF NOT EXISTS idx_video_featured ON video_collections (is_published, is_featured);

CREATE TABLE IF NOT EXISTS video_collection_items (
  collection_id TEXT NOT NULL REFERENCES video_collections(id) ON DELETE CASCADE,
  product_id TEXT NOT NULL REFERENCES products(id) ON DELETE CASCADE,
  sort_order INTEGER NOT NULL DEFAULT 0,
  note TEXT,
  PRIMARY KEY (collection_id, product_id)
);

CREATE TABLE IF NOT EXISTS ml_live_lists (
  id TEXT PRIMARY KEY NOT NULL,
  title TEXT NOT NULL,
  description TEXT NOT NULL,
  affiliate_list_url TEXT NOT NULL,
  badge TEXT NOT NULL DEFAULT 'En vivo en ML',
  sort_order INTEGER NOT NULL DEFAULT 0,
  is_active INTEGER NOT NULL DEFAULT 1
);

CREATE TABLE IF NOT EXISTS click_events (
  id INTEGER PRIMARY KEY AUTOINCREMENT NOT NULL,
  event_type TEXT NOT NULL,
  product_id TEXT,
  video_slug TEXT,
  page_path TEXT NOT NULL,
  source TEXT NOT NULL DEFAULT 'direct',
  referrer_host TEXT,
  user_agent_device TEXT NOT NULL DEFAULT 'mobile',
  created_at TEXT NOT NULL
);

CREATE INDEX IF NOT EXISTS idx_events_type_date ON click_events (event_type, created_at);
CREATE INDEX IF NOT EXISTS idx_events_product ON click_events (product_id);
CREATE INDEX IF NOT EXISTS idx_events_video ON click_events (video_slug);

CREATE TABLE IF NOT EXISTS scrape_runs (
  id TEXT PRIMARY KEY NOT NULL,
  source TEXT NOT NULL,
  status TEXT NOT NULL,
  items_received INTEGER NOT NULL DEFAULT 0,
  items_updated INTEGER NOT NULL DEFAULT 0,
  items_queued INTEGER NOT NULL DEFAULT 0,
  items_rejected INTEGER NOT NULL DEFAULT 0,
  deals_expired INTEGER NOT NULL DEFAULT 0,
  notes TEXT,
  created_at TEXT NOT NULL
);

CREATE INDEX IF NOT EXISTS idx_scrape_runs_date ON scrape_runs (created_at);

CREATE TABLE IF NOT EXISTS site_settings (
  key TEXT PRIMARY KEY NOT NULL,
  value TEXT NOT NULL,
  updated_at TEXT NOT NULL
);
