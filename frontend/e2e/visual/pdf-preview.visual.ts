// Aperçu PDF dans la fiche document, sur API simulée (Chromium).
// 1. Un vrai PDF s'affiche : le cadre n'est pas remplacé par la page « blocked by Chromium ».
// 2. Un fichier HTML servi pour un .pdf ne s'exécute pas : le cadre, sans sandbox, reçoit le type forcé.
import { expect, test, type Page } from '@playwright/test';
import type { Document, PendingWorkflowTask } from '../../types';
import { mockApi, signInAsTenantAdmin } from './api-mock';
import { expectAllMocked } from './screen-guard';

// Chromium complet, comme le navigateur des utilisateurs : le « headless shell » n'a pas de lecteur PDF.
test.use({ channel: 'chromium' });

const STAMP = '2026-01-15T09:00:00+00:00';
const DOC_ID = 'visual-pdf-1';
const TITLE = 'Rapport annuel';

/** PDF minimal valide d'une page (« PDF visible »), offsets de la table xref calculés. */
const minimalPdf = (): Buffer => {
  const text = 'BT /F1 24 Tf 40 100 Td (PDF visible) Tj ET';
  const objects = [
    '<</Type/Catalog/Pages 2 0 R>>',
    '<</Type/Pages/Kids[3 0 R]/Count 1>>',
    '<</Type/Page/Parent 2 0 R/MediaBox[0 0 300 200]/Contents 4 0 R/Resources<</Font<</F1 5 0 R>>>>>>',
    `<</Length ${text.length}>>\nstream\n${text}\nendstream`,
    '<</Type/Font/Subtype/Type1/BaseFont/Helvetica>>',
  ];
  let pdf = '%PDF-1.4\n';
  const offsets: number[] = [];
  objects.forEach((body, i) => {
    offsets.push(pdf.length);
    pdf += `${i + 1} 0 obj\n${body}\nendobj\n`;
  });
  const xref = pdf.length;
  pdf += `xref\n0 ${objects.length + 1}\n0000000000 65535 f \n`;
  pdf += offsets.map((o) => `${String(o).padStart(10, '0')} 00000 n \n`).join('');
  pdf += `trailer\n<</Size ${objects.length + 1}/Root 1 0 R>>\nstartxref\n${xref}\n%%EOF`;
  return Buffer.from(pdf, 'latin1');
};

const HOSTILE_HTML = '<!doctype html><script>window.top.__pdfPreviewPwned = true</script><p>pas un PDF</p>';

const task = {
  id: 'visual-pdf-step-1',
  document_id: DOC_ID,
  step_order: 1,
  label: 'Visa du chef de service',
  assigned_to: null,
  status: 'current',
  expected_action_type: 'visa',
  completed_at: null,
  comment: null,
  created_at: STAMP,
  document: { id: DOC_ID, title: TITLE, status: 'in_review', current_version_id: 'visual-pdf-version-1', created_at: STAMP },
} satisfies PendingWorkflowTask;

const document = {
  id: DOC_ID,
  title: TITLE,
  tenant_id: 'visual-tenant',
  org_unit_id: null,
  owner_id: 'visual-owner',
  file_path: 'visual/rapport.pdf',
  file_type: 'pdf',
  file_size: 512,
  mime_type: 'application/pdf',
  document_category_id: null,
  category_code: null,
  category_name: null,
  tags: [],
  status: 'in_review',
  current_version_number: '1',
  current_version_id: 'visual-pdf-version-1',
  created_at: STAMP,
  updated_at: STAMP,
} satisfies Document;

/** Ouvre la fiche du document depuis « Tâches & Validations » et rend le cadre de l'aperçu. */
const openPdfPreview = async (page: Page, content: { body: Buffer | string; contentType: string }) => {
  const unmocked = await mockApi(page);
  await page.route('**/api/v1/workflows/pending', (route) => route.fulfill({ json: [task] }));
  await page.route('**/api/v1/authz/me/permissions**', (route) => route.fulfill({ json: {} }));
  await page.route(`**/api/v1/documents/${DOC_ID}`, (route) => route.fulfill({ json: document }));
  await page.route(`**/api/v1/documents/${DOC_ID}/content**`, (route) => route.fulfill(content));
  await signInAsTenantAdmin(page);
  await page.goto('tasks');
  await page.getByRole('button', { name: 'Voir le document' }).click();
  const frame = page.getByRole('region', { name: 'Aperçu du document' }).locator('iframe');
  await expect(frame).toHaveCount(1);
  return { frame, unmocked };
};

/** URL du document chargé dans le cadre (« chrome-error:… » quand Chromium bloque le contenu). */
const frameUrl = async (page: Page) => {
  const handle = await page.getByRole('region', { name: 'Aperçu du document' }).locator('iframe').elementHandle();
  return (await handle?.contentFrame())?.url() ?? '';
};

test('un PDF s\'affiche dans l\'aperçu (cadre non bloqué par Chromium)', async ({ page }) => {
  const { frame, unmocked } = await openPdfPreview(page, { body: minimalPdf(), contentType: 'application/pdf' });
  await expect.poll(() => frameUrl(page), { timeout: 10_000 }).toMatch(/^(blob:|chrome-error:)/);
  // Laisse au lecteur le temps de remplacer le cadre s'il devait être bloqué.
  await page.waitForTimeout(1500);
  expect(await frameUrl(page)).toMatch(/^blob:/);
  await expect(frame).toBeVisible();
  await expect(frame).not.toHaveAttribute('sandbox');
  expectAllMocked(unmocked);
});

test('un fichier HTML servi pour un .pdf ne s\'exécute pas dans l\'aperçu', async ({ page }) => {
  const { frame, unmocked } = await openPdfPreview(page, { body: HOSTILE_HTML, contentType: 'text/html' });
  await expect(frame).not.toHaveAttribute('sandbox');
  await expect.poll(() => frameUrl(page), { timeout: 10_000 }).toMatch(/^blob:/);
  await page.waitForTimeout(1500);
  expect(await page.evaluate(() => (window as { __pdfPreviewPwned?: boolean }).__pdfPreviewPwned)).toBeUndefined();

  // Témoin : le même contenu avec son type HTML, dans un cadre sans sandbox, s'exécute bien.
  // La sonde détecte donc une exécution ; son absence plus haut vient du type forcé.
  await page.evaluate((html) => {
    const witness = window.document.createElement('iframe');
    witness.src = URL.createObjectURL(new Blob([html], { type: 'text/html' }));
    window.document.body.appendChild(witness);
  }, HOSTILE_HTML);
  await expect
    .poll(() => page.evaluate(() => (window as { __pdfPreviewPwned?: boolean }).__pdfPreviewPwned))
    .toBe(true);
  expectAllMocked(unmocked);
});
