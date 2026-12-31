import { createHmac, timingSafeEqual } from 'node:crypto';
export const COOKIE_NAME = '__Host-our-story-session';
export const SESSION_TTL_SECONDS = 60 * 60 * 24 * 7;

function sessionSecret() {
  const secret = process.env.SESSION_SECRET;
  if (!secret || Buffer.byteLength(secret) < 32) throw new Error('SESSION_SECRET must be at least 32 bytes.');
  return secret;
}

export function createSessionToken() {
  const issuedAt = Math.floor(Date.now() / 1000);
  const payload = Buffer.from(JSON.stringify({ iat: issuedAt, exp: issuedAt + SESSION_TTL_SECONDS })).toString('base64url');
  const signature = createHmac('sha256', sessionSecret()).update(payload).digest('base64url');
  return `${payload}.${signature}`;
}

export function verifySessionToken(token) {
  if (typeof token !== 'string' || token.length > 1024) return false;
  const [payload, signature, extra] = token.split('.');
  if (!payload || !signature || extra !== undefined) return false;
  try {
    const expected = createHmac('sha256', sessionSecret()).update(payload).digest();
    const actual = Buffer.from(signature, 'base64url');
    if (actual.length !== expected.length || !timingSafeEqual(actual, expected)) return false;
    const data = JSON.parse(Buffer.from(payload, 'base64url').toString('utf8'));
    const now = Math.floor(Date.now() / 1000);
    return Number.isInteger(data.iat) && Number.isInteger(data.exp) && data.iat <= now + 60 && data.exp > now && data.exp - data.iat <= SESSION_TTL_SECONDS;
  } catch {
    return false;
  }
}

export function getCookie(req, name = COOKIE_NAME) {
  const cookieHeader = req.headers?.cookie || '';
  for (const pair of cookieHeader.split(';')) {
    const splitAt = pair.indexOf('=');
    if (splitAt < 0 || pair.slice(0, splitAt).trim() !== name) continue;
    return pair.slice(splitAt + 1).trim();
  }
  return '';
}

export function hasValidSession(req) {
  return verifySessionToken(getCookie(req));
}

export function sessionCookie(token) {
  return `${COOKIE_NAME}=${token}; Path=/; HttpOnly; Secure; SameSite=Strict; Max-Age=${SESSION_TTL_SECONDS}`;
}

export function clearedSessionCookie() {
  return `${COOKIE_NAME}=; Path=/; HttpOnly; Secure; SameSite=Strict; Max-Age=0`;
}

