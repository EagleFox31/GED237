/**
 * Copie du contenu typée « application/pdf » côté client, quel que soit le type renvoyé par le serveur.
 *
 * L'aperçu PDF s'affiche dans un cadre sans `sandbox` (Chromium bloque son lecteur PDF dans un cadre
 * sandboxé). Ce cadre partage l'origine de l'application : un fichier HTML servi sous un nom en `.pdf`
 * s'y exécuterait si son type d'origine était conservé. Avec le type forcé, le navigateur ne lit le
 * contenu que comme un PDF ; un contenu qui n'en est pas un échoue sans rien exécuter.
 */
export const PDF_MIME = 'application/pdf';

export const asPdfBlob = (blob: Blob): Blob => new Blob([blob], { type: PDF_MIME });
