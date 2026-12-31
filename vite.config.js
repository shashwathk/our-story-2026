import { defineConfig, loadEnv } from 'vite';
import loginHandler from './api/login.js';

function localLoginApi() {
  return {
    name: 'our-story-local-login-api',
    configureServer(server) {
      server.middlewares.use('/api/login', async (req, res, next) => {
        if (req.method !== 'POST') {
          res.statusCode = 405;
          res.setHeader('Allow', 'POST');
          res.end();
          return;
        }

        try {
          let raw = '';
          for await (const chunk of req) {
            raw += chunk;
            if (raw.length > 4096) {
              res.statusCode = 413;
              res.end();
              return;
            }
          }
          req.body = JSON.parse(raw || '{}');
        } catch {
          res.statusCode = 400;
          res.setHeader('Content-Type', 'application/json; charset=utf-8');
          res.end(JSON.stringify({ error: 'invalid_request' }));
          return;
        }

        let statusCode = 200;
        const response = {
          setHeader(name, value) { res.setHeader(name, value); return this; },
          status(code) { statusCode = code; return this; },
          json(body) {
            res.statusCode = statusCode;
            res.setHeader('Content-Type', 'application/json; charset=utf-8');
            res.end(JSON.stringify(body));
            return this;
          },
        };

        try {
          await loginHandler(req, response);
        } catch (error) {
          next(error);
        }
      });
    },
  };
}

export default defineConfig(({ mode }) => {
  const env = loadEnv(mode, process.cwd(), '');
  for (const key of ['ALLOWED_PHONE_NUMBERS', 'SESSION_SECRET']) {
    if (!process.env[key] && env[key]) process.env[key] = env[key];
  }
  return { base: '/our-memories-2026/', plugins: [localLoginApi()] };
});
