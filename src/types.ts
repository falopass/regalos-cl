export interface Env {
  DB: D1Database;
  CACHE: KVNamespace;
  IMAGES: R2Bucket;
  ASSETS?: Fetcher;
  SITE_NAME?: string;
  SITE_TAGLINE?: string;
  SITE_URL?: string;
  SEASON_MODE?: string;
  ADMIN_PASSWORD?: string;
  SESSION_SECRET?: string;
  INGEST_TOKEN?: string;
  SCRAPER_PROXY_URL?: string;
}

export type ProductStatus = 'published' | 'pending_link' | 'draft' | 'expired' | 'archived';
export type SellerReputation = 'green' | 'yellow' | 'orange' | 'red' | 'unknown';
export type ProductSource = 'manual' | 'scraper_cli' | 'bookmarklet' | 'brave_extension' | 'cron_proxy' | 'trends_scraper';
export type TrafficSource =
  | 'tiktok'
  | 'instagram'
  | 'whatsapp'
  | 'google'
  | 'ai_llm'
  | 'x'
  | 'reddit'
  | 'direct'
  | 'other';

export interface SiteConfig {
  siteName: string;
  siteTagline: string;
  siteUrl: string;
  seasonMode: string;
  heroBadge: string;
  heroTitle: string;
  heroSubtitle: string;
  tiktokUrl: string;
  instagramUrl: string;
  affiliateDisclosure: string;
  affiliateMattWord: string;
  affiliateMattTool: string;
  affiliateTag: string;
  affiliateAutoFallback: boolean;
  affiliateProfileUrl: string;
  scraperTargets: string[];
}
