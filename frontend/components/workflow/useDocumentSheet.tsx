import { useState } from 'react';

import { api } from '../../services/api';
import type { Document } from '../../types';
import DocumentDetailModal from '../DocumentDetailModal';

/**
 * Ouvre la fiche d'un document (aperçu, historique) à la demande : le document n'est lu qu'au clic.
 * Les erreurs HTTP de lecture passent par le bus global.
 */
export function useDocumentSheet(documentId: string) {
  const [document, setDocument] = useState<Document | null>(null);
  const [loading, setLoading] = useState(false);

  const open = async () => {
    if (loading) return;
    setLoading(true);
    try {
      setDocument(await api.getDocument(documentId));
    } catch {
      // Message déjà publié par le client HTTP.
    } finally {
      setLoading(false);
    }
  };

  const sheet = document ? <DocumentDetailModal document={document} onClose={() => setDocument(null)} /> : null;
  return { open, loading, sheet };
}
