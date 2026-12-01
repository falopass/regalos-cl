import { Hono } from 'hono';
import { z } from 'zod';
import { getDb } from '../db/queries';
import { clickEvents } from '../db/schema';
import type { Env, TrafficSource } from '../types';

export const eventRoutes = new Hono<{ Bindings: Env }>();

const EventSchema = z.object({
  productId: z.string().max(80).nullable().optional(),
  videoSlug: z.string().max(100).nullable().optional(),
  pagePath: z.string().max(240).default('/'),
  source: z.string().max(40).optional(),
  referrer: z.string().max(400).optional(),
});

function detectTrafficSource(explicitSource?: string, referrer?: string, requestHost?: string): { source: TrafficSource; host: string | null } {
  const s = (explicitSource || '').toLowerCase().trim();
  let host: string | null = null;
  if (referrer) {
    try {
      const parsedHost = new URL(referrer).hostname.toLowerCase();
      if (!requestHost || parsedHost !== requestHost.toLowerCase()) {
        host = parsedHost;
      }
    } catch {
      host = null;
    }
  }

  const combined = `${s} ${host || ''}`;
  if (combined.includes('tiktok')) return { source: 'tiktok', host };
  if (combined.includes('instagram') || combined.includes('ig') || combined.includes('l.instagram')) {
    return { source: 'instagram', host };
  }
  if (combined.includes('whatsapp') || combined.includes('wa.me')) return { source: 'whatsapp', host };
  if (combined.includes('chatgpt') || combined.includes('openai') || combined.includes('gemini') || combined.includes('claude') || combined.includes('perplexity')) {
    return { source: 'ai_llm', host };
  }
  if (combined.includes('google')) return { source: 'google', host };
  if (combined.includes('t.co') || combined.includes('twitter') || combined.includes('x.com')) {
    return { source: 'x', host };
  }
  if (combined.includes('reddit')) return { source: 'reddit', host };
  if (!host && !s) return { source: 'direct', host: null };
  return { source: 'other', host };
}

function detectDevice(ua: string): 'mobile' | 'desktop' {
  return /Mobile|Android|iPhone|iPad|TikTok|Instagram/i.test(ua) ? 'mobile' : 'desktop';
}

async function handleEvent(c: any, eventType: 'view' | 'click' | 'list_click') {
  let rawBody: unknown = {};
  try {
    rawBody = await c.req.json();
  } catch {
    return c.json({ ok: false, error: 'Invalid JSON' }, 400);
  }
  const parsed = EventSchema.safeParse(rawBody);
  if (!parsed.success) {
    return c.json({ ok: false, error: 'Invalid payload' }, 400);
  }

  const refHeader = parsed.data.referrer || c.req.header('Referer') || '';
  const reqHost = (() => { try { return new URL(c.req.url).hostname; } catch { return ''; } })();
  const { source, host } = detectTrafficSource(parsed.data.source, refHeader, reqHost);
  const device = detectDevice(c.req.header('User-Agent') || '');

  const db = getDb(c.env);
  await db.insert(clickEvents).values({
    eventType,
    productId: parsed.data.productId || null,
    videoSlug: parsed.data.videoSlug || null,
    pagePath: parsed.data.pagePath.slice(0, 240),
    source,
    referrerHost: host,
    userAgentDevice: device,
    createdAt: new Date().toISOString(),
  });

  return c.json({ ok: true });
}

eventRoutes.post('/view', (c) => handleEvent(c, 'view'));
eventRoutes.post('/click', (c) => handleEvent(c, 'click'));
eventRoutes.post('/list-click', (c) => handleEvent(c, 'list_click'));
