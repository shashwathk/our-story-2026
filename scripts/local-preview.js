import { createServer } from 'node:http';
import { readFile } from 'node:fs/promises';
import { extname, resolve, sep } from 'node:path';
import { fileURLToPath } from 'node:url';
import loginHandler from '../api/login.js';
import logoutHandler from '../api/logout.js';
import { hasValidSession } from '../server/auth.js';
import { generateMemoryManifest } from './generate-memory-manifest.js';

const root = resolve(fileURLToPath(new URL('..', import.meta.url)));
const envPath = resolve(root, '.env.local');
try {
  const contents = await readFile(envPath, 'utf8');
  for (const line of contents.split(/\r?\n/)) {
    const match = line.match(/^([A-Z][A-Z0-9_]*)=(.*)$/);
    if (match && !process.env[match[1]]) process.env[match[1]] = match[2].trim();
  }
} catch {}
await generateMemoryManifest();

const handlers = {
  '/api/login': loginHandler,
  '/api/logout': logoutHandler,
};
const publicPaths = new Set(['/login.html', '/login.css', '/login.js', '/api/login']);
const contentTypes = {
  '.css': 'text/css; charset=utf-8',
  '.html': 'text/html; charset=utf-8',
  '.js': 'text/javascript; charset=utf-8',
  '.json': 'application/json; charset=utf-8',
  '.svg': 'image/svg+xml',
  '.wav': 'audio/wav',
  '.png': 'image/png',
  '.jpg': 'image/jpeg',
  '.jpeg': 'image/jpeg',
  '.webp': 'image/webp',
};

function sendJson(res, status, body) {
  res.writeHead(status, { 'Cache-Control': 'no-store', 'Content-Type': 'application/json; charset=utf-8' });
  res.end(JSON.stringify(body));
}

async function runHandler(handler, req, res) {
  const chunks = [];
  let size = 0;
  for await (const chunk of req) {
    size += chunk.length;
    if (size > 64 * 1024) return sendJson(res, 413, { error: 'payload_too_large' });
    chunks.push(chunk);
  }
  const raw = Buffer.concat(chunks).toString('utf8');
  try { req.body = raw ? JSON.parse(raw) : {}; }
  catch { return sendJson(res, 400, { error: 'invalid_request' }); }

  let statusCode = 200;
  const response = {
    setHeader(name, value) { res.setHeader(name, value); return this; },
    status(code) { statusCode = code; return this; },
    json(body) { sendJson(res, statusCode, body); return this; },
  };
  try { await handler(req, response); }
  catch (error) {
    console.error('Local API handler failed:', error?.message || 'unknown error');
    if (!res.writableEnded) sendJson(res, 500, { error: 'server_error' });
  }
}

function filePathFor(pathname) {
  let decodedPath;
  try { decodedPath = decodeURIComponent(pathname); }
  catch { return null; }
  if (decodedPath === '/') return resolve(root, 'index.html');
  const relative = decodedPath.startsWith('/src/')
    ? decodedPath.slice(1)
    : decodedPath.startsWith('/audio/')
      ? `public${decodedPath}`
      : `public/${decodedPath.slice(1)}`;
  const target = resolve(root, relative);
  return target === root || target.startsWith(root + sep) ? target : null;
}

const server = createServer(async (req, res) => {
  const pathname = new URL(req.url || '/', 'http://localhost').pathname;
  if (handlers[pathname]) {
    if (pathname !== '/api/login') {
      let valid = false;
      try { valid = hasValidSession(req); } catch {}
      if (!valid) return sendJson(res, 401, { error: 'unauthorized' });
    }
    return runHandler(handlers[pathname], req, res);
  }

  let valid = false;
  try { valid = hasValidSession(req); } catch {}
  if (pathname === '/login.html' && valid) {
    res.writeHead(302, { Location: '/', 'Cache-Control': 'no-store' });
    return res.end();
  }
  const publicMemoryAsset = pathname.startsWith('/images/memories/');
  if (!publicPaths.has(pathname) && !publicMemoryAsset && !valid) {
    res.writeHead(302, { Location: '/login.html', 'Cache-Control': 'no-store' });
    return res.end();
  }
  if (req.method !== 'GET' && req.method !== 'HEAD') {
    res.writeHead(405, { Allow: 'GET, HEAD' });
    return res.end();
  }

  const target = filePathFor(pathname);
  if (!target) {
    res.writeHead(404);
    return res.end('Not found');
  }
  try {
    const body = await readFile(target);
    res.writeHead(200, {
      'Cache-Control': 'no-store',
      'Content-Type': contentTypes[extname(target)] || 'application/octet-stream',
    });
    return req.method === 'HEAD' ? res.end() : res.end(body);
  } catch {
    res.writeHead(404);
    return res.end('Not found');
  }
});

const port = Number(process.env.PORT || 4173);
server.listen(port, '127.0.0.1', () => console.log(`Local preview running at http://127.0.0.1:${port}/login.html`));
