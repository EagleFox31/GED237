// Notifications en 1.0 (009249c4) : aucun WebSocket, car son authentification met le jeton dans l'URL,
// qui finit dans les journaux d'accès. La cloche se remplit par l'API. Temps réel en V1.1.
// Build servi avec VITE_API_URL relatif (/api/v1, comme l'image Docker), sans capture d'écran.
import { expect, test, type Page } from '@playwright/test';
import { mockApi, signInAsTenantAdmin } from './api-mock';
import { ERROR_SCREEN_TITLE, expectAllMocked } from './screen-guard';

// Le substitut est verrouillé : sans cela, le routeWebSocket de la maquette le remplace et le test ne prouve rien.
const recordWebSockets = (page: Page) =>
  page.addInitScript(() => {
    const seen: string[] = [];
    (window as unknown as { __wsUrls: string[] }).__wsUrls = seen;
    const Substitute = function SubstituteWebSocket(url: string | URL) {
      seen.push(String(url));
      return { close: () => undefined };
    };
    Object.defineProperty(window, 'WebSocket', { value: Substitute, writable: false, configurable: false });
  });

test('tableau de bord : aucune connexion WebSocket, la cloche passe par l’API', async ({ page }) => {
  await recordWebSockets(page);
  const unmocked = await mockApi(page);
  const listRequest = page.waitForRequest((request) => /\/api\/v1\/notifications\/?(\?|$)/.test(request.url()));
  await signInAsTenantAdmin(page);
  await page.goto('dashboard');

  await expect(page.getByText('Résumé Des Workflows')).toBeVisible({ timeout: 10_000 });
  await expect(page.getByRole('heading', { name: ERROR_SCREEN_TITLE })).toHaveCount(0);
  await listRequest;
  const urls = await page.evaluate(() => (window as unknown as { __wsUrls: string[] }).__wsUrls);
  expect(urls).toEqual([]);
  expectAllMocked(unmocked);
});
