import { getFileTypeLabel } from '../types';

export interface DocumentTileMeta {
  /** Format lisible affiché sous l'icône (PDF, Word…). */
  label: string;
  /** Nom d'icône Material Symbols. */
  icon: string;
  /** Couleurs de la tuile. */
  toneClass: string;
  /** Le serveur sait produire une vignette (GET /documents/{id}/thumbnail) : images hors SVG et PDF. */
  hasThumbnail: boolean;
}

const FALLBACK_TILE: DocumentTileMeta = {
  label: 'Fichier',
  icon: 'draft',
  toneClass: 'bg-slate-100 text-slate-500',
  hasThumbnail: false,
};

const TILES: Record<string, DocumentTileMeta> = {
  PDF: { label: 'PDF', icon: 'picture_as_pdf', toneClass: 'bg-rose-50 text-rose-600', hasThumbnail: true },
  DOCX: { label: 'Word', icon: 'description', toneClass: 'bg-blue-50 text-blue-600', hasThumbnail: false },
  EXCEL: { label: 'Excel', icon: 'table_chart', toneClass: 'bg-emerald-50 text-emerald-600', hasThumbnail: false },
  IMAGE: { label: 'Image', icon: 'image', toneClass: 'bg-amber-50 text-amber-600', hasThumbnail: true },
};

/**
 * Tuile d'un document sur une carte de tâche, déduite du file_type de GET /workflows/pending.
 * Jamais de lecture du contenu (/content) depuis la liste : chaque lecture y est auditée comme une consultation.
 */
export function getDocumentTileMeta(fileType?: string | null): DocumentTileMeta {
  const meta = TILES[getFileTypeLabel(fileType ?? null)] ?? FALLBACK_TILE;
  // SVG : pas de vignette côté serveur (rendu de script exclu), la tuile suffit.
  if (meta.hasThumbnail && (fileType ?? '').toLowerCase().includes('svg')) return { ...meta, hasThumbnail: false };
  return meta;
}
