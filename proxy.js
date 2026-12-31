import { next } from '@vercel/functions';
import { hasValidSession } from './server/auth.js';

const PUBLIC_PATHS = new Set(['/login.html', '/login.css', '/login.js', '/api/login']);
const redirect = (pathname, request) => new Response(null, {
  status: 302,
  headers: {
    Location: new URL(pathname, request.url).toString(),
    'Cache-Control': 'no-store',
    Vary: 'Cookie',
  },
});

export default function proxy(request) {
  const url = new URL(request.url);
  if (url.pathname.startsWith('/images/memories/')) return next();
  if (url.pathname !== '/login.html' && PUBLIC_PATHS.has(url.pathname)) return next();

  let authenticated;
  try {
    authenticated = hasValidSession({ headers: { cookie: request.headers.get('cookie') || '' } });
  } catch (error) {
    if (url.pathname === '/login.html') return next();
    console.error('Session verification is unavailable:', error?.message || 'unknown error');
    return new Response('Authentication is temporarily unavailable.', {
      status: 503,
      headers: { 'Cache-Control': 'no-store', 'Content-Type': 'text/plain; charset=utf-8' },
    });
  }

  if (PUBLIC_PATHS.has(url.pathname)) {
    if (url.pathname === '/login.html' && authenticated) return redirect('/', request);
    return next();
  }

  if (authenticated) return next();
  if (url.pathname.startsWith('/api/')) {
    return Response.json({ error: 'unauthorized' }, {
      status: 401,
      headers: { 'Cache-Control': 'no-store' },
    });
  }
  return redirect('/login.html', request);
}
