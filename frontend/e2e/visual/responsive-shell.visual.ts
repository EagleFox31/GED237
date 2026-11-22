// Coque de l'application (en-tête, zone principale, menu) à 390, 768 et 1440 px, sur API simulée.
// Mode d'emploi : e2e/visual/README.md. Captures jointes au rapport, sans référence comparée.
import { expect, test, type Page } from '@playwright/test';
import { mockApi, signInAsTenantAdmin } from './api-mock';
import { expectAllMocked } from './screen-guard';

/** Largeur du menu latéral (`w-72`). */
const SIDEBAR = 288;

async function shell(page: Page) {
  return page.evaluate(() => {
    const box = (sel: string) => {
      const el = document.querySelector(sel);
      if (!el) return null;
      const r = el.getBoundingClientRect();
      return { left: Math.round(r.left), right: Math.round(r.right), width: Math.round(r.width) };
    };
    const burger = document.querySelector('button[aria-label="Ouvrir le menu"]');
    return {
      main: box('main'),
      header: box('header'),
      search: box('header input[type="text"]'),
      avatar: box('header [aria-haspopup="menu"]'),
      sidebar: box('#app-sidebar'),
      burgerShown: !!burger && getComputedStyle(burger).display !== 'none',
    };
  });
}

async function openDashboard(page: Page, width: number) {
  await page.setViewportSize({ width, height: 900 });
  const unmocked = await mockApi(page);
  // Appels de la coque (badge des tâches du menu, droits du menu) : réponses vides, déclarées après la maquette pour passer en premier.
  await page.route(/\/api\/v1\/workflows\/pending$/, (route) => route.fulfill({ json: [] }));
  await page.route(/\/api\/v1\/authz\/me\/permissions(\?|$)/, (route) => route.fulfill({ json: {} }));
  await page.clock.setFixedTime(new Date('2026-01-15T10:00:00+01:00'));
  await signInAsTenantAdmin(page);
  await page.goto('dashboard');
  await page.getByText('Résumé Des Workflows').waitFor();
  return unmocked;
}

for (const width of [390, 768] as const) {
  test(`écran étroit ${width} px : tout l'en-tête est visible, le menu se replie`, async ({ page }, testInfo) => {
    const unmocked = await openDashboard(page, width);
    const m = await shell(page);
    await testInfo.attach(`coque-${width}.png`, { body: await page.screenshot(), contentType: 'image/png' });

    expect(m.main?.width, 'zone principale').toBeLessThanOrEqual(width);
    expect(m.header?.right, 'en-tête').toBeLessThanOrEqual(width);
    expect(m.avatar?.right, 'avatar du profil').toBeLessThanOrEqual(width);
    expect(m.burgerShown, 'bouton du menu').toBe(true);
    expect(m.sidebar?.right ?? 0, 'menu replié au chargement').toBeLessThanOrEqual(1);

    await page.getByRole('button', { name: 'Ouvrir le menu' }).click();
    await expect.poll(async () => (await shell(page)).sidebar?.left, { message: 'menu ouvert' }).toBe(0);
    await page.getByTestId('sidebar-overlay').click({ position: { x: width - 10, y: 450 } });
    await expect.poll(async () => (await shell(page)).sidebar?.right ?? 0, { message: 'menu refermé' }).toBeLessThanOrEqual(1);

    await page.locator('header [aria-haspopup="menu"]').click();
    await expect(page.getByRole('menu')).toBeVisible();
    expectAllMocked(unmocked);
  });
}

test('écran étroit 390 px : « Valider » et « Rejeter » restent atteignables', async ({ page }, testInfo) => {
  const unmocked = await openDashboard(page, 390);
  const task = {
    id: 'step-1',
    document_id: 'doc-1',
    step_order: 1,
    label: 'Visa du chef de service',
    assigned_to: null,
    status: 'current',
    expected_action_type: 'visa',
    completed_at: null,
    comment: null,
    created_at: '2026-01-15T09:00:00+01:00',
    document: { id: 'doc-1', title: 'Note de service relative au budget 2026' },
  };
  // Déclarée en dernier : remplace la liste vide d'`openDashboard`.
  await page.route(/\/api\/v1\/workflows\/pending$/, (route) => route.fulfill({ json: [task] }));
  await page.goto('tasks');
  const accept = page.getByRole('button', { name: 'Valider', exact: true });
  const reject = page.getByRole('button', { name: 'Rejeter', exact: true });
  await reject.waitFor();
  await testInfo.attach('taches-390.png', { body: await page.screenshot({ fullPage: true }), contentType: 'image/png' });

  for (const [name, button] of [['Valider', accept], ['Rejeter', reject]] as const) {
    const box = await button.boundingBox();
    expect(box?.x ?? -1, `${name} : bord gauche`).toBeGreaterThanOrEqual(0);
    expect((box?.x ?? 0) + (box?.width ?? 0), `${name} : bord droit`).toBeLessThanOrEqual(390);
  }
  expectAllMocked(unmocked);
});

test('ordinateur 1440 px : menu fixe, en-tête inchangé', async ({ page }, testInfo) => {
  const unmocked = await openDashboard(page, 1440);
  const m = await shell(page);
  await testInfo.attach('coque-1440.png', { body: await page.screenshot(), contentType: 'image/png' });

  expect(m.burgerShown, 'bouton du menu').toBe(false);
  expect(m.sidebar, 'menu fixe').toEqual({ left: 0, right: SIDEBAR, width: SIDEBAR });
  expect(m.main, 'zone principale').toEqual({ left: SIDEBAR, right: 1440, width: 1440 - SIDEBAR });
  // Mesures de la coque avant le correctif (release 04451acd) : la recherche garde sa largeur, l'avatar sa place.
  expect(m.search?.width, 'recherche').toBe(400);
  expect(m.avatar?.right, 'avatar du profil').toBe(1407);
  expectAllMocked(unmocked);
});
