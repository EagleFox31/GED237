// Banc d'essai de PdfRenderer seul (pdf-renderer-width.visual.ts) : un fichier en erreur, puis un PDF lisible.
// window.showPdf() passe au second fichier, comme un nouvel aperçu dans le même composant.
import React, { useState } from 'react';
import { createRoot } from 'react-dom/client';
import { pdfStrategy } from '../../../components/preview/strategies/PdfStrategy';

const { Renderer } = pdfStrategy;
const failing = new Blob(['<p>pas un PDF</p>'], { type: 'text/html' });
const readable = new Blob(['%PDF-1.7'], { type: 'application/pdf' });

const Harness: React.FC = () => {
  const [blob, setBlob] = useState<Blob>(failing);
  (window as unknown as { showPdf: () => void }).showPdf = () => setBlob(readable);
  return <Renderer blob={blob} blobUrl="" filename="rapport.pdf" onDownload={() => undefined} />;
};

const root = document.getElementById('root');
if (root) createRoot(root).render(<Harness />);
