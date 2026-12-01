-- Migración 0002: Galería multi-imagen, videos de producto y radar de tendencias en vivo (ML Chile)

ALTER TABLE products ADD COLUMN gallery_json TEXT NOT NULL DEFAULT '[]';
ALTER TABLE products ADD COLUMN video_url TEXT;
ALTER TABLE products ADD COLUMN video_thumb_url TEXT;
ALTER TABLE products ADD COLUMN video_title TEXT;
ALTER TABLE products ADD COLUMN video_duration TEXT;
ALTER TABLE products ADD COLUMN video_type TEXT;
ALTER TABLE products ADD COLUMN trend_badge TEXT;
ALTER TABLE products ADD COLUMN trend_score REAL NOT NULL DEFAULT 0;
ALTER TABLE products ADD COLUMN sold_label TEXT;

CREATE INDEX IF NOT EXISTS idx_products_trend ON products(status, trend_score DESC);

CREATE TABLE IF NOT EXISTS market_trends (
  id TEXT PRIMARY KEY,
  keyword TEXT NOT NULL,
  slug TEXT NOT NULL UNIQUE,
  bucket TEXT NOT NULL DEFAULT 'growth',
  rank_pos INTEGER NOT NULL DEFAULT 1,
  score REAL NOT NULL DEFAULT 0,
  category_id TEXT,
  ml_search_url TEXT NOT NULL,
  sample_images_json TEXT NOT NULL DEFAULT '[]',
  matched_product_id TEXT,
  updated_at TEXT NOT NULL
);

CREATE INDEX IF NOT EXISTS idx_market_trends_bucket ON market_trends(bucket, rank_pos);
