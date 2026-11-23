import { useCallback, useEffect, useMemo, useState } from 'react';

import type { ClassificationReview, TenantMetrics } from '../../../../types';
import { api } from '../../../../services/api';
import type {
  ReportsDocumentActivityResponse,
  ReportsServiceActivityResponse,
  ReportsWorkflowActivityResponse,
} from '../../../../services/resources/reports.api';
import { buildReportsViewModel } from './reportsViewModel';

/**
 * Portée des données : 'tenant' (admin) charge aussi les compteurs de toute l'institution ;
 * 'unit' (Manager) ne charge que les API /reports/*, limitées au service par le serveur.
 */
export type ReportsScope = 'tenant' | 'unit';

export function useReportsData(scope: ReportsScope = 'tenant') {
  const [tenantMetrics, setTenantMetrics] = useState<TenantMetrics | null>(null);
  const [documentStats, setDocumentStats] = useState<any | null>(null);
  const [workflowStats, setWorkflowStats] = useState<any | null>(null);
  const [classificationReviews, setClassificationReviews] = useState<ClassificationReview[]>([]);
  const [documentActivity, setDocumentActivity] = useState<ReportsDocumentActivityResponse | null>(null);
  const [documentActivityError, setDocumentActivityError] = useState<string | null>(null);
  const [workflowActivity, setWorkflowActivity] = useState<ReportsWorkflowActivityResponse | null>(null);
  const [workflowActivityError, setWorkflowActivityError] = useState<string | null>(null);
  const [serviceActivity, setServiceActivity] = useState<ReportsServiceActivityResponse | null>(null);
  const [serviceActivityError, setServiceActivityError] = useState<string | null>(null);
  const [isLoading, setIsLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  const load = useCallback(async () => {
    setIsLoading(true);
    setError(null);
    setDocumentActivityError(null);
    setWorkflowActivityError(null);
    setServiceActivityError(null);
    try {
      const [
        tenantMetricsResult,
        documentStatsResult,
        workflowStatsResult,
        reviewsResult,
        documentActivityResult,
        workflowActivityResult,
        serviceActivityResult,
      ] = await Promise.allSettled([
        // Compteurs à l'échelle de l'institution : jamais demandés en portée service.
        scope === 'tenant' ? api.getTenantAnalytics() : Promise.resolve(null),
        scope === 'tenant' ? api.getDocumentStats() : Promise.resolve(null),
        scope === 'tenant' ? api.getWorkflowStats() : Promise.resolve(null),
        scope === 'tenant' ? api.getClassificationReviews({ silent: true }) : Promise.resolve([]),
        api.getReportsDocumentActivity(),
        api.getReportsWorkflowActivity(),
        api.getReportsServiceActivity(),
      ]);

      // Un compteur refusé ne fait pas tomber la page : l'auditeur, par exemple, n'a pas accès
      // aux reprises de classement (403). Le compteur manque alors, comme en portée service.
      // La page n'échoue que si aucun appel n'aboutit.
      const coreResults = [tenantMetricsResult, documentStatsResult, workflowStatsResult, reviewsResult];
      const activityResults = [documentActivityResult, workflowActivityResult, serviceActivityResult];
      if ([...coreResults, ...activityResults].every((result) => result.status === 'rejected')) {
        throw new Error('reports_loading_failed');
      }
      coreResults.forEach((result) => {
        if (result.status === 'rejected') console.warn('Reports counter unavailable:', result.reason);
      });

      setTenantMetrics(tenantMetricsResult.status === 'fulfilled' ? tenantMetricsResult.value ?? null : null);
      setDocumentStats(documentStatsResult.status === 'fulfilled' ? documentStatsResult.value ?? null : null);
      setWorkflowStats(workflowStatsResult.status === 'fulfilled' ? workflowStatsResult.value ?? null : null);
      setClassificationReviews(
        reviewsResult.status === 'fulfilled' && Array.isArray(reviewsResult.value) ? reviewsResult.value : [],
      );

      if (documentActivityResult.status === 'fulfilled') {
        setDocumentActivity(documentActivityResult.value ?? null);
      } else {
        console.error('Failed to load document activity snapshot:', documentActivityResult.reason);
        setDocumentActivity(null);
        setDocumentActivityError("Impossible de charger le détail de l'activité documentaire.");
      }

      if (workflowActivityResult.status === 'fulfilled') {
        setWorkflowActivity(workflowActivityResult.value ?? null);
      } else {
        console.error('Failed to load workflow activity snapshot:', workflowActivityResult.reason);
        setWorkflowActivity(null);
        setWorkflowActivityError("Impossible de charger le détail des circuits de traitement.");
      }

      if (serviceActivityResult.status === 'fulfilled') {
        setServiceActivity(serviceActivityResult.value ?? null);
      } else {
        console.error('Failed to load service activity snapshot:', serviceActivityResult.reason);
        setServiceActivity(null);
        setServiceActivityError("Impossible de charger le détail des services.");
      }
    } catch (loadError) {
      console.error('Failed to load reports page data:', loadError);
      setError('Impossible de charger les rapports pour le moment.');
    } finally {
      setIsLoading(false);
    }
  }, [scope]);

  useEffect(() => {
    void load();
  }, [load]);

  const viewModel = useMemo(
    () =>
      buildReportsViewModel({
        tenantMetrics,
        documentStats,
        workflowStats,
        documentActivity,
        workflowActivity,
        serviceActivity,
        classificationReviews,
        scope,
      }),
    [classificationReviews, documentActivity, documentStats, scope, serviceActivity, tenantMetrics, workflowActivity, workflowStats],
  );

  return {
    isLoading,
    error,
    reload: load,
    tenantMetrics,
    documentStats,
    workflowStats,
    documentActivity,
    documentActivityError,
    workflowActivity,
    workflowActivityError,
    serviceActivity,
    serviceActivityError,
    classificationReviews,
    viewModel,
  };
}
