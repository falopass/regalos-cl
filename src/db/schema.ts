import { sqliteTable, text, integer, real, primaryKey, index } from 'drizzle-orm/sqlite-core';

export const products = sqliteTable(
  'products',
  {
    id: text('id').primaryKey(),
    mlItemId: text('ml_item_id').unique(),
    slug: text('slug').notNull().unique(),
    title: text('title').notNull(),
    shortPitch: text('short_pitch').notNull(),
    watchOut: text('watch_out'),
    publicMlUrl: text('public_ml_url').notNull(),
    affiliateUrl: text('affiliate_url'),
    imageUrl: text('image_url'),
    r2ImageKey: text('r2_image_key'),
    galleryJson: text('gallery_json').notNull().default('[]'),
    videoUrl: text('video_url'),
    videoThumbUrl: text('video_thumb_url'),
    videoTitle: text('video_title'),
    videoDuration: text('video_duration'),
    videoType: text('video_type'),
    trendBadge: text('trend_badge'),
    trendScore: real('trend_score').notNull().default(0),
    soldLabel: text('sold_label'),
    priceClp: integer('price_clp').notNull(),
    originalPriceClp: integer('original_price_clp'),
    discountPct: integer('discount_pct').notNull().default(0),
    isFull: integer('is_full').notNull().default(0),
    sellerReputation: text('seller_reputation').notNull().default('green'),
    rating: real('rating'),
    reviewsCount: integer('reviews_count').notNull().default(0),
    mlCategory: text('ml_category'),
    commissionTier: integer('commission_tier').notNull().default(8),
    occasionsJson: text('occasions_json').notNull().default('[]'),
    audiencesJson: text('audiences_json').notNull().default('[]'),
    isDeal: integer('is_deal').notNull().default(0),
    isFeatured: integer('is_featured').notNull().default(0),
    dealExpiresAt: text('deal_expires_at'),
    status: text('status').notNull().default('published'),
    source: text('source').notNull().default('manual'),
    lastCheckedAt: text('last_checked_at').notNull(),
    createdAt: text('created_at').notNull(),
    updatedAt: text('updated_at').notNull(),
  },
  (table) => [
    index('idx_products_status_price').on(table.status, table.priceClp),
    index('idx_products_deals').on(table.status, table.isDeal, table.dealExpiresAt),
    index('idx_products_ml_item').on(table.mlItemId),
    index('idx_products_trend').on(table.status, table.trendScore),
  ]
);

export const marketTrends = sqliteTable(
  'market_trends',
  {
    id: text('id').primaryKey(),
    keyword: text('keyword').notNull(),
    slug: text('slug').notNull().unique(),
    bucket: text('bucket').notNull().default('growth'),
    rankPos: integer('rank_pos').notNull().default(1),
    score: real('score').notNull().default(0),
    categoryId: text('category_id'),
    mlSearchUrl: text('ml_search_url').notNull(),
    sampleImagesJson: text('sample_images_json').notNull().default('[]'),
    matchedProductId: text('matched_product_id'),
    updatedAt: text('updated_at').notNull(),
  },
  (table) => [index('idx_market_trends_bucket').on(table.bucket, table.rankPos)]
);

export const productTaxonomy = sqliteTable(
  'product_taxonomy',
  {
    productId: text('product_id')
      .notNull()
      .references(() => products.id, { onDelete: 'cascade' }),
    kind: text('kind').notNull(), // 'occasion' | 'audience'
    slug: text('slug').notNull(),
  },
  (table) => [
    primaryKey({ columns: [table.productId, table.kind, table.slug] }),
    index('idx_taxonomy_lookup').on(table.kind, table.slug),
  ]
);

export const videoCollections = sqliteTable(
  'video_collections',
  {
    id: text('id').primaryKey(),
    code: text('code').notNull().unique(),
    slug: text('slug').notNull().unique(),
    title: text('title').notNull(),
    description: text('description').notNull(),
    platform: text('platform').notNull().default('tiktok'),
    videoUrl: text('video_url'),
    coverImageUrl: text('cover_image_url'),
    isFeatured: integer('is_featured').notNull().default(1),
    isPublished: integer('is_published').notNull().default(1),
    createdAt: text('created_at').notNull(),
    updatedAt: text('updated_at').notNull(),
  },
  (table) => [index('idx_video_featured').on(table.isPublished, table.isFeatured)]
);

export const videoCollectionItems = sqliteTable(
  'video_collection_items',
  {
    collectionId: text('collection_id')
      .notNull()
      .references(() => videoCollections.id, { onDelete: 'cascade' }),
    productId: text('product_id')
      .notNull()
      .references(() => products.id, { onDelete: 'cascade' }),
    sortOrder: integer('sort_order').notNull().default(0),
    note: text('note'),
  },
  (table) => [primaryKey({ columns: [table.collectionId, table.productId] })]
);

export const mlLiveLists = sqliteTable('ml_live_lists', {
  id: text('id').primaryKey(),
  title: text('title').notNull(),
  description: text('description').notNull(),
  affiliateListUrl: text('affiliate_list_url').notNull(),
  badge: text('badge').notNull().default('En vivo en ML'),
  sortOrder: integer('sort_order').notNull().default(0),
  isActive: integer('is_active').notNull().default(1),
});

export const clickEvents = sqliteTable(
  'click_events',
  {
    id: integer('id').primaryKey({ autoIncrement: true }),
    eventType: text('event_type').notNull(), // 'view' | 'click' | 'list_click'
    productId: text('product_id'),
    videoSlug: text('video_slug'),
    pagePath: text('page_path').notNull(),
    source: text('source').notNull().default('direct'),
    referrerHost: text('referrer_host'),
    userAgentDevice: text('user_agent_device').notNull().default('mobile'),
    createdAt: text('created_at').notNull(),
  },
  (table) => [
    index('idx_events_type_date').on(table.eventType, table.createdAt),
    index('idx_events_product').on(table.productId),
    index('idx_events_video').on(table.videoSlug),
  ]
);

export const scrapeRuns = sqliteTable(
  'scrape_runs',
  {
    id: text('id').primaryKey(),
    source: text('source').notNull(),
    status: text('status').notNull(),
    itemsReceived: integer('items_received').notNull().default(0),
    itemsUpdated: integer('items_updated').notNull().default(0),
    itemsQueued: integer('items_queued').notNull().default(0),
    itemsRejected: integer('items_rejected').notNull().default(0),
    dealsExpired: integer('deals_expired').notNull().default(0),
    notes: text('notes'),
    createdAt: text('created_at').notNull(),
  },
  (table) => [index('idx_scrape_runs_date').on(table.createdAt)]
);

export const siteSettings = sqliteTable('site_settings', {
  key: text('key').primaryKey(),
  value: text('value').notNull(),
  updatedAt: text('updated_at').notNull(),
});

export type ProductRow = typeof products.$inferSelect;
export type MarketTrendRow = typeof marketTrends.$inferSelect;
export type VideoCollectionRow = typeof videoCollections.$inferSelect;
export type MlLiveListRow = typeof mlLiveLists.$inferSelect;
export type ScrapeRunRow = typeof scrapeRuns.$inferSelect;
