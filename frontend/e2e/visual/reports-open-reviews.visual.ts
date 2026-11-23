// Rapports sur API simulée : la pastille « Décisions en attente » lit signals.open_reviews
// (GET /reports/document-activity), et l'écran n'appelle jamais la file de revue (403 pour l'auditeur).
import { expect, test, type Page } from '@playwright/test';
import type {
  ReportsDocumentActivityResponse,
  ReportsEvolutionResponse,
  ReportsServiceActivityResponse,
  ReportsWorkflowActivityResponse,
} from '../../services/resources/reports.api';
import { mockApi, tenantAdminProfile } from './api-mock';
import { expectAllMocked } from './screen-guard';

const REVIEWS_API = /\/api\/v1\/classification-reviews(\/|\?|$)/;

const documentActivity = {
  total_active_documents: 12,
  validated_documents: 4,
  archived_documents: 2,
  reviewed_documents: 1,
  by_status: [],
  by_file_type: [],
  by_org_unit: [],
  signals: {
    unclassified_documents: 0,
    documents_missing_information: 0,
    documents_needing_review: 3,
    imports_needing_review: 1,
    open_reviews: 4,
    local_organize_runs: 0,
    local_organize_files: 0,
    local_organize_files_unranged: 0,
  },
  availability: { by_file_type: true, by_org_unit: true, urgent_documents: false, confidential_documents: false },
} satisfies ReportsDocumentActivityResponse;

const workflowActivity = {
  active_steps: 0,
  completed_steps: 0,
  rejected_steps: 0,
  open_workflows: 0,
  completed_workflows: 0,
  blocked_workflows_estimated: 0,
  by_step: [],
  pending_actions: [],
  slowest_steps: [],
  delay_by_org_unit: [],
  availability: { by_step: true, pending_actions: true, delay_by_org_unit: true },
} satisfies ReportsWorkflowActivityResponse;

const serviceActivity = {
  services: [],
  total_services: 0,
  overloaded_services: 0,
  services_with_reviews: 0,
  availability: {},
} satisfies ReportsServiceActivityResponse;

const noSeries = { documents_created: [], documents_auto_classified: [], documents_needing_review: [] };
const evolution = {
  filters: {
    tenant_id: tenantAdminProfile.tenantId,
    date_from: '2026-01-01',
    date_to: '2026-01-31',
    granularity: 'week',
    recursive: false,
  },
  series: { ...noSeries, imports_completed: [], workflow_steps_completed: [], workflow_steps_rejected: [] },
  totals: {
    documents_created: 0,
    documents_auto_classified: 0,
    documents_needing_review: 0,
    imports_completed: 0,
    workflow_steps_completed: 0,
    workflow_steps_rejected: 0,
  },
  breakdowns: { org_units: noSeries, domains: [], activities: [], imports: [] },
} satisfies ReportsEvolutionResponse;

async function mockReports(page: Page): Promise<string[]> {
  const unmocked = await mockApi(page);
  // Routes ajoutées après la maquette : Playwright essaie la plus récente d'abord.
  await page.route('**/api/v1/authz/me/permissions**', (route) => route.fulfill({ json: {} }));
  await page.route('**/api/v1/workflows/pending', (route) => route.fulfill({ json: [] }));
  await page.route('**/api/v1/documents/stats**', (route) => route.fulfill({ json: { total: 12, by_status: {} } }));
  await page.route('**/api/v1/workflows/stats**', (route) =>
    route.fulfill({ json: { active_workflow_steps: 0, completed_workflow_steps: 0 } }),
  );
  await page.route('**/api/v1/reports/evolution**', (route) => route.fulfill({ json: evolution }));
  await page.route('**/api/v1/reports/document-activity**', (route) => route.fulfill({ json: documentActivity }));
  await page.route('**/api/v1/reports/workflow-activity**', (route) => route.fulfill({ json: workflowActivity }));
  await page.route('**/api/v1/reports/service-activity**', (route) => route.fulfill({ json: serviceActivity }));
  return unmocked;
}

const PROFILES = [
  ['admin tenant', tenantAdminProfile],
  ['auditeur', { ...tenantAdminProfile, id: 'audit', label: 'Auditeur', backendRole: 'auditor', backendRoleLabel: 'Auditeur' }],
] as const;

for (const [name, profile] of PROFILES) {
  test(`rapports (${name}) : « Décisions en attente » vient du rapport, aucun appel à la file de revue`, async ({ page }) => {
    const unmocked = await mockReports(page);
    const reviewCalls: string[] = [];
    page.on('request', (r) => {
      if (REVIEWS_API.test(r.url())) reviewCalls.push(r.url());
    });
    await page.addInitScript((p) => {
      for (const key of ['access_token', 'refresh_token', 'token']) sessionStorage.setItem(key, 'visual-capture-token');
      sessionStorage.setItem('user_profile', JSON.stringify(p));
    }, profile);
    const activityLoaded = page.waitForResponse((r) => r.url().includes('/reports/document-activity'));
    await page.goto('reports');
    await activityLoaded;

    const badge = page.getByText('Décisions en attente', { exact: true });
    await expect(badge).toBeVisible();
    await expect(badge.locator('..')).toHaveText(/^4\s*Décisions en attente$/);
    expect(reviewCalls).toEqual([]);
    expectAllMocked(unmocked);
  });
}
