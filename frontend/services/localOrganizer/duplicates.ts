import type { ArrangedFile } from './arrangement';

/** Avertissement de l'aperçu : copies probables, qui seront quand même copiées. */
export interface ProbableCopiesNotice {
  count: number;
  message: string;
  /** Noms des copies, l'original de chaque groupe exclu. */
  names: string[];
}

/**
 * Dans chaque groupe de doublons probables, le nom le plus court est pris pour l'original
 * (« facture.pdf » plutôt que « facture (1).pdf » ou « Copie de facture.pdf ») ; les autres sont des copies.
 */
export const listProbableCopies = (files: readonly ArrangedFile[]): ArrangedFile[] => {
  const groups = new Map<string, ArrangedFile[]>();
  for (const f of files) {
    if (!f.duplicateGroupId) continue;
    const group = groups.get(f.duplicateGroupId);
    if (group) group.push(f);
    else groups.set(f.duplicateGroupId, [f]);
  }
  const copies: ArrangedFile[] = [];
  for (const group of groups.values()) {
    const sorted = [...group].sort(
      (a, b) => a.file.name.length - b.file.name.length || a.file.name.localeCompare(b.file.name, 'fr'),
    );
    copies.push(...sorted.slice(1));
  }
  return copies;
};

/** `null` quand il n'y a aucune copie probable : rien à afficher. */
export const probableCopiesNotice = (files: readonly ArrangedFile[]): ProbableCopiesNotice | null => {
  const copies = listProbableCopies(files);
  if (copies.length === 0) return null;
  const count = copies.length;
  const message = count === 1
    ? "1 fichier semble être la copie d'un autre fichier (même nom, même taille). Il sera quand même copié."
    : `${count} fichiers semblent être des copies d'un autre fichier (même nom, même taille). Ils seront quand même copiés.`;
  return { count, message, names: copies.map((f) => f.file.name) };
};
