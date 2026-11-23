// « Ranger sur mon poste » sur petit écran (390×844) : les quatre étapes de l'assistant tiennent dans
// la largeur, et l'aperçu garde le nom de chaque dossier. Contrôles « soft » : les quatre captures sont jointes
// au rapport même si une étape déborde, puis le test échoue avec la liste des écarts.
// Mode d'emploi : e2e/visual/README.md.
import { expect, test, type Locator, type Page, type TestInfo } from '@playwright/test';
import type {
  LocalArrangementSnapshotEnvelope,
  LocalOrganizeEventResponse,
} from '../../services/resources/usage.api';
import { mockApi, signInAsTenantAdmin } from './api-mock';
import { expectAllMocked } from './screen-guard';

const FILES = ['facture electricite mai 2024.pdf', 'budget_2025.pdf', 'IMG_20250312_101523.pdf'];

const mockLocalIngestion = async (page: Page) => {
  const unmocked = await mockApi(page);
  // Routes propres à l'assistant (la coque est dans la maquette commune) : plan vide, surveillance arrêtée.
  await page.route(/\/api\/v1\/classification-rules\/(rules|domains|activities)(\?|$)/, (route) =>
    route.fulfill({ json: [] }),
  );
  await page.route(/\/api\/v1\/documents\/ingest-watch\/status(\?|$)/, (route) =>
    route.fulfill({ json: { enabled: false, interval_seconds: 0, last_run: null } }),
  );
  // Étape 4 : statistique d'usage et copie du dernier rangement sur le compte.
  const organizeEvent = {
    id: 'evt-1',
    tenant_id: null,
    user_id: null,
    file_count: FILES.length,
    folders_created: 0,
    files_unranged: 0,
    strategy: 'smart',
    mode: 'zip',
    created_at: '2026-01-01T00:00:00Z',
  } satisfies LocalOrganizeEventResponse;
  const noSnapshot = { snapshot: null } satisfies LocalArrangementSnapshotEnvelope;
  await page.route(/\/api\/v1\/usage\/local-organize(\?|$)/, (route) => route.fulfill({ json: organizeEvent }));
  await page.route(/\/api\/v1\/usage\/local-arrangement-snapshot(\?|$)/, (route) =>
    route.fulfill({ json: noSnapshot }),
  );
  return unmocked;
};

const openStep1 = async (page: Page) => {
  await signInAsTenantAdmin(page);
  await page.goto('ingestion');
  await page.getByRole('radio', { name: /Ranger sur mon poste/ }).click();
  await page.locator('input[type="file"][multiple]:not([webkitdirectory])').setInputFiles(
    FILES.map((name) => ({ name, mimeType: 'application/pdf', buffer: Buffer.from('%PDF-1.4') })),
  );
};

const openStep2 = async (page: Page) => {
  await page.getByRole('button', { name: 'Continuer vers la destination' }).click();
  // Chromium sait écrire dans un dossier : sans dossier choisi, l'étape reste bloquée. Le ZIP n'en demande pas.
  await page.getByRole('button', { name: /Télécharger un ZIP organisé/ }).click();
};

const openStep3 = async (page: Page) => {
  await page.getByRole('button', { name: /Voir l.aperçu du rangement/ }).click();
  await expect(page.getByRole('heading', { name: 'Arborescence proposée' })).toBeVisible();
};

const folderRows = (page: Page) => page.getByRole('listitem').filter({ hasText: /fichier\(s\) ·/ });
// Dans une ligne : icône puis chemin du dossier.
const folderName = (row: Locator) => row.locator(':scope > div > span').nth(1);

/** Aucune barre de défilement horizontale sur la page. */
const expectNoHorizontalScroll = async (page: Page) => {
  const overflow = await page.evaluate(() => document.documentElement.scrollWidth - window.innerWidth);
  expect.soft(overflow, 'défilement horizontal (px)').toBeLessThanOrEqual(0);
};

// Capture nommée dans le dossier du test (e2e-out/visual/results) et jointe au rapport.
const attachStep = async (page: Page, testInfo: TestInfo, name: string) => {
  const path = testInfo.outputPath(name);
  await page.screenshot({ path, fullPage: true });
  await testInfo.attach(name, { path, contentType: 'image/png' });
};

test.describe('petit écran 390×844', () => {
  test.use({ viewport: { width: 390, height: 844 } });

  test('les quatre étapes tiennent dans la largeur, l’aperçu garde le nom des dossiers', async ({ page }, testInfo) => {
    const unmocked = await mockLocalIngestion(page);

    await openStep1(page);
    await expectNoHorizontalScroll(page);
    await attachStep(page, testInfo, 'etape-1-390.png');

    await openStep2(page);
    await expectNoHorizontalScroll(page);
    await attachStep(page, testInfo, 'etape-2-390.png');

    await openStep3(page);
    await expectNoHorizontalScroll(page);
    // Le titre tient dans sa carte au lieu d'en déborder.
    const title = page.getByRole('heading', { name: 'Arborescence proposée' });
    const titleOverflow = await title.evaluate((el) => el.scrollWidth - el.clientWidth);
    expect.soft(titleOverflow, 'débordement du titre (px)').toBeLessThanOrEqual(0);
    // Chaque ligne montre le chemin entier : la fin du chemin (« Courriers/2026 ») distingue des dossiers
    // qui commencent pareil. Avant, il était coupé, voire réduit à rien par le compteur.
    const rows = folderRows(page);
    await expect(rows.first()).toBeVisible();
    for (const row of await rows.all()) {
      const name = folderName(row);
      const cut = await name.evaluate((el) => el.scrollWidth - el.clientWidth);
      expect.soft(cut, `nom tronqué « ${await name.innerText()} » (px masqués)`).toBeLessThanOrEqual(0);
    }
    await attachStep(page, testInfo, 'etape-3-390.png');

    await page.getByRole('button', { name: 'Télécharger le ZIP organisé' }).click();
    await expect(page.getByText('ZIP organisé téléchargé')).toBeVisible();
    await expectNoHorizontalScroll(page);
    await attachStep(page, testInfo, 'etape-4-390.png');
    expectAllMocked(unmocked);
  });
});

test('grand écran : l’aperçu garde nom et compteur sur une même ligne', async ({ page }, testInfo) => {
  await page.setViewportSize({ width: 1440, height: 900 });
  const unmocked = await mockLocalIngestion(page);
  await openStep1(page);
  await openStep2(page);
  await openStep3(page);

  const row = folderRows(page).first();
  const name = await folderName(row).boundingBox();
  const counter = await row.getByText(/fichier\(s\) ·/).boundingBox();
  expect(name && counter, 'nom et compteur affichés').toBeTruthy();
  // Même ligne : les deux centres verticaux coïncident à quelques pixels près.
  expect(Math.abs((name!.y + name!.height / 2) - (counter!.y + counter!.height / 2))).toBeLessThan(4);
  await attachStep(page, testInfo, 'etape-3-1440.png');
  expectAllMocked(unmocked);
});
