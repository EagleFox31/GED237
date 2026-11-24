import React from 'react';

import { useDocumentSheet } from './useDocumentSheet';

interface ViewDocumentButtonProps {
  documentId: string;
  className?: string;
}

/**
 * « Voir le document » : ouvre la fiche (aperçu, historique) avant de décider, pour ne pas valider à l'aveugle.
 */
export const ViewDocumentButton: React.FC<ViewDocumentButtonProps> = ({ documentId, className }) => {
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
        className={
          className ??
          'inline-flex items-center gap-1 text-[10px] font-black uppercase tracking-widest text-rdpc-blue hover:underline disabled:opacity-50'
        }
      >
        <span className="material-symbols-outlined text-sm" aria-hidden="true">visibility</span>
        {loading ? 'Ouverture…' : 'Voir le document'}
      </button>
      {sheet}
    </>
  );
};
