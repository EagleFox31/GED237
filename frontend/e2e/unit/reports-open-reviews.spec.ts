import { test, expect } from '@playwright/test';
import { buildReportsViewModel } from '../../profiles/tenant-admin/pages/reports/reportsViewModel';
import type {
  ReportsDocumentActivityResponse,
  ReportsDocumentActivitySignals,
} from '../../services/resources/reports.api';

// La pastille « Décisions en attente » vient de signals.open_reviews (GET /reports/document-activity),
// pas de la file de revue : l'auditeur, qui n'a pas accès à la file, voit le même nombre.
const activity = (signals: Partial<ReportsDocumentActivitySignals>): ReportsDocumentActivityResponse => ({
  total_active_documents: 0,
  validated_documents: 0,
  archived_documents: 0,
  reviewed_documents: 0,
  by_status: [],
  by_file_type: [],
  by_org_unit: [],
  signals: {
    unclassified_documents: 0,
    documents_missing_information: 0,
    documents_needing_review: 0,
    imports_needing_review: 0,
    open_reviews: 0,
    local_organize_runs: 0,
    local_organize_files: 0,
    local_organize_files_unranged: 0,
    ...signals,
  },
  availability: { by_file_type: true, by_org_unit: true, urgent_documents: true, confidential_documents: true },
});

const build = (documentActivity: ReportsDocumentActivityResponse | null) =>
  buildReportsViewModel({
    tenantMetrics: null,
    documentStats: null,
    workflowStats: null,
    documentActivity,
    workflowActivity: null,
    serviceActivity: null,
  });

const pendingBadge = (vm: ReturnType<typeof build>) =>
  vm.summaryStatus.signals.find((s) => s.label === 'Décisions en attente');

test.describe('Rapports : décisions de classement en attente', () => {
  test('la pastille montre signals.open_reviews, réparti entre imports et documents', () => {
    const vm = build(activity({ open_reviews: 5, imports_needing_review: 2 }));
    expect(pendingBadge(vm)?.value).toBe('5');
    const action = vm.summaryActions.find((a) => a.id === 'reviews');
    expect(action?.count).toBe(5);
    expect(action?.helper).toBe('2 import(s) et 3 document(s) attendent une décision.');
  });

  test('aucune décision ouverte : pas de pastille ni d’action', () => {
    const vm = build(activity({ open_reviews: 0, imports_needing_review: 0 }));
    expect(pendingBadge(vm)).toBeUndefined();
    expect(vm.summaryActions.find((a) => a.id === 'reviews')).toBeUndefined();
  });

  test('rapport indisponible : pas de chiffre inventé', () => {
    expect(pendingBadge(build(null))).toBeUndefined();
  });
});
