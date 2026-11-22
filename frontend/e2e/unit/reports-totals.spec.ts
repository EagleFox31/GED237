import { test, expect } from '@playwright/test';
import { buildReportsViewModel } from '../../profiles/tenant-admin/pages/reports/reportsViewModel';

// Recette rec10 (22/11) : « Documents en cours 702 » pour 351 documents, et
// « Retards estimés » à 0 sur Services contre 47 sur la Synthèse.

const unit = (id: string, inProgress: number, delays: number) => ({
  id,
  label: id,
  documents_total: inProgress,
  documents_in_progress: inProgress,
  documents_needing_review: 0,
  open_workflows: 0,
  estimated_delays: delays,
  average_workflow_days: 0,
  active_users: 0,
  inactive_users: 0,
});

const build = (overrides: Record<string, unknown> = {}) =>
  buildReportsViewModel({
    tenantMetrics: null,
    documentStats: { total: 351, by_status: { draft: 351 } },
    workflowStats: { active_workflow_steps: 4 },
    documentActivity: null,
    workflowActivity: { blocked_workflows_estimated: 2 } as never,
    // The root unit's row already holds its directions: 351 = 140 + 137 + 74.
    serviceActivity: {
      services: [unit('cabinet', 351, 2), unit('drh', 140, 1), unit('daf', 137, 1), unit('dsi', 74, 0)],
      total_services: 4,
      overloaded_services: 4,
      services_with_reviews: 0,
      documents_in_progress_total: 351,
      estimated_delays_total: 2,
      availability: {},
    },
    classificationReviews: [
      { review_status: 'open', review_source: 'document' },
      { review_status: 'open', review_source: 'import_job_item' },
    ] as never,
    ...overrides,
  });

const kpi = (items: { id: string; value: string }[], id: string) =>
  items.find((item) => item.id === id)?.value;

test.describe('rapports : totaux comptés une seule fois', () => {
  test('Services : documents en cours et retards viennent des totaux du serveur', () => {
    const vm = build();
    expect(kpi(vm.serviceKpis, 'services-documents-in-progress')).toBe('351');
    expect(kpi(vm.serviceKpis, 'services-overloaded')).toBe('2');
  });

  test('Synthèse : retards estimés = même mesure que les autres onglets', () => {
    const vm = build();
    expect(kpi(vm.kpis, 'estimated_delay_pressure')).toBe('2');
    const row = vm.rowsByMode.synthese.find((item) => item.id === 'syn-estimated-delays');
    expect(row?.value).toBe(2);
  });

  test('Synthèse : les reprises ouvertes ne comptent pas comme retards', () => {
    const vm = build({ workflowActivity: { blocked_workflows_estimated: 0 } as never });
    expect(kpi(vm.kpis, 'estimated_delay_pressure')).toBe('0');
  });
});
