// Aperçu PDF dans la fiche document, sur API simulée.
// 1. Un vrai PDF est dessiné par pdf.js (canvas), sans cadre ni lecteur du navigateur, worker servi en local.
// 2. Scan JPEG 2000, coches ZapfDingbats, texte japonais : décodeur, police et table de caractères
//    servis par l'application (jamais la page d'accueil renvoyée par défaut), aucune autre origine.
// 3. Un fichier HTML servi pour un .pdf ne s'exécute pas : message court et bouton « Télécharger ».
import { expect, test, type Locator, type Page } from '@playwright/test';
import { readFileSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';
import type { Document, PendingWorkflowTask } from '../../types';
import { mockApi, signInAsTenantAdmin } from './api-mock';
import { expectAllMocked } from './screen-guard';

const STAMP = '2026-01-15T09:00:00+00:00';
const DOC_ID = 'visual-pdf-1';
const TITLE = 'Rapport annuel';

/** Flux PDF : dictionnaire et octets (texte ou image binaire). */
const stream = (dict: string, data: string | Buffer): Buffer[] => {
  const bytes = typeof data === 'string' ? Buffer.from(data, 'latin1') : data;
  return [Buffer.from(`<<${dict}/Length ${bytes.length}>>\nstream\n`, 'latin1'), bytes, Buffer.from('\nendstream', 'latin1')];
};

/** PDF d'une page : objets numérotés à partir de 4 (1 catalogue, 2 pages, 3 page), table xref calculée. */
const onePagePdf = (page: { size: [number, number]; resources: string; content: string }, extra: Array<string | Buffer[]> = []): Buffer => {
  const objects: Array<string | Buffer[]> = [
    '<</Type/Catalog/Pages 2 0 R>>',
    '<</Type/Pages/Kids[3 0 R]/Count 1>>',
    `<</Type/Page/Parent 2 0 R/MediaBox[0 0 ${page.size.join(' ')}]/Contents 4 0 R/Resources<<${page.resources}>>>>`,
    stream('', page.content),
    ...extra,
  ];
  const parts: Buffer[] = [Buffer.from('%PDF-1.7\n', 'latin1')];
  let length = parts[0]?.length ?? 0;
  const offsets: number[] = [];
  const push = (chunk: Buffer) => {
    parts.push(chunk);
    length += chunk.length;
  };
  objects.forEach((body, i) => {
    offsets.push(length);
    push(Buffer.from(`${i + 1} 0 obj\n`, 'latin1'));
    (typeof body === 'string' ? [Buffer.from(body, 'latin1')] : body).forEach(push);
    push(Buffer.from('\nendobj\n', 'latin1'));
  });
  const xref = length;
  push(Buffer.from(
    `xref\n0 ${objects.length + 1}\n0000000000 65535 f \n${
      offsets.map((o) => `${String(o).padStart(10, '0')} 00000 n \n`).join('')
    }trailer\n<</Size ${objects.length + 1}/Root 1 0 R>>\nstartxref\n${xref}\n%%EOF`,
    'latin1',
  ));
  return Buffer.concat(parts);
};

/** Texte en Helvetica non incluse (« PDF visible ») : police système du navigateur. */
const minimalPdf = (): Buffer => onePagePdf(
  { size: [300, 200], resources: '/Font<</F1 5 0 R>>', content: 'BT /F1 24 Tf 40 100 Td (PDF visible) Tj ET' },
  ['<</Type/Font/Subtype/Type1/BaseFont/Helvetica>>'],
);

/** Page A4 scannée : une image JPEG 2000 en pleine page (fixtures/scan-synthetique.py, aucune donnée réelle). */
const scannedPdf = (): Buffer => onePagePdf(
  { size: [595, 842], resources: '/XObject<</Im1 5 0 R>>', content: 'q 595 0 0 842 0 0 cm /Im1 Do Q' },
  [stream(
    '/Type/XObject/Subtype/Image/Width 620/Height 877/ColorSpace/DeviceGray/BitsPerComponent 8/Filter/JPXDecode',
    readFileSync(join(dirname(fileURLToPath(import.meta.url)), 'fixtures', 'scan-synthetique.jp2')),
  )],
);

/** Coches en ZapfDingbats non incluse : police standard que seul pdf.js fournit (fréquente dans les formulaires). */
const dingbatsPdf = (): Buffer => onePagePdf(
  { size: [300, 200], resources: '/Font<</F1 5 0 R>>', content: 'BT /F1 48 Tf 40 80 Td (4444) Tj ET' },
  ['<</Type/Font/Subtype/Type1/BaseFont/ZapfDingbats>>'],
);

/** Texte japonais en police non incluse : pdf.js a besoin de la table de caractères UniJIS-UCS2-H. */
const japanesePdf = (): Buffer => onePagePdf(
  { size: [300, 200], resources: '/Font<</F1 5 0 R>>', content: 'BT /F1 36 Tf 40 80 Td <65E5672C> Tj ET' },
  [
    '<</Type/Font/Subtype/Type0/BaseFont/KozMinPr6N-Regular/Encoding/UniJIS-UCS2-H/DescendantFonts[6 0 R]>>',
    '<</Type/Font/Subtype/CIDFontType0/BaseFont/KozMinPr6N-Regular/CIDSystemInfo<</Registry(Adobe)/Ordering(Japan1)/Supplement 6>>/FontDescriptor 7 0 R>>',
    '<</Type/FontDescriptor/FontName/KozMinPr6N-Regular/Flags 4/FontBBox[0 -141 1000 859]/ItalicAngle 0/Ascent 859/Descent -141/CapHeight 700/StemV 80>>',
  ],
);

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
  // Ressources de pdf.js (décodeurs, polices, tables) : chemin sous /pdfjs/ → statut et type servis.
  const assets = new Map<string, { status: number; contentType: string }>();
  // Écoute au niveau du contexte : les requêtes du worker pdf.js y figurent aussi.
  page.context().on('request', (request) => {
    const url = new URL(request.url());
    if (/^https?:$/.test(url.protocol)) origins.add(url.origin);
    if (/pdf\.worker/.test(url.pathname)) workers.push(url.href);
  });
  page.context().on('response', (response) => {
    const [, asset] = new URL(response.url()).pathname.split('/pdfjs/');
    if (asset) assets.set(asset, { status: response.status(), contentType: response.headers()['content-type'] ?? '' });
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
  return { preview, unmocked, origins, workers, assets };
};

/** Pixels sombres du canvas d'une page : nombre et part de la surface (0 tant que rien n'est dessiné). */
const darkPixels = (canvas: Locator) => canvas.evaluate((c: HTMLCanvasElement) => {
  const ctx = c.getContext('2d');
  if (!ctx || c.width === 0 || c.height === 0) return { count: 0, share: 0 };
  const { data } = ctx.getImageData(0, 0, c.width, c.height);
  let count = 0;
  for (let i = 0; i < data.length; i += 4) if ((data[i] ?? 255) < 128 && (data[i + 3] ?? 0) > 0) count += 1;
  return { count, share: count / (c.width * c.height) };
});

/** La ressource a été servie par l'application elle-même (pas la page d'accueil renvoyée par défaut). */
const expectServed = async (assets: Map<string, { status: number; contentType: string }>, file: string) => {
  await expect.poll(() => assets.get(file)?.status, { message: `pdfjs/${file} demandé`, timeout: 15_000 }).toBe(200);
  expect(assets.get(file)?.contentType).not.toMatch(/html/);
};

test('un PDF est dessiné par pdf.js, sans cadre ni lecteur du navigateur', async ({ page }, testInfo) => {
  const { preview, unmocked, origins, workers } = await openPdfPreview(page, { body: minimalPdf(), contentType: 'application/pdf' });
  const pages = preview.getByTestId('pdf-page');
  await expect(pages).toHaveCount(1);
  await expect(pages.first()).toHaveAccessibleName('Page 1 sur 1');
  // Le canvas contient des pixels sombres (le texte « PDF visible ») : la page est réellement dessinée.
  await expect.poll(async () => (await darkPixels(pages.first().locator('canvas'))).count, { timeout: 15_000 }).toBeGreaterThan(50);
  await expect(preview.locator('iframe, embed, object')).toHaveCount(0);
  expect(workers.length).toBeGreaterThan(0);
  // Une seule origine : l'application. Ni CDN pour pdf.js, ni requête externe.
  expect([...origins]).toHaveLength(1);

  const path = testInfo.outputPath('apercu-pdf.png');
  await preview.screenshot({ path });
  await testInfo.attach('apercu-pdf.png', { path, contentType: 'image/png' });
  expectAllMocked(unmocked);
});

test('une page scannée (image JPEG 2000) est dessinée, décodeur servi par l\'application', async ({ page }, testInfo) => {
  const { preview, unmocked, origins, assets } = await openPdfPreview(page, { body: scannedPdf(), contentType: 'application/pdf' });
  const canvas = preview.getByTestId('pdf-page').first().locator('canvas');
  // Sans décodeur JPEG 2000, l'image manque et la page reste blanche ; les « mots » du scan sont sombres.
  await expect.poll(async () => (await darkPixels(canvas)).share, { timeout: 20_000 }).toBeGreaterThan(0.01);
  await expectServed(assets, 'wasm/openjpeg.wasm');
  expect([...origins]).toHaveLength(1);

  const path = testInfo.outputPath('apercu-scan.png');
  await preview.screenshot({ path });
  await testInfo.attach('apercu-scan.png', { path, contentType: 'image/png' });
  expectAllMocked(unmocked);
});

test('des coches en ZapfDingbats non incluse : police fournie par l\'application', async ({ page }) => {
  const { preview, unmocked, origins, assets } = await openPdfPreview(page, { body: dingbatsPdf(), contentType: 'application/pdf' });
  const canvas = preview.getByTestId('pdf-page').first().locator('canvas');
  await expectServed(assets, 'standard_fonts/FoxitDingbats.pfb');
  await expect.poll(async () => (await darkPixels(canvas)).count, { timeout: 15_000 }).toBeGreaterThan(50);
  expect([...origins]).toHaveLength(1);
  expectAllMocked(unmocked);
});

test('du texte japonais en police non incluse : table de caractères fournie par l\'application', async ({ page }) => {
  const { unmocked, origins, assets } = await openPdfPreview(page, { body: japanesePdf(), contentType: 'application/pdf' });
  await expectServed(assets, 'cmaps/UniJIS-UCS2-H.bcmap');
  expect([...origins]).toHaveLength(1);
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
