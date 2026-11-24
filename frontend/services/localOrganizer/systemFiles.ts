/**
 * Fichiers créés par le système ou par une application, jamais par l'utilisateur.
 * Ils ne sont ni rangés ni copiés, en ZIP comme en écriture directe.
 * - desktop.ini, Thumbs.db : réglages d'affichage et miniatures de l'Explorateur Windows ;
 * - .DS_Store, ._* : métadonnées du Finder macOS ;
 * - ~$* : fichier de verrou d'un document Office ouvert.
 * Comparaison sans casse : Windows écrit indifféremment « Desktop.ini » ou « desktop.ini ».
 */
const SYSTEM_FILE_NAMES = new Set(['desktop.ini', 'thumbs.db', '.ds_store']);

export const isSystemFile = (name: string): boolean => {
  const lower = name.toLowerCase();
  return SYSTEM_FILE_NAMES.has(lower) || lower.startsWith('~$') || lower.startsWith('._');
};
