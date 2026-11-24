import React from 'react';

import { getDocumentTileMeta } from '../../lib/documentThumbnail';
import { useDocumentSheet } from './useDocumentSheet';

interface DocumentThumbnailProps {
  documentId: string;
  title: string;
  fileType?: string | null;
}

/**
 * Tuile cliquable du document d'une tâche : icône et format, taille fixe (pas de saut de mise en page).
 * Aucun appel réseau tant qu'on ne clique pas ; le clic ouvre la fiche plein écran avec l'aperçu réel.
 */
export const DocumentThumbnail: React.FC<DocumentThumbnailProps> = ({ documentId, title, fileType }) => {
  const meta = getDocumentTileMeta(fileType);
  const { open, loading, sheet } = useDocumentSheet(documentId);

  return (
    <>
      <button
        type="button"
        onClick={(e) => {
          e.stopPropagation();
          void open();
        }}
        disabled={loading}
        aria-label={`Ouvrir le document ${title} (${meta.label})`}
        title="Ouvrir le document"
        data-testid="task-document-tile"
        className={`w-16 h-16 rounded-[1.5rem] flex flex-col items-center justify-center gap-0.5 shrink-0 shadow-inner transition-transform hover:scale-105 focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-rdpc-blue disabled:opacity-60 ${meta.toneClass}`}
      >
        <span className={`material-symbols-outlined text-2xl${loading ? ' animate-pulse' : ''}`} aria-hidden="true">
          {meta.icon}
        </span>
        <span className="text-[9px] font-black uppercase tracking-widest" aria-hidden="true">{meta.label}</span>
      </button>
      {sheet}
    </>
  );
};
