import { expect, test } from '@playwright/test';
import { readdirSync, readFileSync } from 'node:fs';
import { dirname, join, sep } from 'node:path';
import { fileURLToPath } from 'node:url';
import { MAX_PIXEL_RATIO, pdfErrorMessage, pdfRenderScale } from '../../components/preview/pdfjs';

// L'aperçu PDF est dessiné par pdf.js, sans cadre ni lecteur du navigateur.
// Le rendu réel dans Chromium est prouvé par e2e/visual/pdf-preview.visual.ts.
const FRONTEND = join(dirname(fileURLToPath(import.meta.url)), '..', '..');
const SKIPPED = new Set(['node_modules', 'dist', 'e2e', 'e2e-out', 'playwright-report', 'test-results']);
const PREVIEW = join(FRONTEND, 'components', 'preview');

const sources = (dir: string): string[] =>
  readdirSync(dir, { withFileTypes: true }).flatMap((entry) => {
    if (SKIPPED.has(entry.name)) return [];
    const path = join(dir, entry.name);
    if (entry.isDirectory()) return sources(path);
    return /\.tsx?$/.test(entry.name) ? [path] : [];
  });

test.describe('aperçu PDF par pdf.js', () => {
  test('la page occupe la largeur disponible, à la densité de l\'écran', () => {
    expect(pdfRenderScale(600, 300, 1)).toBe(2);
    expect(pdfRenderScale(600, 300, 2)).toBe(4);
  });

  test('densité plafonnée, et jamais sous 1', () => {
    expect(pdfRenderScale(600, 300, 3)).toBe(2 * MAX_PIXEL_RATIO);
    expect(pdfRenderScale(600, 300, 0.5)).toBe(2);
    expect(pdfRenderScale(600, 300, Number.NaN)).toBe(2);
  });

  test('largeur inconnue : taille d\'origine de la page', () => {
    expect(pdfRenderScale(0, 300, 1)).toBe(1);
    expect(pdfRenderScale(600, 0, 2)).toBe(2);
  });

  test('message d\'échec court, distinct pour un PDF protégé', () => {
    expect(pdfErrorMessage({ name: 'PasswordException' })).toBe('Ce PDF est protégé par un mot de passe.');
    expect(pdfErrorMessage(new Error('Invalid PDF structure.'))).toBe('Impossible d’afficher ce PDF.');
    expect(pdfErrorMessage(undefined)).toBe('Impossible d’afficher ce PDF.');
  });

  test('pdf.js est chargé à la demande, build legacy, worker servi par l\'application', () => {
    const loader = readFileSync(join(PREVIEW, 'pdfjs.ts'), 'utf8');
    // Aucun import statique de la bibliothèque : elle reste hors du bundle principal.
    expect(loader).not.toMatch(/^import\s+(?!type\b)[^;]*pdfjs-dist/m);
    expect(loader).toContain("import('pdfjs-dist/legacy/build/pdf.mjs')");
    expect(loader).toContain("import('pdfjs-dist/legacy/build/pdf.worker.min.mjs?url')");
    expect(loader).not.toMatch(/https?:\/\//);
    // Ouverture à partir des octets déjà reçus : pdf.js ne refait aucune requête vers une URL.
    expect(loader).toContain('getDocument({ data })');
  });

  test('aucun module ne charge pdf.js en dehors du chargeur', () => {
    const importers = sources(FRONTEND).filter((file) => {
      const code = readFileSync(file, 'utf8');
      return /from\s+'pdfjs-dist|import\('pdfjs-dist/.test(code);
    });
    expect(importers).toEqual([join(PREVIEW, 'pdfjs.ts')]);
  });

  test('aucun cadre sans sandbox dans le frontend', () => {
    const unsandboxed = sources(FRONTEND).flatMap((file) => {
      // Commentaires retirés : seul le code réel compte (un « <iframe> » cité en JSDoc n'est pas un cadre).
      const code = readFileSync(file, 'utf8').replace(/\/\*[\s\S]*?\*\//g, '').replace(/^\s*\/\/.*$/gm, '');
      const frames = code.match(/<iframe\b[^>]*>/g) ?? [];
      return frames.filter((tag) => !/\bsandbox=/.test(tag)).map(() => file.split(FRONTEND + sep)[1]);
    });
    expect(unsandboxed).toEqual([]);
  });
});
