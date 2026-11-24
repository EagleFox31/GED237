/** Normalisation pour matching local : casse, accents, apostrophes, séparateurs. */
export const normalize = (text: string): string =>
  text
    .toLowerCase()
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .replace(/['’]/g, ' ')
    .replace(/[_\-.]+/g, ' ')
    .replace(/\s+/g, ' ')
    .trim();

/** Chaîne normalisée sans séparateurs — pour tolérer espaces / underscores dans les noms de fichiers. */
export const normalizeCompactAlphaNum = (text: string): string =>
  normalize(text).replace(/[^a-z0-9]+/g, '');

// Marqueurs ajoutés par l'explorateur, le Finder ou le navigateur quand on duplique ou retélécharge un fichier.
// Appliqué à un nom déjà passé par `normalize` (minuscules, sans accents, « _ - . » devenus espaces).
const COPY_MARKERS: RegExp[] = [
  /^(copie|copy)( \(\d+\))? (de|of) /, // « Copie de rapport », « Copy of rapport »
  / (copie|copy)( \(?\d+\)?)?$/, // « rapport - Copie (2) », « rapport_copie », « rapport copie 2 »
  / ?\(\d+\)$/, // « rapport (1) », téléchargement répété
];

/** Nom d'origine d'une copie : retire les marqueurs de copie, même cumulés (« rapport (1) - Copie »). */
export const stripCopyMarkers = (normalizedStem: string): string => {
  let stem = normalizedStem;
  let previous = '';
  while (previous !== stem) {
    previous = stem;
    for (const marker of COPY_MARKERS) stem = stem.replace(marker, '').trim();
  }
  return stem || normalizedStem;
};
