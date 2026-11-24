import { test, expect } from '@playwright/test';
import { getDocumentTileMeta } from '../../lib/documentThumbnail';

// Tuile du document d'une carte de tâche : déduite du file_type ; vignette serveur pour images et PDF seulement.
test.describe('getDocumentTileMeta', () => {
  test('PDF, Word, Excel et image ont chacun leur tuile', () => {
    expect(getDocumentTileMeta('pdf')).toMatchObject({ label: 'PDF', icon: 'picture_as_pdf' });
    expect(getDocumentTileMeta('application/pdf')).toMatchObject({ label: 'PDF' });
    expect(getDocumentTileMeta('docx')).toMatchObject({ label: 'Word', icon: 'description' });
    expect(getDocumentTileMeta('xlsx')).toMatchObject({ label: 'Excel', icon: 'table_chart' });
    for (const type of ['png', 'jpeg', 'image/png', 'image/svg+xml']) {
      expect(getDocumentTileMeta(type)).toMatchObject({ label: 'Image', icon: 'image' });
    }
  });

  test('format absent ou inconnu : tuile « Fichier », jamais vide', () => {
    for (const type of [null, undefined, '', 'zip']) {
      expect(getDocumentTileMeta(type)).toMatchObject({ label: 'Fichier', icon: 'draft' });
    }
  });

  test('vignette demandée pour les images (hors SVG) et les PDF seulement', () => {
    for (const type of ['pdf', 'png', 'jpg', 'image/webp', 'tiff', 'gif']) {
      expect(getDocumentTileMeta(type).hasThumbnail, type).toBe(true);
    }
    for (const type of ['image/svg+xml', 'svg', 'docx', 'xlsx', null, 'zip']) {
      expect(getDocumentTileMeta(type).hasThumbnail, String(type)).toBe(false);
    }
  });
});
