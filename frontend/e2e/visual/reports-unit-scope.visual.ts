// Rapports, admin de service (UNIT001) : vue « service » comme le manager. Pas d'onglet « Synthèse »,
// aucun appel aux compteurs de l'institution (/analytics/tenant, /documents/stats, /workflows/stats,
// /classification-reviews) ; seuls les rapports que le serveur restreint au service sont lus
// (backend/app/services/reports_scope.py). Jeu de démo : son service (DRH) suit 140 documents.
// Mode d'emploi : e2e/visual/README.md.
import { expect, test, type Page } from '@playwright/test';
import type {
  ReportsDocumentActivityResponse,
  ReportsEvolutionResponse,
  ReportsServiceActivityResponse,
  ReportsWorkflowActivityResponse,
} from '../../services/resources/reports.api';
import type { UserProfile } from '../../stores/authStore';
import { mockApi, signInAs, tenantAdminProfile } from './api-mock';
import { expectAllMocked } from './screen-guard';

const unitAdmin = {
  ...tenantAdminProfile,
  id: 'unit',
  label: 'Admin Unité',
  backendRole: 'unit_admin',
  backendRoleLabel: 'Admin Unité',
} satisfies UserProfile;

/** Compteurs réservés à la vue de l'institution : jamais appelés en vue « service ». */
const INSTITUTION_ONLY = [/\/analytics\/tenant$/, /\/documents\/stats$/, /\/workflows\/stats$/, /\/classification-reviews$/];

const noSeries = { documents_created: [], documents_auto_classified: [], documents_needing_review: [] };

const evolution = {
  filters: { tenant_id: 'visual-tenant', date_from: '2026-10-24', date_to: '2026-11-23', granularity: 'week', recursive: true },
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

const documentActivity = {
  total_active_documents: 140,
  validated_documents: 0,
  archived_documents: 0,
  reviewed_documents: 0,
  classified_documents: 140,
  by_status: [],
  by_file_type: [],
  by_org_unit: [],
  signals: {
    unclassified_documents: 0,
    documents_missing_information: 0,
    documents_needing_review: 0,
    imports_needing_review: 0,
    local_organize_runs: 0,
    local_organize_files: 0,
    local_organize_files_unranged: 0,
  },
  availability: { by_file_type: true, by_org_unit: true, urgent_documents: true, confidential_documents: true },
} satisfies ReportsDocumentActivityResponse;

const workflowActivity = {
  active_steps: 0,
  completed_steps: 0,
  rejected_steps: 0,
  open_workflows: 0,
  completed_workflows: 0,
  blocked_workflows_estimated: 0,
  validation_documents: 0,
  by_step: [],
  pending_actions: [],
  slowest_steps: [],
  delay_by_org_unit: [],
  availability: { by_step: true, pending_actions: true, delay_by_org_unit: true },
} satisfies ReportsWorkflowActivityResponse;

// Le serveur ne renvoie que le service de l'utilisateur.
const serviceActivity = {
  services: [
    {
      id: 'drh',
      label: 'DRH',
      documents_total: 140,
      documents_in_progress: 140,
      documents_needing_review: 0,
      open_workflows: 0,
      estimated_delays: 0,
      average_workflow_days: 0,
      active_users: 1,
      inactive_users: 0,
    },
  ],
  total_services: 1,
  overloaded_services: 0,
  services_with_reviews: 0,
  documents_in_progress_total: 140,
  estimated_delays_total: 0,
  availability: {},
} satisfies ReportsServiceActivityResponse;

const openReports = async (page: Page, width: number) => {
  await page.setViewportSize({ width, height: 900 });
  const unmocked = await mockApi(page);
  const reply = async (pattern: RegExp, json: unknown) => page.route(pattern, (route) => route.fulfill({ json }));
  await reply(/\/api\/v1\/reports\/evolution(\?|$)/, evolution);
  await reply(/\/api\/v1\/reports\/document-activity(\?|$)/, documentActivity);
  await reply(/\/api\/v1\/reports\/workflow-activity(\?|$)/, workflowActivity);
  await reply(/\/api\/v1\/reports\/service-activity(\?|$)/, serviceActivity);
  const institutionCalls: string[] = [];
  page.on('request', (request) => {
    const { pathname } = new URL(request.url());
    if (INSTITUTION_ONLY.some((pattern) => pattern.test(pathname))) institutionCalls.push(pathname);
  });
  await signInAs(page, unitAdmin);
  await page.goto('reports');
  return { unmocked, institutionCalls };
};

for (const width of [390, 1440] as const) {
  test(`${width} px — admin de service : vue « service », sans compteurs de l'institution`, async ({ page }, testInfo) => {
    const { unmocked, institutionCalls } = await openReports(page, width);
    const tabs = page.getByRole('tablist', { name: 'Vues des rapports' }).getByRole('tab');
    await expect(tabs.first()).toBeVisible();
    await expect(page.getByRole('tab', { name: /Synthèse/ })).toHaveCount(0);

    await page.getByRole('tab', { name: /Services/ }).click();
    const busiest = page.getByText('Services les plus chargés').locator('..');
    await expect(busiest).toContainText('DRH');
    // Étiquette de la barre (pas une graduation de l'axe) : visible une fois la barre dessinée.
    await expect(busiest.locator('.recharts-label-list')).toHaveText('140');
    const shot = testInfo.outputPath(`rapports-unit-${width}.png`);
    await page.screenshot({ path: shot, fullPage: true });
    await testInfo.attach(`rapports-unit-${width}.png`, { path: shot, contentType: 'image/png' });

    // Les quatre onglets ont été chargés ensemble : aucun n'a demandé les compteurs de l'institution.
    expect(institutionCalls).toEqual([]);
    expectAllMocked(unmocked);
  });
}
