// Cartes de « Tâches & Validations » (/tasks) sur API simulée : chaque carte montre la tuile de son document
// (icône + format, taille fixe), sans aucun appel par carte ; un clic sur la tuile ouvre la fiche avec l'aperçu.
import { expect, test } from '@playwright/test';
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

const TASKS = [
  taskFor(1, 'Photo du chantier', 'png'),
  taskFor(2, 'Rapport annuel', 'pdf'),
  taskFor(3, 'Compte rendu', 'docx'),
  taskFor(4, 'Pièce sans format', null),
];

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

// PNG 1×1 : l'aperçu image n'a besoin que d'un contenu lisible.
const PNG = Buffer.from(
  'iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAQAAAC1HAwCAAAAC0lEQVR42mNkYAAAAAYAAjCB0C8AAAAASUVORK5CYII=',
  'base64',
);

test('tâches : tuile du document sur chaque carte, aucun appel avant le clic, fiche au clic', async ({ page }) => {
  const unmocked = await mockApi(page);
  // Routes ajoutées après la maquette : Playwright essaie la plus récente d'abord.
  await page.route('**/api/v1/workflows/pending', (route) => route.fulfill({ json: TASKS }));
  await page.route('**/api/v1/authz/me/permissions**', (route) => route.fulfill({ json: {} }));
  await page.route('**/api/v1/documents/visual-doc-1', (route) => route.fulfill({ json: photo }));
  await page.route('**/api/v1/documents/visual-doc-1/content**', (route) =>
    route.fulfill({ body: PNG, contentType: 'image/png' }),
  );
  const documentCalls: string[] = [];
  page.on('request', (r) => {
    if (/\/api\/v1\/documents\/visual-doc-/.test(r.url())) documentCalls.push(r.url());
  });
  await signInAsTenantAdmin(page);
  await page.goto('tasks');

  const tiles = page.getByTestId('task-document-tile');
  await expect(tiles).toHaveCount(TASKS.length);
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
    // Taille fixe, quel que soit le format : la liste ne bouge pas.
    expect(await tile.boundingBox()).toMatchObject({ width: 64, height: 64 });
  }
  // Affichage de la liste : aucune lecture de document ni de contenu (chaque lecture de contenu est auditée).
  expect(documentCalls).toEqual([]);

  await page.getByRole('button', { name: 'Ouvrir le document Photo du chantier (Image)' }).click();
  const close = page.getByRole('button', { name: 'Quitter la fiche' });
  await expect(close).toBeVisible();
  const preview = page.getByRole('region', { name: 'Aperçu du document' });
  await expect(preview.getByRole('img', { name: /Photo du chantier/ })).toBeVisible();
  // Seul le document cliqué est lu.
  expect(documentCalls.every((url) => url.includes('/documents/visual-doc-1'))).toBe(true);
  expectAllMocked(unmocked);
});
