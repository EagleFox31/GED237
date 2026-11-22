// Rend card.html en public/og-image.png (1200 × 630), l'image d'aperçu de lien (og:image).
// Depuis frontend/ : node scripts/link-preview/render.mjs (navigateurs Playwright installés,
// par exemple dans l'image mcr.microsoft.com/playwright de la version de @playwright/test).
import { chromium } from '@playwright/test';
import { dirname, join } from 'node:path';
import { fileURLToPath, pathToFileURL } from 'node:url';

const here = dirname(fileURLToPath(import.meta.url));
const browser = await chromium.launch();
try {
  const page = await browser.newPage({ viewport: { width: 1200, height: 630 } });
  await page.goto(pathToFileURL(join(here, 'card.html')).href);
  await page.waitForLoadState('networkidle');
  await page.screenshot({ path: join(here, '..', '..', 'public', 'og-image.png') });
} finally {
  await browser.close();
}
