import React, { useEffect, useState } from 'react';
import { asPdfBlob } from '../pdfBlob';
import type { PreviewRenderProps, PreviewStrategy } from '../types';

/**
 * Pas de `sandbox` sur ce cadre : Chromium y bloque son lecteur PDF (« This page has been blocked by
 * Chromium »). La sûreté vient du type forcé (voir pdfBlob.ts) : le cadre ne reçoit jamais `blobUrl`,
 * dont le type est celui du serveur, mais une URL dédiée de type « application/pdf ».
 */
const PdfRenderer: React.FC<PreviewRenderProps> = ({ blob, filename }) => {
  const [pdfUrl, setPdfUrl] = useState<string | null>(null);

  useEffect(() => {
    const url = URL.createObjectURL(asPdfBlob(blob));
    setPdfUrl(url);
    return () => URL.revokeObjectURL(url);
  }, [blob]);

  if (!pdfUrl) return null;
  return (
    <iframe
      src={pdfUrl}
      title={`Aperçu de ${filename}`}
      referrerPolicy="no-referrer"
      className="h-full w-full rounded-3xl border border-slate-200 bg-white shadow-sm"
    />
  );
};

export const pdfStrategy: PreviewStrategy = {
  id: 'pdf',
  canHandle: ({ mime, filename }) =>
    mime.includes('pdf') || filename.toLowerCase().endsWith('.pdf'),
  Renderer: PdfRenderer,
};
