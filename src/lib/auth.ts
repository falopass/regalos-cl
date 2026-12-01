import { getCookie, setCookie, deleteCookie } from 'hono/cookie';
import type { Context } from 'hono';
import type { Env } from '../types';

const SESSION_COOKIE = 'rj_admin_session';
const SESSION_TTL_SEC = 60 * 60 * 24 * 7; // 7 days

const encoder = new TextEncoder();

async function hmacSign(secret: string, payload: string): Promise<string> {
  const key = await crypto.subtle.importKey(
    'raw',
    encoder.encode(secret),
    { name: 'HMAC', hash: 'SHA-256' },
    false,
    ['sign']
  );
  const sig = await crypto.subtle.sign('HMAC', key, encoder.encode(payload));
  return Array.from(new Uint8Array(sig), (b) => b.toString(16).padStart(2, '0')).join('');
}

function timingSafeEqual(a: string, b: string): boolean {
  if (a.length !== b.length) return false;
  let diff = 0;
  for (let i = 0; i < a.length; i++) {
    diff |= a.charCodeAt(i) ^ b.charCodeAt(i);
  }
  return diff === 0;
}

export async function verifyAdminPassword(env: Env, candidate: string): Promise<boolean> {
  const expected = env.ADMIN_PASSWORD || '';
  if (!expected || !candidate) return false;
  const secret = env.SESSION_SECRET || 'regalojusto-fallback-secret';
  const [h1, h2] = await Promise.all([hmacSign(secret, candidate), hmacSign(secret, expected)]);
  return timingSafeEqual(h1, h2);
}

export async function createAdminSession(c: Context<{ Bindings: Env }>): Promise<void> {
  const secret = c.env.SESSION_SECRET || 'regalojusto-fallback-secret';
  const exp = Math.floor(Date.now() / 1000) + SESSION_TTL_SEC;
  const payload = `admin:${exp}`;
  const sig = await hmacSign(secret, payload);
  const token = `${payload}:${sig}`;
  const isSecure = c.req.url.startsWith('https://');

  setCookie(c, SESSION_COOKIE, token, {
    httpOnly: true,
    secure: isSecure,
    sameSite: 'Lax',
    path: '/',
    maxAge: SESSION_TTL_SEC,
  });
}

export function clearAdminSession(c: Context<{ Bindings: Env }>): void {
  deleteCookie(c, SESSION_COOKIE, { path: '/' });
}

export async function isAdminAuthenticated(c: Context<{ Bindings: Env }>): Promise<boolean> {
  const token = getCookie(c, SESSION_COOKIE);
  if (!token) return false;
  const parts = token.split(':');
  if (parts.length !== 3) return false;
  const [role, expStr, sig] = parts;
  if (role !== 'admin') return false;
  const exp = Number.parseInt(expStr, 10);
  if (!Number.isFinite(exp) || exp < Math.floor(Date.now() / 1000)) return false;

  const secret = c.env.SESSION_SECRET || 'regalojusto-fallback-secret';
  const expectedSig = await hmacSign(secret, `${role}:${expStr}`);
  return timingSafeEqual(sig, expectedSig);
}

export async function isIngestAuthorized(c: Context<{ Bindings: Env }>): Promise<boolean> {
  if (await isAdminAuthenticated(c)) return true;
  const expected = c.env.INGEST_TOKEN || '';
  if (!expected) return false;
  const authHeader = c.req.header('Authorization') || '';
  const match = authHeader.match(/^Bearer\s+(.+)$/i);
  const candidate = (match?.[1] || c.req.header('x-ingest-secret') || '').trim();
  if (!candidate) return false;
  const secret = c.env.SESSION_SECRET || 'regalojusto-fallback-secret';
  const [h1, h2] = await Promise.all([hmacSign(secret, candidate), hmacSign(secret, expected)]);
  return timingSafeEqual(h1, h2);
}
