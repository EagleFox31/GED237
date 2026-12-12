// frontend/components/Documents.tsx
import React, { useState, useEffect, useCallback, useMemo, useRef } from 'react';
import { useSearchParams } from 'react-router-dom';

import DocumentDetailModal from './DocumentDetailModal';
import UploadDocumentModal from './UploadDocumentModal';
import { Document, DocumentCategory, formatFileSize, getFileTypeLabel, getStatusLabel, formatDate } from '../types';
import { api } from '../services/api';
import { categoriesApi } from '../services/categories.api';
import { useAuthStore } from '../stores/authStore';
import { pushClientOperationError } from '../lib/errors';
import { onActivationKey } from '../lib/keyboardActivation';

// Profils autorisés à déposer (parité avec « documents, create » de backend/app/core/authz/policy.csv).
// Liste blanche : tout autre profil (lecteur, auditeur, admin unité) ne voit pas l'action.
const CAN_CREATE_DOCUMENT = new Set(['super', 'tenant', 'manager', 'collab']);
// Délai après la dernière frappe avant d'interroger le serveur.
const SEARCH_DEBOUNCE_MS = 300;
// Taille d'une page (les plus récents d'abord) ; « Afficher plus » charge la suivante.
const DOCUMENTS_PAGE_SIZE = 100;

