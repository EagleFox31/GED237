// Garde par droit (RequirePermission, frontend/App.tsx) sur API simulée : c'est la réponse du serveur
// qui décide, pas le profil. Même profil tenant_admin dans les deux cas, seul le droit change.
import { expect, test } from '@playwright/test';
import { mockApi, signInAsTenantAdmin } from './api-mock';
import { expectAllMocked } from './screen-guard';

const REVIEWS_API = /\/api\/v1\/classification-reviews(\/|\?|$)/;
const DENIED = 'Accès réservé aux administrateurs.';

test('revue de classement sans le droit : retour à l’accueil, aucun appel à la revue', async ({ page }) => {
  const unmocked = await mockApi(page);
  // Explicites ici : le test ne dépend pas de l'état de la maquette commune pour ces deux routes.
  await page.route('**/api/v1/authz/me/permissions**', (route) => route.fulfill({ json: {} }));
  await page.route('**/api/v1/workflows/pending', (route) => route.fulfill({ json: [] }));
  const reviewCalls: string[] = [];
  page.on('request', (r) => {
    if (REVIEWS_API.test(r.url())) reviewCalls.push(r.url());
  });
  await signInAsTenantAdmin(page);
  // Aucun droit accordé : classification_reviews:read vaut false.
  const permissionChecked = page.waitForResponse((r) => r.url().includes('/authz/me/permissions'));
  await page.goto('classification-reviews');
  await permissionChecked;

  await expect(page).toHaveURL(/\/dashboard$/);
  await expect(page.getByText(DENIED)).toBeVisible();
  await expect(page.getByRole('heading', { name: 'Revue de classement' })).toHaveCount(0);
  // L'accueil chargé prouve que la page est stable : un appel tardif à la revue serait relevé.
  await expect(page.getByRole('heading', { name: "Vue D'Ensemble" })).toBeVisible();
  expect(reviewCalls).toEqual([]);
  expectAllMocked(unmocked);
});

test('revue de classement avec le droit : la page est montée', async ({ page }) => {
  await mockApi(page);
  // Route ajoutée après la maquette : Playwright essaie la plus récente d'abord.
  await page.route('**/api/v1/authz/me/permissions**', (route) =>
    route.fulfill({ json: { 'classification_reviews:read': true } }),
  );
  await signInAsTenantAdmin(page);
  const reviewsCall = page.waitForRequest((r) => REVIEWS_API.test(r.url()));
  await page.goto('classification-reviews');
  await reviewsCall;

  await expect(page).toHaveURL(/\/classification-reviews$/);
  await expect(page.getByRole('heading', { name: 'Revue de classement' })).toBeVisible();
  await expect(page.getByText(DENIED)).toHaveCount(0);
});
