import { SANS_DATE } from './constants';

/**
 * Première année 19xx ou 20xx du nom, quel que soit le séparateur (tiret bas, tiret, espace, point).
 * Pas de `\b` : le tiret bas compte comme une lettre pour `\b`, et « facture_2025_03 » tombait dans l'année du fichier.
 * Les chiffres voisins sont exclus pour qu'une référence comme « 120245 » ne donne pas 2024.
 */
export const yearFromFilename = (filename: string): number | null => {
  const match = filename.match(/(?<!\d)(?:19|20)\d{2}(?!\d)/);
  if (match) return Number.parseInt(match[0], 10);
  // Date compacte AAAAMMJJ des photos et des scans (« IMG_20250312_101523.jpg ») : mois et jour valides exigés,
  // pour qu'un numéro de 8 chiffres quelconque ne passe pas pour une date.
  const compact = filename.match(/(?<!\d)((?:19|20)\d{2})(?:0[1-9]|1[0-2])(?:0[1-9]|[12]\d|3[01])(?!\d)/);
  const compactYear = compact?.[1];
  return compactYear ? Number.parseInt(compactYear, 10) : null;
};

/** Origine du segment année utilisé dans les chemins. */
export type YearSource = 'filename' | 'metadata' | 'unknown';

export const yearInfoForFile = (file: File): { year: string; source: YearSource } => {
  const yFromName = yearFromFilename(file.name);
  if (yFromName !== null && yFromName >= 1970 && yFromName <= 9999) {
    return { year: String(yFromName), source: 'filename' };
  }
  if (!file.lastModified) return { year: SANS_DATE, source: 'unknown' };
  const year = new Date(file.lastModified).getFullYear();
  if (!Number.isFinite(year) || year < 1970 || year > 9999) {
    return { year: SANS_DATE, source: 'unknown' };
  }
  return { year: String(year), source: 'metadata' };
};
