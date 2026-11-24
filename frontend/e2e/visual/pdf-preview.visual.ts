// Aperçu PDF dans la fiche document, sur API simulée.
// 1. Un vrai PDF est dessiné par pdf.js (canvas), sans cadre ni lecteur du navigateur, worker servi en local.
// 2. Un fichier HTML servi pour un .pdf ne s'exécute pas : message court et bouton « Télécharger ».
import { expect, test, type Page } from '@playwright/test';
import type { Document, PendingWorkflowTask } from '../../types';
import { mockApi, signInAsTenantAdmin } from './api-mock';
import { expectAllMocked } from './screen-guard';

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

/** Ouvre la fiche du document depuis « Tâches & Validations » ; relève les origines contactées et le worker pdf.js. */
const openPdfPreview = async (page: Page, content: { body: Buffer | string; contentType: string }) => {
  const unmocked = await mockApi(page);
  const origins = new Set<string>();
  const workers: string[] = [];
  page.on('request', (request) => {
    const url = new URL(request.url());
    if (/^https?:$/.test(url.protocol)) origins.add(url.origin);
    if (/pdf\.worker/.test(url.pathname)) workers.push(url.href);
  });
  await page.route('**/api/v1/workflows/pending', (route) => route.fulfill({ json: [task] }));
  await page.route('**/api/v1/authz/me/permissions**', (route) => route.fulfill({ json: {} }));
  await page.route(`**/api/v1/documents/${DOC_ID}`, (route) => route.fulfill({ json: document }));
  await page.route(`**/api/v1/documents/${DOC_ID}/content**`, (route) => route.fulfill(content));
  await signInAsTenantAdmin(page);
  await page.goto('tasks');
  await page.getByRole('button', { name: 'Voir le document' }).click();
  const preview = page.getByRole('region', { name: 'Aperçu du document' });
  await expect(preview).toBeVisible();
  return { preview, unmocked, origins, workers };
};

test('un PDF est dessiné par pdf.js, sans cadre ni lecteur du navigateur', async ({ page }, testInfo) => {
  const { preview, unmocked, origins, workers } = await openPdfPreview(page, { body: minimalPdf(), contentType: 'application/pdf' });
  const pages = preview.getByTestId('pdf-page');
  await expect(pages).toHaveCount(1);
  await expect(pages.first()).toHaveAccessibleName('Page 1 sur 1');
  // Le canvas contient des pixels sombres (le texte « PDF visible ») : la page est réellement dessinée.
  await expect.poll(() => pages.first().locator('canvas').evaluate((canvas: HTMLCanvasElement) => {
    const ctx = canvas.getContext('2d');
    if (!ctx || canvas.width === 0) return 0;
    const { data } = ctx.getImageData(0, 0, canvas.width, canvas.height);
    let dark = 0;
    for (let i = 0; i < data.length; i += 4) if ((data[i] ?? 255) < 128 && (data[i + 3] ?? 0) > 0) dark += 1;
    return dark;
  }), { timeout: 15_000 }).toBeGreaterThan(50);
  await expect(preview.locator('iframe, embed, object')).toHaveCount(0);
  expect(workers.length).toBeGreaterThan(0);
  // Une seule origine : l'application. Ni CDN pour pdf.js, ni requête externe.
  expect([...origins]).toHaveLength(1);

  const path = testInfo.outputPath('apercu-pdf.png');
  await preview.screenshot({ path });
  await testInfo.attach('apercu-pdf.png', { path, contentType: 'image/png' });
  expectAllMocked(unmocked);
});

test('un fichier HTML servi pour un .pdf ne s\'exécute pas : message court et « Télécharger »', async ({ page }) => {
  const { preview, unmocked, origins } = await openPdfPreview(page, { body: HOSTILE_HTML, contentType: 'text/html' });
  await expect(preview.getByText('Impossible d’afficher ce PDF.')).toBeVisible({ timeout: 15_000 });
  await expect(preview.getByRole('button', { name: 'Télécharger' })).toBeVisible();
  await expect(preview.locator('iframe, embed, object')).toHaveCount(0);
  expect(await page.evaluate(() => (window as { __pdfPreviewPwned?: boolean }).__pdfPreviewPwned)).toBeUndefined();
  // Une seule origine : l'application. Ni CDN pour pdf.js, ni requête externe.
  expect([...origins]).toHaveLength(1);
  expectAllMocked(unmocked);
});
