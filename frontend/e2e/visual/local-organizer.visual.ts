// « Ranger sur mon poste » sur API simulée : le choix « Classement intelligent » finit de charger.
// Mode d'emploi : e2e/visual/README.md. Capture jointe au rapport, sans référence comparée.
import { expect, test, type Page } from '@playwright/test';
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

// Recette #568 : l'aperçu signale les copies probables, et ne dit rien quand il n'y en a pas.
const openLocalPreview = async (page: Page, names: string[]) => {
  const unmocked = await mockApi(page);
  await page.route(/\/api\/v1\/workflows\/pending$/, (route) => route.fulfill({ json: [] }));
  await page.route(/\/api\/v1\/authz\/me\/permissions(\?|$)/, (route) => route.fulfill({ json: {} }));
  await page.route(/\/api\/v1\/classification-rules\/(rules|domains|activities)(\?|$)/, (route) =>
    route.fulfill({ json: [] }),
  );
  await page.route(/\/api\/v1\/documents\/ingest-watch\/status(\?|$)/, (route) =>
    route.fulfill({ json: { enabled: false, interval_seconds: 0, last_run: null } }),
  );
  await signInAsTenantAdmin(page);
  await page.goto('ingestion');
  await page.getByRole('radio', { name: /Ranger sur mon poste/ }).click();
  await page.locator('input[type="file"][multiple]:not([webkitdirectory])').setInputFiles(
    names.map((name) => ({ name, mimeType: 'application/pdf', buffer: Buffer.from('%PDF-1.4') })),
  );
  await page.getByRole('button', { name: 'Continuer vers la destination' }).click();
  // Chromium sait écrire dans un dossier : sans dossier choisi, l'étape reste bloquée. Le ZIP n'en demande pas.
  await page.getByRole('button', { name: /Télécharger un ZIP organisé/ }).click();
  await page.getByRole('button', { name: /Voir l.aperçu du rangement/ }).click();
  await expect(page.getByText('Arborescence proposée')).toBeVisible();
  return unmocked;
};

test('aperçu : copies probables signalées, liste au survol', async ({ page }, testInfo) => {
  const unmocked = await openLocalPreview(page, [
    'facture_2025_03.pdf',
    'facture_2025_03 (1).pdf',
    'Copie de facture_2025_03.pdf',
  ]);
  const notice = page.getByTestId('local-probable-copies');
  await expect(notice).toHaveText(
    /2 fichiers semblent être des copies d'un autre fichier \(même nom, même taille\)\. Ils seront quand même copiés\./,
  );
  await notice.focus();
  const tooltip = page.getByRole('tooltip').filter({ hasText: 'Copies probables' });
  await expect(tooltip).toBeVisible();
  await expect(tooltip).toContainText('facture_2025_03 (1).pdf');
  await expect(tooltip).toContainText('Copie de facture_2025_03.pdf');
  await testInfo.attach('apercu-copies.png', { body: await page.screenshot(), contentType: 'image/png' });
  expectAllMocked(unmocked);
});

test('aperçu : aucune copie, aucun avertissement', async ({ page }) => {
  const unmocked = await openLocalPreview(page, ['facture_2025_03.pdf', 'budget_2025.pdf']);
  await expect(page.getByTestId('local-probable-copies')).toHaveCount(0);
  expectAllMocked(unmocked);
});
