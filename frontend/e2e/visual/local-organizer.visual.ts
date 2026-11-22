// « Ranger sur mon poste » sur API simulée : le choix « Classement intelligent » finit de charger.
// Mode d'emploi : e2e/visual/README.md. Capture jointe au rapport, sans référence comparée.
import { expect, test } from '@playwright/test';
import { mockApi, signInAsTenantAdmin } from './api-mock';
import { expectAllMocked } from './screen-guard';

test('classement intelligent : le chargement se termine', async ({ page }, testInfo) => {
  const unmocked = await mockApi(page);
  // Déclarées après la maquette pour passer en premier : coque (badge, droits) et plan de classement vide.
  await page.route(/\/api\/v1\/workflows\/pending$/, (route) => route.fulfill({ json: [] }));
  await page.route(/\/api\/v1\/authz\/me\/permissions(\?|$)/, (route) => route.fulfill({ json: {} }));
  await page.route(/\/api\/v1\/classification-rules\/(rules|domains|activities)(\?|$)/, (route) =>
    route.fulfill({ json: [] }),
  );
  // Écran d'import : état de la surveillance de dossier, désactivée ici.
  await page.route(/\/api\/v1\/documents\/ingest-watch\/status(\?|$)/, (route) =>
    route.fulfill({ json: { enabled: false, interval_seconds: 0, last_run: null } }),
  );
  await signInAsTenantAdmin(page);
  await page.goto('ingestion');

  await page.getByRole('radio', { name: /Ranger sur mon poste/ }).click();
  // Le champ « dossier » reçoit aussi `multiple` : on vise celui des fichiers.
  await page.locator('input[type="file"][multiple]:not([webkitdirectory])').setInputFiles({
    name: 'facture ENEO mai 2024.pdf',
    mimeType: 'application/pdf',
    buffer: Buffer.from('%PDF-1.4'),
  });
  await page.getByRole('button', { name: 'Continuer vers la destination' }).click();

  const smart = page.getByRole('button', { name: /Classement intelligent/ });
  await expect(smart).toBeVisible();
  // Sans règle ni plan, la carte le dit ; avant le correctif elle restait sur « Chargement… ».
  await expect(smart.getByText('Pas de règle : plan ou nom du fichier.')).toBeVisible();
  await expect(smart.getByText('Chargement…')).toHaveCount(0);
  await testInfo.attach('classement-intelligent.png', { body: await page.screenshot(), contentType: 'image/png' });
  expectAllMocked(unmocked);
});
