// frontend/services/resources/documents.api.ts
//
// Domaine : documents (CRUD, versions, workspace, needs-review, reviews,
//           audit logs, ingestion répertoire, démarrage workflow).
// SRP : change uniquement si le contrat /documents/* ou /classification-reviews/* évolue.

import { API_URL } from '../../constants';
import { apiCall, apiCallVoid, apiCallBlob, fetchWithRefresh, getHeaders, type ApiCallOptions } from '../http/client';
import { buildApiError } from '../http/errorAdapter';
import type {
    Document,
    ClassificationReview,
    ResolveClassificationReviewPayload,
    ResolveClassificationReviewResponse,
} from '../../types';

export interface IngestWatchFolderRun {
    path: string;
    found: number;
    imported: number;
    skipped: number;
    errors: number;
}

export interface IngestWatchStatus {
    enabled: boolean;
    interval_seconds: number;
    last_run: { at: string; folders: IngestWatchFolderRun[] } | null;
}

// ── DTOs locaux ─────────────────────────────────────────────────────────────

export interface ResolveReviewPayload {
    target_folder_id: string;
    document_category_id?: string;
    comment?: string;
    resolution_reason?: string;
    new_filename?: string;
    mark_as_resolved: boolean;
    create_rule_suggestion?: boolean;
}

export interface TrashPage {
    items: Document[];
    /** Nombre total d'éléments dans la corbeille visible par l'utilisateur (en-tête X-Total-Count). */
    total: number;
}

export interface TrashEmptyResult {
    purged: number;
    remaining: number;
}

// 404 : document déjà purgé, restauré ailleurs, ou hors du périmètre de l'utilisateur (#247).
const TRASH_MESSAGES: ApiCallOptions = {
    statusMessages: {
        403: "Vous n'avez pas le droit de faire cette action.",
        404: "Ce document n'est plus dans la corbeille ou ne vous est pas accessible.",
    },
};

// ── Helpers ─────────────────────────────────────────────────────────────────

const orgUnitQuery = (orgUnitId?: string, recursive = false): string => {
    const p = new URLSearchParams();
    if (orgUnitId) p.set('org_unit_id', orgUnitId);
    if (recursive) p.set('recursive', 'true');
    const qs = p.toString();
    return qs ? `?${qs}` : '';
};

export interface DocumentListParams {
    status?: string;
    q?: string;
    categoryId?: string;
    skip?: number;
    limit?: number;
}

export interface DocumentsPage {
    items: Document[];
    /** Total après filtres, avant pagination. */
    total: number;
}

const documentListQuery = (params: DocumentListParams): string => {
    const q = new URLSearchParams();
    if (params.status) q.append('status', params.status);
    // Recherche côté serveur, sur tout le périmètre de l'utilisateur (titre, mots-clés, classement).
    if (params.q?.trim()) q.append('q', params.q.trim());
    if (params.categoryId) q.append('category_id', params.categoryId);
    if (typeof params.skip === 'number') q.append('skip', String(params.skip));
    if (typeof params.limit === 'number') q.append('limit', String(params.limit));
    const qs = q.toString();
    return qs ? `?${qs}` : '';
};

// ── API ─────────────────────────────────────────────────────────────────────

