// Spec pur (npm run test:unit) : balises d'aperçu de lien (titre, description, og:image absolue).
import { test, expect } from '@playwright/test';
import { readFileSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { linkPreviewImageTags, linkPreviewImageUrl } from '../../scripts/link-preview/meta';

const FRONTEND = join(dirname(fileURLToPath(import.meta.url)), '..', '..');

test.describe('linkPreviewImageUrl', () => {
  test('réglage vide ou absent : pas d’image (une adresse relative serait ignorée)', () => {
    expect(linkPreviewImageUrl(undefined, '/edossier/')).toBeNull();
    expect(linkPreviewImageUrl('  ', '/edossier/')).toBeNull();
    expect(linkPreviewImageTags('', '/edossier/')).toEqual([]);
  });
  test('origine + base : adresse absolue, avec ou sans barre finale', () => {
    expect(linkPreviewImageUrl('https://ged.example.cm', '/edossier/')).toBe('https://ged.example.cm/edossier/og-image.png');
    expect(linkPreviewImageUrl('https://ged.example.cm/', '/edossier')).toBe('https://ged.example.cm/edossier/og-image.png');
    expect(linkPreviewImageUrl('http://localhost:8080', '/edossier/')).toBe('http://localhost:8080/edossier/og-image.png');
  });
  test('un chemin dans le réglage est ignoré : seule l’origine compte', () => {
    expect(linkPreviewImageUrl('https://ged.example.cm/edossier/', '/edossier/')).toBe(
      'https://ged.example.cm/edossier/og-image.png',
    );
  });
  test('réglage invalide : erreur claire au build', () => {
    expect(() => linkPreviewImageUrl('ged.example.cm', '/edossier/')).toThrow(/VITE_PUBLIC_URL invalide/);
    expect(() => linkPreviewImageUrl('ftp://ged.example.cm', '/edossier/')).toThrow(/https:\/\/ ou http:\/\//);
  });
});

test('linkPreviewImageTags : og:image, dimensions 1200 × 630 et twitter:image', () => {
  const tags = linkPreviewImageTags('https://ged.example.cm', '/edossier/');
  const content = (key: string) => tags.find((t) => t.attrs.property === key || t.attrs.name === key)?.attrs.content;
  expect(content('og:image')).toBe('https://ged.example.cm/edossier/og-image.png');
  expect(content('og:image:width')).toBe('1200');
  expect(content('og:image:height')).toBe('630');
  expect(content('twitter:image')).toBe('https://ged.example.cm/edossier/og-image.png');
  expect(tags.every((t) => t.injectTo === 'head')).toBe(true);
});

test('index.html : titre, description et balises Open Graph fixes ; image présente dans public/', () => {
  const html = readFileSync(join(FRONTEND, 'index.html'), 'utf8');
  expect(html).toContain('<title>E-Dossier Cameroun — Gestion électronique de documents</title>');
  expect(html).not.toContain('GED Premium');
  for (const key of ['og:type', 'og:site_name', 'og:title', 'og:description']) {
    expect(html).toContain(`property="${key}"`);
  }
  expect(html).toContain('name="description"');
  expect(html).toContain('name="twitter:card" content="summary_large_image"');
  expect(html).not.toContain('property="og:image"'); // ajoutée au build seulement, en adresse absolue
  const png = readFileSync(join(FRONTEND, 'public', 'og-image.png'));
  expect(png.readUInt32BE(16)).toBe(1200); // largeur (en-tête IHDR)
  expect(png.readUInt32BE(20)).toBe(630); // hauteur
});
