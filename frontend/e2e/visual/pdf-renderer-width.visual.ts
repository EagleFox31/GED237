// PdfRenderer seul, monté par un banc d'essai (harness/) avec pdf.js simulé (harness/pdfjs.stub.ts) :
// après un fichier en erreur, un second fichier réaffiche le conteneur ; la page doit encore suivre la
// largeur de l'écran (l'observateur de largeur suit le nœud affiché, pas un ancien nœud retiré).
import { expect, test } from '@playwright/test';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { build, type Rollup } from 'vite';

const HERE = dirname(fileURLToPath(import.meta.url));
const FRONTEND = join(HERE, '..', '..');

let harness = '';

test.beforeAll(async () => {
  test.setTimeout(120_000);
  const result = await build({
    configFile: false,
    root: FRONTEND,
    logLevel: 'silent',
    publicDir: false,
    define: { 'process.env.NODE_ENV': '"production"' },
    esbuild: { jsx: 'automatic' },
    resolve: { alias: [{ find: /^\.\.\/pdfjs$/, replacement: join(HERE, 'harness', 'pdfjs.stub.ts') }] },
    build: {
      lib: { entry: join(HERE, 'harness', 'pdf-renderer.harness.tsx'), formats: ['iife'], name: 'PdfRendererHarness' },
      write: false,
      minify: false,
      copyPublicDir: false,
    },
  });
  const outputs = (Array.isArray(result) ? result : [result]) as Rollup.RollupOutput[];
  const chunk = outputs.flatMap((output) => output.output).find((item): item is Rollup.OutputChunk => item.type === 'chunk');
  if (!chunk) throw new Error('banc d\'essai PdfRenderer : aucun code produit');
  harness = chunk.code;
});

test('après un fichier en erreur, la page suit encore la largeur de l\'écran', async ({ page }) => {
  await page.setContent('<div id="frame" style="width:600px"><div id="root"></div></div>');
  await page.addScriptTag({ content: harness });
  await expect(page.getByText('Impossible d’afficher ce PDF.')).toBeVisible();

  await page.evaluate(() => (window as unknown as { showPdf: () => void }).showPdf());
  const canvas = page.getByTestId('pdf-page').locator('canvas');
  await expect(canvas).toHaveCount(1);
  const canvasWidth = () => canvas.evaluate((c: HTMLCanvasElement) => c.width);
  // Largeur utile arrondie à 50 px : 600 - 32 → 550.
  await expect.poll(canvasWidth).toBe(550);

  await page.locator('#frame').evaluate((frame: HTMLElement) => { frame.style.width = '900px'; });
  // 900 - 32 → 850 : la page est redessinée à la nouvelle largeur.
  await expect.poll(canvasWidth).toBe(850);
});
