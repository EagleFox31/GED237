import React, { useEffect, useRef, useState } from 'react';
import { openPdf, pdfErrorMessage, pdfRenderScale, type PdfDocument, type PdfRenderTask } from '../pdfjs';
import type { PreviewRenderProps, PreviewStrategy } from '../types';

/** Pages dessinées un peu avant d'entrer à l'écran, pour un défilement sans trou. */
const PRELOAD_MARGIN = '800px 0px';

interface PdfPageProps {
  pdf: PdfDocument;
  pageNumber: number;
  pageCount: number;
  width: number;
}

/** Une page : dessinée dans un canvas quand elle approche de l'écran, une seule fois par largeur. */
const PdfPage: React.FC<PdfPageProps> = ({ pdf, pageNumber, pageCount, width }) => {
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const [visible, setVisible] = useState(false);
  const [aspect, setAspect] = useState<number | null>(null);

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return undefined;
    if (typeof IntersectionObserver === 'undefined') {
      setVisible(true);
      return undefined;
    }
    const observer = new IntersectionObserver((entries) => {
      if (entries.some((entry) => entry.isIntersecting)) {
        setVisible(true);
        observer.disconnect();
      }
    }, { rootMargin: PRELOAD_MARGIN });
    observer.observe(canvas);
    return () => observer.disconnect();
  }, []);

  useEffect(() => {
    if (!visible) return undefined;
    let cancelled = false;
    let task: PdfRenderTask | null = null;
    (async () => {
      try {
        const page = await pdf.getPage(pageNumber);
        const canvas = canvasRef.current;
        if (cancelled || !canvas) return;
        const base = page.getViewport({ scale: 1 });
        setAspect(base.height / base.width);
        const viewport = page.getViewport({ scale: pdfRenderScale(width, base.width, window.devicePixelRatio) });
        canvas.width = Math.floor(viewport.width);
        canvas.height = Math.floor(viewport.height);
        task = page.render({ canvas, viewport });
        await task.promise;
      } catch {
        // Page illisible ou rendu annulé : la page reste blanche, les autres s'affichent.
      }
    })();
    return () => {
      cancelled = true;
      task?.cancel();
    };
  }, [pdf, pageNumber, width, visible]);

  // Le rôle « img » est porté par un conteneur : un canvas ne peut pas recevoir de rôle non interactif.
  return (
    <div role="img" aria-label={`Page ${pageNumber} sur ${pageCount}`} data-testid="pdf-page">
      <canvas
        ref={canvasRef}
        aria-hidden="true"
        className="mx-auto block w-full max-w-full bg-white shadow-sm"
        // Hauteur réservée avant le dessin (format A4 par défaut) pour que le défilement reste stable.
        style={{ aspectRatio: aspect ? `1 / ${aspect}` : '1 / 1.414' }}
      />
    </div>
  );
};

/**
 * Aperçu PDF dessiné par pdf.js, sans cadre ni lecteur du navigateur (voir ../pdfjs.ts).
 * Si le PDF ne peut pas être lu (fichier abîmé, protégé, navigateur trop ancien), un message court
 * et le bouton « Télécharger » remplacent l'aperçu.
 */
const PdfRenderer: React.FC<PreviewRenderProps> = ({ blob, filename, onDownload }) => {
  // Le conteneur est un état, pas une ref : si l'écran d'erreur remplace le nœud (racine d'un autre type),
  // l'observateur de largeur suit le nouveau, au lieu de dépendre de la réutilisation du même nœud par React.
  const [container, setContainer] = useState<HTMLDivElement | null>(null);
  const [pdf, setPdf] = useState<PdfDocument | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [width, setWidth] = useState(0);

  useEffect(() => {
    let cancelled = false;
    let opened: PdfDocument | null = null;
    setPdf(null);
    setError(null);
    openPdf(blob)
      .then((doc) => {
        opened = doc;
        if (cancelled) {
          void doc.loadingTask.destroy();
          return;
        }
        setPdf(doc);
      })
      .catch((err: unknown) => {
        if (!cancelled) setError(pdfErrorMessage(err));
      });
    return () => {
      cancelled = true;
      // pdf.js 6 : le document se libère par sa tâche de chargement (worker et mémoire).
      void opened?.loadingTask.destroy();
    };
  }, [blob]);

  useEffect(() => {
    if (!container) return undefined;
    // Largeur utile, arrondie à 50 px : un redimensionnement minime ne redessine pas tout le document.
    const measure = () => setWidth(Math.max(Math.round((container.clientWidth - 32) / 50) * 50, 200));
    measure();
    if (typeof ResizeObserver === 'undefined') return undefined;
    const observer = new ResizeObserver(measure);
    observer.observe(container);
    return () => observer.disconnect();
  }, [container]);

  if (error) {
    return (
      <div className="flex h-full items-center justify-center">
        <div className="max-w-md rounded-3xl border border-slate-200 bg-white p-10 text-center shadow-sm">
          <span className="material-symbols-outlined mb-4 text-6xl text-slate-300">picture_as_pdf</span>
          <p className="text-sm font-bold text-slate-700">{error}</p>
          <button
            type="button"
            onClick={onDownload}
            className="mt-6 inline-flex items-center gap-2 rounded-xl bg-rdpc-blue px-5 py-2.5 text-xs font-bold text-white transition-colors hover:bg-blue-700"
          >
            <span className="material-symbols-outlined text-sm">download</span>
            Télécharger
          </button>
        </div>
      </div>
    );
  }

  return (
    <div
      ref={setContainer}
      role="document"
      aria-label={`Aperçu de ${filename}`}
      aria-busy={!pdf}
      className="relative h-full w-full overflow-auto rounded-3xl border border-slate-200 bg-slate-100 p-4 shadow-sm"
    >
      {!pdf && (
        <div className="absolute inset-0 flex flex-col items-center justify-center gap-3 text-slate-400">
          <div className="h-10 w-10 animate-spin rounded-full border-4 border-slate-200 border-t-rdpc-blue" />
          <p className="text-xs font-medium">Ouverture du PDF…</p>
        </div>
      )}
      {pdf && width > 0 && (
        <div className="flex flex-col gap-4">
          {Array.from({ length: pdf.numPages }, (_, i) => (
            <PdfPage key={i + 1} pdf={pdf} pageNumber={i + 1} pageCount={pdf.numPages} width={width} />
          ))}
        </div>
      )}
    </div>
  );
};

export const pdfStrategy: PreviewStrategy = {
  id: 'pdf',
  canHandle: ({ mime, filename }) =>
    mime.includes('pdf') || filename.toLowerCase().endsWith('.pdf'),
  Renderer: PdfRenderer,
};
