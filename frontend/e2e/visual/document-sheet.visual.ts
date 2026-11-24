// Fiche document ouverte depuis « Tâches & Validations » (« Voir le document ») sur API simulée.
// Elle couvre tout l'écran, même ouverte depuis une carte `.glass` (backdrop-filter), et montre l'aperçu.
import { expect, test } from '@playwright/test';
import type { Document, PendingWorkflowTask } from '../../types';
import { mockApi, signInAsTenantAdmin } from './api-mock';
import { expectAllMocked } from './screen-guard';

const STAMP = '2026-01-15T09:00:00+00:00';
const DOC_ID = 'visual-doc-1';
const TITLE = 'Note de service';

const task = {
  id: 'visual-step-1',
  document_id: DOC_ID,
  step_order: 1,
  label: 'Visa du chef de service',
  assigned_to: null,
  status: 'current',
  expected_action_type: 'visa',
  completed_at: null,
  comment: null,
  created_at: STAMP,
  document: { id: DOC_ID, title: TITLE, status: 'in_review', current_version_id: 'visual-version-1', created_at: STAMP },
} satisfies PendingWorkflowTask;

const document = {
  id: DOC_ID,
  title: TITLE,
  tenant_id: 'visual-tenant',
  org_unit_id: null,
  owner_id: 'visual-owner',
  file_path: 'visual/note.png',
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

test('« Voir le document » : fiche plein écran, aperçu affiché', async ({ page }) => {
  const unmocked = await mockApi(page);
  // Routes ajoutées après la maquette : Playwright essaie la plus récente d'abord.
  await page.route('**/api/v1/workflows/pending', (route) => route.fulfill({ json: [task] }));
  await page.route('**/api/v1/authz/me/permissions**', (route) => route.fulfill({ json: {} }));
  await page.route(`**/api/v1/documents/${DOC_ID}`, (route) => route.fulfill({ json: document }));
  await page.route(`**/api/v1/documents/${DOC_ID}/content**`, (route) =>
    route.fulfill({ body: PNG, contentType: 'image/png' }),
  );
  await signInAsTenantAdmin(page);
  await page.goto('tasks');

  await page.getByRole('button', { name: 'Voir le document' }).click();
  const close = page.getByRole('button', { name: 'Quitter la fiche' });
  await expect(close).toBeVisible();

  // Fiche hors de la carte : son fond couvre toute la fenêtre et l'en-tête est à l'écran.
  const viewport = page.viewportSize()!;
  const overlay = page.locator('body > .fixed.inset-0').filter({ has: close });
  await expect(overlay).toHaveCount(1);
  // Attendu par sondage : l'animation d'ouverture (zoom) réduit la boîte pendant 300 ms.
  await expect.poll(() => overlay.boundingBox()).toEqual({ x: 0, y: 0, width: viewport.width, height: viewport.height });
  await expect(page.getByRole('heading', { level: 2, name: TITLE })).toBeInViewport();
  await expect(close).toBeInViewport();

  // Aperçu du fichier à côté des métadonnées.
  const preview = page.getByRole('region', { name: 'Aperçu du document' });
  await expect(preview.getByRole('img', { name: /Note de service/ })).toBeVisible();
  await expect(page.getByText('Métadonnées Officielles')).toBeVisible();
  expectAllMocked(unmocked);
});
