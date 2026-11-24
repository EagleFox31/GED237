// « Bibliothèque locale » sur API simulée : le chargement se termine toujours, même vide ou bloqué.
// Mode d'emploi : e2e/visual/README.md. Capture jointe au rapport, sans référence comparée.
import { expect, test, type Page } from '@playwright/test';
import { mockApi, signInAsTenantAdmin } from './api-mock';
import { expectAllMocked } from './screen-guard';

const SNAPSHOT = /\/api\/v1\/usage\/local-arrangement-snapshot(\?|$)/;
const EMPTY = 'Aucun rangement enregistré pour le moment.';
const LOADING = 'Chargement de la bibliothèque…';

async function prepare(page: Page) {
  const unmocked = await mockApi(page);
  // Déclarées après la maquette pour passer en premier : coque (badge, droits).
  await page.route(/\/api\/v1\/workflows\/pending$/, (route) => route.fulfill({ json: [] }));
  await page.route(/\/api\/v1\/authz\/me\/permissions(\?|$)/, (route) => route.fulfill({ json: {} }));
  await signInAsTenantAdmin(page);
  return unmocked;
}

test('bibliothèque vide : la page le dit au lieu de rester sur « Chargement »', async ({ page }, testInfo) => {
  const unmocked = await prepare(page);
  await page.route(SNAPSHOT, (route) => route.fulfill({ json: { snapshot: null } }));
  await page.goto('local-library');
  await expect(page.getByText(EMPTY)).toBeVisible();
  await expect(page.getByText(LOADING)).toHaveCount(0);
  await testInfo.attach('bibliotheque-vide.png', { body: await page.screenshot(), contentType: 'image/png' });
  expectAllMocked(unmocked);
});

test('autre onglet resté sur l’ancienne version : la page finit de charger', async ({ page, context }) => {
  const unmocked = await prepare(page);
  await page.route(SNAPSHOT, (route) => route.fulfill({ json: { snapshot: null } }));
  // Un onglet ouvert avant la mise à jour garde la base du navigateur en version 1 et bloque son passage en version 2.
  const oldTab = await context.newPage();
  await oldTab.goto('login');
  await oldTab.evaluate(
    () =>
      new Promise<void>((resolve, reject) => {
        const req = indexedDB.open('ged237_local_library', 1);
        req.onsuccess = () => {
          (window as unknown as { keep: IDBDatabase }).keep = req.result;
          resolve();
        };
        req.onerror = () => reject(req.error);
      }),
  );
  await page.goto('local-library');
  await expect(page.getByText(EMPTY)).toBeVisible({ timeout: 15_000 });
  await expect(page.getByText(LOADING)).toHaveCount(0);
  expectAllMocked(unmocked);
});

test('serveur sans réponse : la page finit de charger avec l’historique du navigateur', async ({ page }) => {
  const unmocked = await prepare(page);
  await page.route(SNAPSHOT, () => {
    // Jamais de réponse : simule un serveur ou un proxy qui ne rend pas la main.
  });
  await page.clock.install();
  await page.goto('local-library');
  await expect(page.getByText(LOADING)).toBeVisible();
  await page.clock.runFor(30_000);
  await expect(page.getByText(EMPTY)).toBeVisible();
  await expect(page.getByText(LOADING)).toHaveCount(0);
  expectAllMocked(unmocked);
});
