import { Hono } from 'hono';
import { serve } from '@hono/node-server';
import { serveStatic } from '@hono/node-server/serve-static';
import { api } from './routes.js';

const app = new Hono();

// API routes
app.route('/api', api);

// In production, serve the built client files
if (process.env.NODE_ENV === 'production') {
  app.use('/*', serveStatic({ root: './packages/server/public' }));
}

const port = Number(process.env.PORT) || 3000;

console.log(`NimHop server running on http://localhost:${port}`);

serve({ fetch: app.fetch, port });
