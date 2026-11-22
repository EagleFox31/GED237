import fs from 'fs';
import path from 'path';
import { defineConfig, type Plugin } from 'vite';
import react from '@vitejs/plugin-react';

// Same policy as the landing location in nginx.conf (production image).
const LANDING_SECURITY_HEADERS: Record<string, string> = {
  'Content-Security-Policy':
    "default-src 'self'; script-src 'self'; style-src 'self' 'unsafe-inline'; img-src 'self' data:; connect-src 'self'; frame-ancestors 'none'; base-uri 'self'; form-action 'self' mailto:",
  'X-Content-Type-Options': 'nosniff',
  'Referrer-Policy': 'strict-origin-when-cross-origin',
};

// Files the landing page references with relative paths. The nginx image serves
// them at the root; the dev server only serves public/ under the /edossier/ base.
const LANDING_ROOT_FILES: Record<string, { file: string; type: string; headers: boolean }> = {
  '/': { file: 'landing.html', type: 'text/html; charset=utf-8', headers: true },
  '/index.html': { file: 'landing.html', type: 'text/html; charset=utf-8', headers: true },
  '/landing.js': { file: 'landing.js', type: 'text/javascript; charset=utf-8', headers: true },
  '/icon-small.png': { file: 'icon-small.png', type: 'image/png', headers: false },
  '/icon.png': { file: 'icon.png', type: 'image/png', headers: false },
  '/logo.png': { file: 'logo.png', type: 'image/png', headers: false },
};

function landingAtRoot(): Plugin {
  const serveLanding = (
    req: { url?: string },
    res: { statusCode: number; setHeader: (k: string, v: string) => void; end: (b: Buffer) => void },
    next: () => void
  ) => {
    const pathname = (req.url ?? '').split('?')[0] ?? '';
    const entry = Object.prototype.hasOwnProperty.call(LANDING_ROOT_FILES, pathname)
      ? LANDING_ROOT_FILES[pathname]
      : undefined;
    if (entry) {
      const file = path.resolve(__dirname, 'public', entry.file);
      if (fs.existsSync(file)) {
        res.statusCode = 200;
        res.setHeader('Content-Type', entry.type);
        if (entry.headers) {
          for (const [name, value] of Object.entries(LANDING_SECURITY_HEADERS)) {
            res.setHeader(name, value);
          }
        }
        res.end(fs.readFileSync(file));
        return;
      }
    }
    next();
  };

  return {
    name: 'landing-at-root',
    configureServer(server) {
      server.middlewares.use(serveLanding);
    },
    configurePreviewServer(server) {
      server.middlewares.use(serveLanding);
    },
  };
}

export default defineConfig({
  server: {
    port: 5173,
    host: '0.0.0.0',
  },
  plugins: [react(), landingAtRoot()],
  resolve: {
    alias: {
      '@': path.resolve(__dirname, '.'),
    }
  },
  base: '/edossier/'
});
