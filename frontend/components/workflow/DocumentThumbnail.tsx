import React from 'react';

import { getDocumentTileMeta } from '../../lib/documentThumbnail';
import { useDocumentSheet } from './useDocumentSheet';
import { useVisibleThumbnail } from './useVisibleThumbnail';

interface DocumentThumbnailProps {
  documentId: string;
  title: string;
  fileType?: string | null;
}

/**
 * Tuile cliquable du document d'une tâche, taille fixe (pas de saut de mise en page).
 * Images et PDF : vignette du serveur, demandée quand la carte devient visible ; sinon, ou si elle manque,
 * icône et format. Le clic ouvre la fiche plein écran avec l'aperçu réel.
 */
export const DocumentThumbnail: React.FC<DocumentThumbnailProps> = ({ documentId, title, fileType }) => {
  const meta = getDocumentTileMeta(fileType);
  const { open, loading, sheet } = useDocumentSheet(documentId);
  const thumbnail = useVisibleThumbnail<HTMLButtonElement>(documentId, meta.hasThumbnail);

  return (
    <>
      <button
        ref={thumbnail.ref}
        type="button"
        onClick={(e) => {
          e.stopPropagation();
          void open();
        }}
        disabled={loading}
        aria-label={`Ouvrir le document ${title} (${meta.label})`}
        title="Ouvrir le document"
        data-testid="task-document-tile"
        className={`relative w-16 h-16 rounded-[1.5rem] overflow-hidden flex flex-col items-center justify-center gap-0.5 shrink-0 shadow-inner transition-transform hover:scale-105 focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-rdpc-blue disabled:opacity-60 ${meta.toneClass}`}
      >
        {thumbnail.url ? (
          <>
            <img
              src={thumbnail.url}
              alt={title}
              onError={thumbnail.clear}
              className="absolute inset-0 h-full w-full object-cover bg-white"
            />
            <span
              className="absolute bottom-1 left-1/2 -translate-x-1/2 rounded px-1 text-[8px] font-black uppercase tracking-widest bg-white/90"
              aria-hidden="true"
            >
              {meta.label}
            </span>
          </>
        ) : (
          <>
            <span className={`material-symbols-outlined text-2xl${loading ? ' animate-pulse' : ''}`} aria-hidden="true">
              {meta.icon}
            </span>
            <span className="text-[9px] font-black uppercase tracking-widest" aria-hidden="true">{meta.label}</span>
          </>
        )}
      </button>
      {sheet}
    </>
  );
};
