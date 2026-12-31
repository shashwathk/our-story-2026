import { clearedSessionCookie, hasValidSession } from '../server/auth.js';

export default function handler(req, res) {
  res.setHeader('Cache-Control', 'no-store');
  if (req.method !== 'POST') return res.status(405).json({ error: 'method_not_allowed' });
  if (!hasValidSession(req)) return res.status(401).json({ error: 'unauthorized' });
  res.setHeader('Set-Cookie', clearedSessionCookie());
  return res.status(200).json({ ok: true });
}
