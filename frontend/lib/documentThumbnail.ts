import { getFileTypeLabel } from '../types';

export interface DocumentTileMeta {
  /** Format lisible affiché sous l'icône (PDF, Word…). */
  label: string;
  /** Nom d'icône Material Symbols. */
  icon: string;
  /** Couleurs de la tuile. */
  toneClass: string;
}

const FALLBACK_TILE: DocumentTileMeta = { label: 'Fichier', icon: 'draft', toneClass: 'bg-slate-100 text-slate-500' };

const TILES: Record<string, DocumentTileMeta> = {
  PDF: { label: 'PDF', icon: 'picture_as_pdf', toneClass: 'bg-rose-50 text-rose-600' },
  DOCX: { label: 'Word', icon: 'description', toneClass: 'bg-blue-50 text-blue-600' },
  EXCEL: { label: 'Excel', icon: 'table_chart', toneClass: 'bg-emerald-50 text-emerald-600' },
  IMAGE: { label: 'Image', icon: 'image', toneClass: 'bg-amber-50 text-amber-600' },
};

/**
 * Tuile d'un document sur une carte de tâche, déduite du seul file_type de GET /workflows/pending :
 * aucun téléchargement par carte (la route de contenu journalise chaque lecture comme une consultation).
 */
export function getDocumentTileMeta(fileType?: string | null): DocumentTileMeta {
  return TILES[getFileTypeLabel(fileType ?? null)] ?? FALLBACK_TILE;
}
