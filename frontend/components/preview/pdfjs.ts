/**
 * Chargement à la demande de pdf.js (Mozilla) pour l'aperçu PDF.
 *
 * Pourquoi pas le lecteur PDF du navigateur dans un cadre : il manque sur Chrome Android et Samsung
 * Internet, Safari iOS n'en montre que la première page, une politique d'entreprise peut forcer le
 * téléchargement, et Chromium le bloque dans un cadre sandboxé. pdf.js dessine les pages dans des
 * canvas : même rendu partout, et aucun document n'est chargé dans l'origine de l'application.
 *
 * Build « legacy » : syntaxe transpilée pour les navigateurs anciens. Le worker est un fichier du
 * build servi par l'application elle-même (aucun CDN : la cible peut tourner sans Internet).
 */
export type PdfjsModule = typeof import('pdfjs-dist/legacy/build/pdf.mjs');
/** Types déduits de l'API publique, indépendants des réexportations de chaque version de pdf.js. */
export type PdfDocument = Awaited<ReturnType<PdfjsModule['getDocument']>['promise']>;
export type PdfRenderTask = ReturnType<Awaited<ReturnType<PdfDocument['getPage']>>['render']>;

let pdfjsPromise: Promise<PdfjsModule> | null = null;

/** Charge pdf.js et son worker une seule fois ; rien n'est téléchargé avant le premier PDF ouvert. */
export const loadPdfjs = (): Promise<PdfjsModule> => {
  pdfjsPromise ??= Promise.all([
    import('pdfjs-dist/legacy/build/pdf.mjs'),
    // Suffixe « ?url » propre à Vite (URL du fichier copié dans le build) : inconnu du résolveur ESLint.
    // eslint-disable-next-line import/no-unresolved
    import('pdfjs-dist/legacy/build/pdf.worker.min.mjs?url'),
  ]).then(([pdfjs, worker]) => {
    pdfjs.GlobalWorkerOptions.workerSrc = worker.default;
    return pdfjs;
  }).catch((err: unknown) => {
    // Échec réseau passager : le prochain aperçu retente le chargement.
    pdfjsPromise = null;
    throw err;
  });
  return pdfjsPromise;
};

/**
 * Dossiers des ressources de pdf.js servies par l'application (vite-plugins/pdfjsAssets.ts) :
 * décodeurs des images de scans (JPEG 2000, JBIG2), polices standard, tables de caractères CJK.
 * URL absolues : le worker les résout depuis son propre fichier, pas depuis la page.
 */
export const pdfAssetUrls = (baseUrl: string, pageUrl: string) => {
  const dir = (name: string): string => new URL(`${baseUrl}pdfjs/${name}/`, pageUrl).href;
  return {
    cMapUrl: dir('cmaps'),
    standardFontDataUrl: dir('standard_fonts'),
    wasmUrl: dir('wasm'),
    iccUrl: dir('iccs'),
  };
};

/** Ouvre un PDF à partir de ses octets. Le contenu n'est jamais interprété comme du HTML. */
export const openPdf = async (blob: Blob): Promise<PdfDocument> => {
  const pdfjs = await loadPdfjs();
  const data = new Uint8Array(await blob.arrayBuffer());
  // Le document vient des octets déjà reçus ; seules les ressources dont il a besoin sont chargées.
  return pdfjs.getDocument({ data, ...pdfAssetUrls(import.meta.env.BASE_URL, window.location.href) }).promise;
};

/** Densité de pixels plafonnée : au-delà de 2, le coût mémoire des canvas grimpe sans gain visible. */
export const MAX_PIXEL_RATIO = 2;

/**
 * Échelle de rendu d'une page : la page occupe toute la largeur disponible, à la densité de l'écran.
 * Largeur inconnue (conteneur pas encore mesuré) : taille d'origine de la page.
 */
export const pdfRenderScale = (containerWidth: number, pageWidth: number, pixelRatio: number): number => {
  const ratio = Math.min(Math.max(pixelRatio || 1, 1), MAX_PIXEL_RATIO);
  if (!(containerWidth > 0) || !(pageWidth > 0)) return ratio;
  return (containerWidth / pageWidth) * ratio;
};

/** Message affiché quand le PDF ne peut pas être dessiné. */
export const pdfErrorMessage = (err: unknown): string =>
  (err as { name?: string })?.name === 'PasswordException'
    ? 'Ce PDF est protégé par un mot de passe.'
    : 'Impossible d’afficher ce PDF.';
