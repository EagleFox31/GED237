// Cartes de « Tâches & Validations » (/tasks) sur API simulée : chaque carte montre la tuile de son document
// (taille fixe). Images et PDF demandent la vignette du serveur (GET /documents/{id}/thumbnail, sans audit de
// consultation) quand la carte devient visible ; sinon, ou en cas de 404, icône et format. Jamais de /content
// avant le clic ; le clic ouvre la fiche avec l'aperçu.
import { expect, test, type Page } from '@playwright/test';
import type { Document, PendingWorkflowTask } from '../../types';
import { mockApi, signInAsTenantAdmin } from './api-mock';
import { expectAllMocked } from './screen-guard';

const STAMP = '2026-01-15T09:00:00+00:00';

const taskFor = (n: number, title: string, fileType: string | null) =>
  ({
    id: `visual-step-${n}`,
    document_id: `visual-doc-${n}`,
    step_order: 1,
    label: `Visa ${n}`,
    assigned_to: null,
    status: 'current',
    expected_action_type: 'visa',
    completed_at: null,
    comment: null,
    created_at: STAMP,
    document: {
      id: `visual-doc-${n}`,
      title,
      status: 'in_review',
      file_type: fileType,
      current_version_id: `visual-version-${n}`,
      created_at: STAMP,
    },
  }) satisfies PendingWorkflowTask;

const photo = {
  id: 'visual-doc-1',
  title: 'Photo du chantier',
  tenant_id: 'visual-tenant',
  org_unit_id: null,
  owner_id: 'visual-owner',
  file_path: 'visual/photo.png',
  file_type: 'png',
  file_size: 68,
  mime_type: 'image/png',
  document_category_id: null,
  category_code: null,
  category_name: null,
  tags: [],
  status: 'in_review',
  current_version_number: '1',
  current_version_id: 'visual-version-1',
  created_at: STAMP,
  updated_at: STAMP,
} satisfies Document;

// PNG 1×1 : l'aperçu et la vignette n'ont besoin que d'un contenu lisible.
const PNG = Buffer.from(
  'iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAQAAAC1HAwCAAAAC0lEQVR42mNkYAAAAAYAAjCB0C8AAAAASUVORK5CYII=',
  'base64',
);

const THUMBNAIL = /\/api\/v1\/documents\/(visual-doc-\d+)\/thumbnail$/;
const CONTENT = /\/api\/v1\/documents\/visual-doc-\d+\/content/;

/** Maquette commune : `withThumbnail` dit quels documents ont une vignette (les autres : 404 THUMBNAIL_UNAVAILABLE). */
async function mockTasks(page: Page, tasks: PendingWorkflowTask[], withThumbnail: Set<string>) {
  const unmocked = await mockApi(page);
  const thumbnailCalls: string[] = [];
  const contentCalls: string[] = [];
  // Routes ajoutées après la maquette : Playwright essaie la plus récente d'abord.
  await page.route('**/api/v1/workflows/pending', (route) => route.fulfill({ json: tasks }));
  await page.route('**/api/v1/authz/me/permissions**', (route) => route.fulfill({ json: {} }));
  await page.route('**/api/v1/documents/visual-doc-1', (route) => route.fulfill({ json: photo }));
  await page.route('**/api/v1/documents/visual-doc-1/content**', (route) =>
    route.fulfill({ body: PNG, contentType: 'image/png' }),
  );
  await page.route(THUMBNAIL, (route) => {
    const id = THUMBNAIL.exec(route.request().url())![1]!;
    thumbnailCalls.push(id);
    return withThumbnail.has(id)
      ? route.fulfill({ body: PNG, contentType: 'image/webp' })
      : route.fulfill({ status: 404, json: { detail: { code: 'THUMBNAIL_UNAVAILABLE' } } });
  });
  page.on('request', (r) => {
    if (CONTENT.test(r.url())) contentCalls.push(r.url());
  });
  await signInAsTenantAdmin(page);
  return { unmocked, thumbnailCalls, contentCalls };
}

