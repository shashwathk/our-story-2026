import { createSessionToken, sessionCookie } from '../server/auth.js';

function sameOrigin(req) {
  const origin = req.headers.origin;
  if (!origin) return false;
  const host = req.headers['x-forwarded-host'] || req.headers.host;
  try { return Boolean(host) && new URL(origin).host === host; } catch { return false; }
}

export default async function handler(req, res) {
  res.setHeader('Cache-Control', 'no-store');
  if (req.method !== 'POST') return res.status(405).json({ error: 'method_not_allowed' });
  if (!sameOrigin(req)) return res.status(403).json({ error: 'forbidden' });

  const phone = typeof req.body?.phone === 'string' ? req.body.phone.replace(/\D/g, '') : '';
  if (!/^\d{10}$/.test(phone)) return res.status(400).json({ error: 'invalid_request' });
  try {
    const allowed = (process.env.ALLOWED_PHONE_NUMBERS || '')
      .split(',')
      .map(value => value.replace(/\D/g, ''))
      .filter(value => /^\d{10}$/.test(value));
    if (allowed.length === 0) throw new Error('ALLOWED_PHONE_NUMBERS is not configured.');
    if (!allowed.includes(phone)) return res.status(401).json({ error: 'phone_not_allowed' });
    res.setHeader('Set-Cookie', sessionCookie(createSessionToken()));
    return res.status(200).json({ ok: true });
  } catch (error) {
    console.error('Phone allowlist login is unavailable:', error?.message || 'unknown error');
    return res.status(500).json({ error: 'authentication_unavailable' });
  }
}