const Documents: React.FC = () => {
  const [selectedDoc, setSelectedDoc] = useState<Document | null>(null);
  const [docs, setDocs] = useState<Document[]>([]);
  // Nombre de documents du périmètre, filtres compris (en-tête X-Total-Count).
  const [total, setTotal] = useState(0);
  const [isLoading, setIsLoading] = useState(true);
  const [isLoadingMore, setIsLoadingMore] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [isUploadModalOpen, setIsUploadModalOpen] = useState(false);
  const profileId = useAuthStore((s) => s.userProfile?.id);
  const canCreate = !!profileId && CAN_CREATE_DOCUMENT.has(profileId);
  const [categories, setCategories] = useState<DocumentCategory[]>([]);
  const [filterCategory, setFilterCategory] = useState<string>('');
  const [filterStatus, setFilterStatus] = useState<string>('');
  // Recherche pilotée par l'URL (`?q=`) via la barre globale du Header.
  const [searchParams, setSearchParams] = useSearchParams();
  const searchQuery = searchParams.get('q') || '';
  const setSearchQuery = (next: string) => {
    const nextParams = new URLSearchParams(searchParams);
    if (next) nextParams.set('q', next);
    else nextParams.delete('q');
    setSearchParams(nextParams, { replace: true });
  };

  // La recherche et le statut sont filtrés par le serveur, sur tout le périmètre de
  // l'utilisateur : filtrer ici ne verrait que la première page (#256).
  const [serverQuery, setServerQuery] = useState(searchQuery.trim());
  useEffect(() => {
    const timer = setTimeout(() => setServerQuery(searchQuery.trim()), SEARCH_DEBOUNCE_MS);
    return () => clearTimeout(timer);
  }, [searchQuery]);

  useEffect(() => {
    // Les catégories ne servent qu'au filtre : leur échec (ex. 403) ne doit pas masquer la liste.
    categoriesApi.list().then(setCategories).catch(() => {
      pushClientOperationError(null, {
        fallbackDetail: 'Catégories indisponibles : le filtre par catégorie est désactivé.',
        errorCode: 'CATEGORIES_UNAVAILABLE',
        severity: 'warning',
      });
    });
  }, []);

  // Recherche, statut et catégorie sont filtrés par le serveur : le total compte tout le périmètre.
  const listFilters = useMemo(
    () => ({ q: serverQuery, status: filterStatus, categoryId: filterCategory }),
    [serverQuery, filterStatus, filterCategory],
  );

  // Seule la dernière requête met la liste à jour (frappe rapide, réponses dans le désordre).
  const latestRequestRef = useRef(0);
  const fetchDocuments = useCallback(async () => {
    latestRequestRef.current += 1;
    const request = latestRequestRef.current;
    setIsLoading(true);
    // A "show more" still pending belongs to the previous list: its button must not stay locked.
    setIsLoadingMore(false);
    setError(null);
    try {
      const page = await api.getDocumentsPage({ ...listFilters, limit: DOCUMENTS_PAGE_SIZE });
      if (request === latestRequestRef.current) {
        setDocs(page.items);
        setTotal(page.total);
      }
    } catch (err) {
      console.error('Failed to fetch documents:', err);
      if (request === latestRequestRef.current) setError('Impossible de charger les documents.');
    } finally {
      if (request === latestRequestRef.current) setIsLoading(false);
    }
  }, [listFilters]);

  const loadMore = async () => {
    const request = latestRequestRef.current;
    setIsLoadingMore(true);
    try {
      const page = await api.getDocumentsPage({ ...listFilters, skip: docs.length, limit: DOCUMENTS_PAGE_SIZE });
      // Filtres changés entre-temps : la page appartient à l'ancienne liste.
      if (request !== latestRequestRef.current) return;
      setDocs((prev) => {
        const known = new Set(prev.map((doc) => doc.id));
        return [...prev, ...page.items.filter((doc) => !known.has(doc.id))];
      });
      setTotal(page.total);
    } catch (err) {
      if (request !== latestRequestRef.current) return;
      pushClientOperationError(err, {
        fallbackDetail: 'Impossible de charger la suite de la liste.',
        errorCode: 'DOCUMENTS_NEXT_PAGE_FAILED',
      });
    } finally {
      if (request === latestRequestRef.current) setIsLoadingMore(false);
    }
  };

  useEffect(() => {
    fetchDocuments();
  }, [fetchDocuments]);

  // `?open=<id>` (résultat de la recherche du bandeau) ouvre la fiche du document.
  const openId = searchParams.get('open');
  useEffect(() => {
    if (!openId) return undefined;
    let cancelled = false;
    api
      .getDocument(openId)
      .then((doc) => {
        if (!cancelled) setSelectedDoc(doc);
      })
      .catch(() => {
        // Erreur HTTP déjà affichée par le bus d'erreurs ; on retire `open` de l'URL
        // pour ne pas réessayer au rechargement. La liste reste utilisable.
        if (cancelled) return;
        setSearchParams(
          (prev) => {
            const nextParams = new URLSearchParams(prev);
            nextParams.delete('open');
            return nextParams;
          },
          { replace: true }
        );
      });
    return () => {
      cancelled = true;
    };
  }, [openId, setSearchParams]);

  const closeDetail = () => {
    setSelectedDoc(null);
    if (!openId) return;
    const nextParams = new URLSearchParams(searchParams);
    nextParams.delete('open');
    setSearchParams(nextParams, { replace: true });
  };

  const getTypeStyle = (fileType: string | null) => {
    const label = getFileTypeLabel(fileType);
    if (label === 'PDF') return 'bg-red-50 text-red-500';
    if (label === 'EXCEL') return 'bg-green-50 text-green-500';
    return 'bg-blue-50 text-blue-500';
  };

  const getTypeIcon = (fileType: string | null) => {
    const label = getFileTypeLabel(fileType);
    if (label === 'PDF') return 'description';
    if (label === 'EXCEL') return 'table_chart';
    if (label === 'IMAGE') return 'image';
    return 'draft';
  };

  const getStatusStyle = (status: string) => {
    if (status === 'validated' || status === 'signed') return 'bg-green-50 text-green-600';
    if (status === 'in_review') return 'bg-blue-50 text-blue-600';
    if (status === 'rejected') return 'bg-red-50 text-red-600';
    return 'bg-slate-50 text-slate-400';
  };

  return (
    <div className="p-8 space-y-6 animate-in slide-in-from-bottom duration-500">
      <div className="flex flex-col gap-6">
        <div className="flex flex-wrap items-center justify-between gap-4">
          <h2 className="text-3xl font-black text-slate-900 tracking-tighter italic uppercase">Explorateur <span className="text-rdpc-blue">GED</span></h2>
          {canCreate && (
          <button
            onClick={() => setIsUploadModalOpen(true)}
            className="flex items-center gap-3 px-6 py-3 bg-rdpc-blue text-white rounded-2xl text-xs font-black uppercase tracking-widest shadow-xl shadow-blue-200 hover:scale-105 transition-transform">
            <span className="material-symbols-outlined text-lg">upload_file</span>
            Nouveau Document
          </button>
          )}
        </div>

        {/* Barre de filtres — la recherche par texte vit dans la navbar globale (?q=). */}
        <div className="glass p-4 rounded-[2rem] border-white flex flex-wrap items-center gap-4">
          {searchQuery && (
            <div className="flex items-center gap-2 px-4 py-3 rounded-2xl border border-blue-100 bg-blue-50/50">
              <span className="material-symbols-outlined text-base text-rdpc-blue">search</span>
              <p className="text-xs text-slate-600 italic">
                <span className="font-bold not-italic text-slate-800">« {searchQuery} »</span>
              </p>
              <button
                type="button"
                onClick={() => setSearchQuery('')}
                className="text-[10px] font-black uppercase tracking-widest text-slate-500 hover:text-rdpc-blue"
              >
                Effacer
              </button>
            </div>
          )}

          <div className="flex min-w-0 max-w-full items-center gap-3 overflow-x-auto pb-1 scrollbar-hide">
            <select
              value={filterCategory}
              onChange={(e) => setFilterCategory(e.target.value)}
              className="px-5 py-4 bg-slate-50 border-none rounded-2xl text-xs font-black uppercase tracking-widest text-slate-500 focus:ring-8 focus:ring-blue-500/5 outline-none cursor-pointer">
              <option value="">Catégorie : Toutes</option>
              {categories.map(cat => (
                <option key={cat.id} value={cat.id}>{cat.name}</option>
              ))}
            </select>
            <select
              value={filterStatus}
              onChange={(e) => setFilterStatus(e.target.value)}
              className="px-5 py-4 bg-slate-50 border-none rounded-2xl text-xs font-black uppercase tracking-widest text-slate-500 focus:ring-8 focus:ring-blue-500/5 outline-none cursor-pointer">
              <option value="">Statut : Tous</option>
              <option value="draft">Brouillon</option>
              <option value="in_review">En Révision</option>
              <option value="validated">Validé</option>
              <option value="archived">Archivé</option>
            </select>
          </div>
        </div>
      </div>

      {isLoading && (
        <div className="flex items-center justify-center py-20">
          <div className="animate-spin rounded-full h-10 w-10 border-b-2 border-rdpc-blue"></div>
        </div>
      )}

      {error && (
        <div className="text-center py-20 text-red-500 font-bold">{error}</div>
      )}

      {!isLoading && !error && docs.length === 0 && (
        <div className="text-center py-20 text-slate-400 font-bold">Aucun document trouvé.</div>
      )}

      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-6">
        {docs.map((doc) => (
          <div
            key={doc.id}
            role="button"
            tabIndex={0}
            onClick={() => setSelectedDoc(doc)}
            onKeyDown={onActivationKey(() => setSelectedDoc(doc))}
            className="glass p-5 rounded-[2.5rem] hover:shadow-2xl hover:-translate-y-2 transition-all group cursor-pointer border border-white flex flex-col gap-5 overflow-hidden relative focus:outline-none focus-visible:ring-4 focus-visible:ring-rdpc-blue/40"
          >
            {/* Effet de brillance au survol */}
            <div className="absolute top-0 -inset-full h-full w-1/2 z-5 block transform -skew-x-12 bg-gradient-to-r from-transparent to-white opacity-0 group-hover:animate-shine group-hover:opacity-10" />

            <div className="flex items-center justify-between">
              <div className={`w-14 h-14 rounded-2xl flex items-center justify-center shadow-inner ${getTypeStyle(doc.mime_type || doc.file_type)}`}>
                <span className="material-symbols-outlined text-3xl font-bold">{getTypeIcon(doc.mime_type || doc.file_type)}</span>
              </div>
              <div className={`text-[9px] font-black px-3 py-1 rounded-full uppercase tracking-widest ${getStatusStyle(doc.status)}`}>
                {getStatusLabel(doc.status)}
              </div>
            </div>

            <div className="flex-1 space-y-1">
              <h4 className="font-bold text-slate-800 line-clamp-1 group-hover:text-rdpc-blue transition-colors text-lg tracking-tight">{doc.title}</h4>
              <div className="flex items-center gap-2">
                {doc.category_name && <span className="px-2 py-0.5 bg-slate-100 text-slate-500 rounded text-[9px] font-black uppercase tracking-tighter">{doc.category_name}</span>}
                <span className="text-[10px] font-medium text-slate-400">V{doc.current_version_number} • {getFileTypeLabel(doc.mime_type || doc.file_type)}</span>
              </div>
            </div>

            <div className="flex items-center justify-between pt-5 border-t border-slate-50">
              <div className="flex items-center gap-2 text-[10px] text-slate-400 font-bold uppercase tracking-widest">
                <span className="material-symbols-outlined text-sm">schedule</span>
                {formatDate(doc.updated_at)}
              </div>
              <span className="text-[10px] font-black text-slate-400">{formatFileSize(doc.file_size)}</span>
            </div>
          </div>
        ))}
      </div>

      {/* Bas de liste : combien sont affichés sur combien, et la suite s'il en reste. */}
      {!isLoading && !error && docs.length > 0 && (
        <div className="flex flex-col items-center gap-3 py-8" data-testid="documents-count">
          <p className="text-sm font-bold text-slate-500">
            {docs.length < total
              ? `${docs.length} sur ${total} documents`
              : `${total} document${total > 1 ? 's' : ''} • fin de la liste`}
          </p>
          {docs.length < total && (
            <button
              type="button"
              onClick={loadMore}
              disabled={isLoadingMore}
              className="px-6 py-3 rounded-2xl bg-slate-100 text-xs font-black uppercase tracking-widest text-slate-600 hover:bg-blue-50 hover:text-rdpc-blue disabled:opacity-50"
            >
              {isLoadingMore ? 'Chargement…' : 'Afficher plus'}
            </button>
          )}
        </div>
      )}

      {selectedDoc && (
        <DocumentDetailModal
          document={selectedDoc}
          onClose={closeDetail}
          onUpdated={(updated) => setDocs((prev) => prev.map((doc) => (doc.id === updated.id ? { ...doc, ...updated } : doc)))}
          onTrashed={() => setDocs((current) => current.filter((d) => d.id !== selectedDoc.id))}
        />
      )}

      {canCreate && isUploadModalOpen && (
        <UploadDocumentModal
          onClose={() => setIsUploadModalOpen(false)}
          onSuccess={() => {
            setIsUploadModalOpen(false);
            fetchDocuments();
          }}
        />
      )}
    </div>
  );
};

export default Documents;