const errorToasts = (page: Page) => page.locator('.fixed.bottom-4.right-4 [role="status"]');

test('tâches : vignette ou tuile sur chaque carte, 404 silencieux, aucun /content avant le clic', async ({ page }) => {
  const tasks = [
    taskFor(1, 'Photo du chantier', 'png'),
    taskFor(2, 'Rapport annuel', 'pdf'),
    taskFor(3, 'Compte rendu', 'docx'),
    taskFor(4, 'Pièce sans format', null),
  ];
  const { unmocked, thumbnailCalls, contentCalls } = await mockTasks(page, tasks, new Set(['visual-doc-1']));
  const pdfAnswered = page.waitForResponse((r) => r.url().endsWith('/documents/visual-doc-2/thumbnail'));
  await page.goto('tasks');

  const tiles = page.getByTestId('task-document-tile');
  await expect(tiles).toHaveCount(tasks.length);
  // Image avec vignette : l'image du serveur, titre en texte alternatif.
  await expect(tiles.nth(0).getByAltText('Photo du chantier', { exact: true })).toBeVisible();
  // PDF sans vignette (404) : tuile de format, aucun message d'erreur global.
  await pdfAnswered;
  await expect(tiles.nth(1)).toContainText('PDF');
  await expect(tiles.nth(1).locator('img')).toHaveCount(0);
  await expect(errorToasts(page)).toHaveCount(0);

  const expected = [
    ['Photo du chantier', 'Image'],
    ['Rapport annuel', 'PDF'],
    ['Compte rendu', 'Word'],
    ['Pièce sans format', 'Fichier'],
  ] as const;
  for (const [i, [title, format]] of expected.entries()) {
    const tile = tiles.nth(i);
    await expect(tile).toHaveAccessibleName(`Ouvrir le document ${title} (${format})`);
    await expect(tile).toContainText(format);
    // Taille fixe, avec ou sans vignette : la liste ne bouge pas.
    expect(await tile.boundingBox()).toMatchObject({ width: 64, height: 64 });
  }
  // Vignette demandée seulement pour les formats qui en ont une ; jamais le contenu (audité) depuis la liste.
  expect([...thumbnailCalls].sort()).toEqual(['visual-doc-1', 'visual-doc-2']);
  expect(contentCalls).toEqual([]);

  await tiles.nth(0).click();
  await expect(page.getByRole('button', { name: 'Quitter la fiche' })).toBeVisible();
  const preview = page.getByRole('region', { name: 'Aperçu du document' });
  await expect(preview.getByRole('img', { name: /Photo du chantier/ })).toBeVisible();
  expectAllMocked(unmocked);
});

test('tâches : vignettes demandées au fil du défilement, pas toutes à l’ouverture', async ({ page }) => {
  const tasks = Array.from({ length: 30 }, (_, i) => taskFor(i + 1, `Pièce ${i + 1}`, 'pdf'));
  const ids = new Set(tasks.map((t) => t.document_id));
  const { unmocked, thumbnailCalls } = await mockTasks(page, tasks, ids);
  await page.goto('tasks');

  const tiles = page.getByTestId('task-document-tile');
  await expect(tiles).toHaveCount(tasks.length);
  await expect(tiles.first().getByAltText('Pièce 1', { exact: true })).toBeVisible();
  // Seules les cartes à l'écran (et juste en dessous) ont demandé leur vignette.
  expect(thumbnailCalls.length).toBeGreaterThan(0);
  expect(thumbnailCalls.length).toBeLessThan(tasks.length);
  expect(thumbnailCalls).not.toContain('visual-doc-30');

  await tiles.last().scrollIntoViewIfNeeded();
  await expect(tiles.last().getByAltText('Pièce 30', { exact: true })).toBeVisible();
  // Une seule demande par document, même après défilement.
  expect(new Set(thumbnailCalls).size).toBe(thumbnailCalls.length);
  expectAllMocked(unmocked);
});
