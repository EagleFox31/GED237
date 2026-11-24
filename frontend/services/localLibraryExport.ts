import type { LocalLibraryFileEntry, LocalLibraryRun } from './localLibrary';

/** Listes .txt et .csv d'un rangement de la Bibliothèque : mêmes colonnes qu'avant, lignes triées par dossier. */

const relativePath = (file: LocalLibraryFileEntry): string =>
  file.folder_path ? `${file.folder_path}/${file.name}` : file.name;

const compareFr = (a: string, b: string): number =>
  a.localeCompare(b, 'fr', { numeric: true, sensitivity: 'base' });

/**
 * Dossier d'abord, puis nom : les fichiers d'un même dossier se suivent.
 * Les fichiers à la racine (sans dossier) passent en tête.
 * `numeric` range « 2_Mars » avant « 10_Octobre ».
 */
export const sortedRunFiles = (run: LocalLibraryRun): LocalLibraryFileEntry[] =>
  [...run.files].sort(
    (a, b) => compareFr(a.folder_path, b.folder_path) || compareFr(a.name, b.name),
  );

const escapeCsvCell = (value: string): string => {
  if (/[",\n\r]/.test(value)) return `"${value.replace(/"/g, '""')}"`;
  return value;
};

export const buildRunListPlainText = (run: LocalLibraryRun): string =>
  sortedRunFiles(run).map(relativePath).join('\n');

export const buildRunListCsv = (run: LocalLibraryRun): string => {
  const header = 'chemin_relatif,taille_octets';
  const rows = sortedRunFiles(run).map(
    (f) => `${escapeCsvCell(relativePath(f))},${Number.isFinite(f.size) ? f.size : 0}`,
  );
  return [header, ...rows].join('\r\n');
};
