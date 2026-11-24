import { expect, test } from '@playwright/test';
import { readdirSync, readFileSync } from 'node:fs';
import { dirname, join, relative, sep } from 'node:path';
import { fileURLToPath } from 'node:url';
import { PDF_MIME, asPdfBlob } from '../../components/preview/pdfBlob';

// Le cadre de l'aperçu PDF n'a pas de sandbox : sa sûreté repose sur le type forcé côté client.
// Le comportement dans Chromium est prouvé par e2e/visual/pdf-preview.visual.ts.
const FRONTEND = join(dirname(fileURLToPath(import.meta.url)), '..', '..');
const SKIPPED = new Set(['node_modules', 'dist', 'e2e', 'e2e-out', 'playwright-report', 'test-results']);
const PDF_STRATEGY = ['components', 'preview', 'strategies', 'PdfStrategy.tsx'].join(sep);

const sources = (dir: string): string[] =>
  readdirSync(dir, { withFileTypes: true }).flatMap((entry) => {
    if (SKIPPED.has(entry.name)) return [];
    const path = join(dir, entry.name);
    if (entry.isDirectory()) return sources(path);
    return /\.tsx$/.test(entry.name) ? [path] : [];
  });

test.describe('aperçu PDF : type forcé côté client', () => {
  test('un contenu HTML reçu pour un .pdf devient « application/pdf », octets inchangés', async () => {
    const html = '<script>window.top.pwned = true</script>';
    const forced = asPdfBlob(new Blob([html], { type: 'text/html' }));
    expect(forced.type).toBe(PDF_MIME);
    expect(await forced.text()).toBe(html);
  });

  test('un type absent ou générique est aussi forcé', () => {
    expect(asPdfBlob(new Blob(['%PDF-1.4'])).type).toBe(PDF_MIME);
    expect(asPdfBlob(new Blob(['%PDF-1.4'], { type: 'application/octet-stream' })).type).toBe(PDF_MIME);
  });

  test('PdfStrategy ne donne au cadre que l\'URL de type forcé', () => {
    const source = readFileSync(join(FRONTEND, PDF_STRATEGY), 'utf8');
    expect(source).toContain('asPdfBlob(blob)');
    expect(source).not.toMatch(/src=\{blobUrl/);
  });

  test('seul le cadre de l\'aperçu PDF se passe de sandbox', () => {
    const unsandboxed = sources(FRONTEND).flatMap((file) => {
      const frames = readFileSync(file, 'utf8').match(/<iframe\b[^>]*>/g) ?? [];
      return frames.filter((tag) => !/\bsandbox=/.test(tag)).map(() => relative(FRONTEND, file));
    });
    expect(unsandboxed).toEqual([PDF_STRATEGY]);
  });
});