export const documentsApi = {
    // ── CRUD ──────────────────────────────────────────────────────────────

    uploadDocument: (formData: FormData): Promise<Document> =>
        apiCall<Document>(
            '/documents/upload',
            { method: 'POST', body: formData },
            'Upload du document impossible',
        ),

    getDocuments: (params: DocumentListParams = {}): Promise<Document[]> =>
        apiCall<Document[]>(
            `/documents${documentListQuery(params)}`,
            {},
            'Récupération des documents impossible',
        ),

    /** Une page de la liste + le total après filtres (en-tête X-Total-Count). */
    getDocumentsPage: async (params: DocumentListParams = {}): Promise<DocumentsPage> => {
        const response = await fetchWithRefresh(`${API_URL}/documents${documentListQuery(params)}`, {
            headers: getHeaders(false),
        });
        if (!response.ok) throw await buildApiError(response, 'Récupération des documents impossible');
        const items = (await response.json()) as Document[];
        const header = response.headers.get('X-Total-Count');
        const total = header === null ? NaN : Number(header);
        return { items, total: Number.isInteger(total) && total >= 0 ? total : items.length };
    },

    // `silent` : lecture de complément (motif de rejet d'une carte), aucune erreur affichée.
    getDocument: (id: string, options: ApiCallOptions = {}): Promise<Document> =>
        apiCall<Document>(`/documents/${id}`, {}, 'Lecture du document impossible', options),

    /**
     * Récupère le contenu binaire d'un document avec authentification (JWT).
     * - disposition='inline' (défaut) : pour l'aperçu (image, pdf.js…) via URL.createObjectURL
     * - disposition='attachment' : force le téléchargement (Content-Disposition attachment)
     * Le caller est responsable d'appeler URL.revokeObjectURL au démontage pour
     * éviter les fuites mémoire.
     */
    getDocumentContentBlob: (
        id: string,
        disposition: 'inline' | 'attachment' = 'inline',
    ): Promise<Blob> =>
        apiCallBlob(
            `/documents/${id}/content?disposition=${disposition}`,
            {},
            'Téléchargement du contenu impossible',
        ),

    /**
     * Vignette légère (image ou 1re page de PDF) d'un document, sans entrée de consultation dans l'audit.
     * Silencieuse : l'appelant affiche une tuile de repli si elle manque (404) ou échoue.
     */
    getDocumentThumbnailBlob: (id: string): Promise<Blob> =>
        apiCallBlob(`/documents/${id}/thumbnail`, {}, 'Vignette indisponible', { silent: true }),

    updateDocument: (id: string, data: Partial<Document>): Promise<Document> =>
        apiCall<Document>(
            `/documents/${id}`,
            { method: 'PATCH', body: JSON.stringify(data) },
            'Mise à jour du document impossible',
        ),

    /** Met le document à la corbeille (rien n'est supprimé définitivement ici). */
    deleteDocument: async (id: string): Promise<true> => {
        await apiCallVoid(`/documents/${id}`, { method: 'DELETE' }, 'Suppression du document impossible', {
            statusMessages: { 403: 'Vous ne pouvez pas supprimer ce document.' },
        });
        return true;
    },

    // ── Corbeille ─────────────────────────────────────────────────────────

    getTrashPage: async (skip = 0, limit = 50): Promise<TrashPage> => {
        const response = await fetchWithRefresh(`${API_URL}/documents/trash?skip=${skip}&limit=${limit}`, {
            headers: getHeaders(false),
        });
        if (!response.ok) throw await buildApiError(response, 'Récupération de la corbeille impossible');
        const items = (await response.json()) as Document[];
        const header = response.headers.get('X-Total-Count');
        const total = header === null ? NaN : Number(header);
        return { items, total: Number.isInteger(total) && total >= 0 ? total : items.length };
    },

    restoreDocument: async (id: string): Promise<true> => {
        await apiCallVoid(`/documents/${id}/restore`, { method: 'POST' }, 'Restauration impossible', TRASH_MESSAGES);
        return true;
    },

    purgeDocument: async (id: string): Promise<true> => {
        await apiCallVoid(`/documents/${id}/purge`, { method: 'DELETE' }, 'Suppression définitive impossible', TRASH_MESSAGES);
        return true;
    },

    /** Un lot par appel : rappeler tant que `remaining` > 0. */
    emptyTrash: (): Promise<TrashEmptyResult> =>
        apiCall<TrashEmptyResult>(
            '/documents/trash/empty',
            { method: 'POST', body: JSON.stringify({}) },
            'Vidage de la corbeille impossible',
            TRASH_MESSAGES,
        ),

    // ── Versions ──────────────────────────────────────────────────────────

    getDocumentVersions: (id: string): Promise<any[]> =>
        apiCall<any[]>(`/documents/${id}/versions`, {}, 'Récupération des versions impossible'),

    /** Corrected file of a returned or rejected document (409 if identical to an existing version). */
    uploadDocumentVersion: (id: string, file: File, changeNote?: string, options: ApiCallOptions = {}): Promise<unknown> => {
        const form = new FormData();
        form.append('file', file);
        if (changeNote?.trim()) form.append('change_note', changeNote.trim());
        return apiCall<unknown>(
            `/documents/${id}/versions`,
            { method: 'POST', body: form },
            'Envoi de la version corrigée impossible',
            options,
        );
    },

    // ── Stats ─────────────────────────────────────────────────────────────

    getDocumentStats: (tenantId?: string): Promise<any> => {
        const qs = tenantId ? `?tenant_id=${tenantId}` : '';
        return apiCall<any>(`/documents/stats${qs}`, {}, 'Récupération des statistiques impossible');
    },

    // ── Workspace / Spaces ────────────────────────────────────────────────

    getWorkspaceDocuments: (orgUnitId?: string, recursive = false): Promise<Document[]> =>
        apiCall<Document[]>(
            `/documents/workspace${orgUnitQuery(orgUnitId, recursive)}`,
            {},
            'Récupération du workspace impossible',
        ),

    // ── Needs Review & Classification Reviews ─────────────────────────────

    // any[] : surface réelle plus riche que Document (suggested_rule, arbitration_reason…).
    // Les consommateurs raffinent vers leur propre sous-type local.
    getNeedsReviewDocuments: (): Promise<any[]> =>
        apiCall<any[]>('/documents/needs-review', {}, 'Récupération des documents en revue impossible'),

    // `silent` : compteur d'appoint des rapports, que l'auditeur (sans droit `classification_reviews`) ne peut pas lire.
    getClassificationReviews: (options: ApiCallOptions = {}): Promise<ClassificationReview[]> =>
        apiCall<ClassificationReview[]>('/classification-reviews', {}, 'Récupération des revues impossible', options),

    // payload: any (au lieu de ResolveReviewPayload strict) — les consommateurs
    // construisent souvent un sous-ensemble (target_folder_id optionnel selon le cas).
    resolveReview: (id: string, payload: any): Promise<any> =>
        apiCall<any>(
            `/documents/${id}/resolve-review`,
            { method: 'POST', body: JSON.stringify(payload) },
            'Résolution de la revue impossible',
        ),

    resolveClassificationReview: (
        id: string,
        payload: ResolveClassificationReviewPayload,
    ): Promise<ResolveClassificationReviewResponse> =>
        apiCall<ResolveClassificationReviewResponse>(
            `/classification-reviews/${id}/resolve`,
            { method: 'POST', body: JSON.stringify(payload) },
            'Résolution de la revue de classement impossible',
        ),

    // ── Audit logs par document ───────────────────────────────────────────

    getDocumentAuditLogs: (id: string): Promise<any[]> =>
        apiCall<any[]>(`/documents/${id}/audit-logs`, {}, 'Récupération des logs impossible'),

    // ── Ingestion répertoire ──────────────────────────────────────────────

    ingestDirectory: (
        directoryPath: string,
        recursive = true,
        documentCategoryId?: string,
        processingMode: 'archive' | 'process' = 'process',
    ): Promise<any> =>
        apiCall<any>(
            '/documents/ingest-directory',
            {
                method: 'POST',
                body: JSON.stringify({
                    directory_path: directoryPath,
                    recursive,
                    document_category_id: documentCategoryId ?? null,
                    processing_mode: processingMode,
                }),
            },
            'Ingestion du répertoire impossible',
        ),

    // ── Surveillance de dossier ───────────────────────────────────────────

    getIngestWatchStatus: (): Promise<IngestWatchStatus> =>
        apiCall<IngestWatchStatus>(
            '/documents/ingest-watch/status',
            {},
            "Lecture de l'état de la surveillance impossible",
        ),

    // ── Démarrage workflow ────────────────────────────────────────────────

    startDocumentWorkflow: (documentId: string): Promise<any> =>
        apiCall<any>(
            `/documents/${documentId}/start-workflow`,
            { method: 'POST' },
            'Lancement du circuit impossible',
        ),
};
