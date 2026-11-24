// Remplace components/preview/pdfjs.ts dans le banc d'essai de PdfRenderer (pdf-renderer-width.visual.ts) :
// un fichier text/html est refusé comme un PDF illisible ; sinon, un document d'une page de 100 × 141.
// Échelle sans densité d'écran : la largeur du canvas est exactement la largeur mesurée par le composant.
const page = {
  getViewport: ({ scale }: { scale: number }) => ({ width: 100 * scale, height: 141 * scale }),
  render: () => ({ promise: Promise.resolve(), cancel: () => undefined }),
};

export const openPdf = async (blob: Blob) => {
  if (blob.type === 'text/html') throw new Error('Invalid PDF structure.');
  return { numPages: 1, getPage: async () => page, loadingTask: { destroy: async () => undefined } };
};

export const pdfRenderScale = (containerWidth: number, pageWidth: number): number => containerWidth / pageWidth;

export const pdfErrorMessage = (): string => 'Impossible d’afficher ce PDF.';
