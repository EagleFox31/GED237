// Rapports, vue « service » (admin de service UNIT001, manager MGR001) : les mêmes cartes que l'institution,
// calculées sur les réponses /reports/* que le serveur limite au service (backend/app/services/reports_scope.py).
// Titre « Votre service : … », nombre brut à côté du taux, ni nombre de services ni services à revoir.
// Aucun appel aux compteurs de l'institution (/analytics/tenant, /documents/stats, /workflows/stats,
// /classification-reviews). Jeu de démo : UNIT001 140 / 140 / 0 / 0 ; MGR001 137 / 135 / 2 / 2.
// Mode d'emploi : e2e/visual/README.md.
import { expect, test, type Page, type TestInfo } from '@playwright/test';
import type {
  ReportsDocumentActivityResponse,
  ReportsEvolutionResponse,
  ReportsServiceActivityItem,
  ReportsServiceActivityResponse,
  ReportsWorkflowActivityResponse,
} from '../../services/resources/reports.api';
import type { UserProfile } from '../../stores/authStore';
import { mockApi, signInAs, tenantAdminProfile } from './api-mock';
import { expectAllMocked } from './screen-guard';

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

const service = (id: string, label: string, total: number, inProgress: number): ReportsServiceActivityItem => ({
  id,
  label,
  documents_total: total,
  documents_in_progress: inProgress,
  documents_needing_review: 0,
  open_workflows: 0,
  estimated_delays: 0,
  average_workflow_days: 0,
  active_users: 1,
  inactive_users: 0,
});

interface ServiceCase {
  who: string;
  profile: UserProfile;
  /** Ce que le serveur renvoie pour ce compte, déjà limité à son service. */
  counts: { total: number; classified: number; inProgress: number; toClassify: number };
  services: ReportsServiceActivityItem[];
  expected: { title: string; rate: string; detail: string };
}

const CASES: ServiceCase[] = [
  {
    who: 'admin de service (UNIT001)',
    // Son service est retrouvé par son identifiant d'unité.
    profile: {
      ...tenantAdminProfile,
      id: 'unit',
      label: 'Admin Unité',
      backendRole: 'unit_admin',
      backendRoleLabel: 'Admin Unité',
      orgUnitId: 'drh',
    },
    counts: { total: 140, classified: 140, inProgress: 0, toClassify: 0 },
    services: [service('drh', 'DRH', 140, 0)],
    expected: { title: 'Votre service : DRH', rate: '100%', detail: '(140 / 140)' },
  },
  {
    who: 'manager (MGR001)',
    // Unité absente de la liste : le service qui suit le plus de documents (il contient ses sous-services).
    profile: {
      ...tenantAdminProfile,
      id: 'manager',
      label: 'Manager',
      backendRole: 'manager',
      backendRoleLabel: 'Manager',
      orgUnitId: 'unite-inconnue',
    },
    counts: { total: 137, classified: 135, inProgress: 2, toClassify: 2 },
    services: [service('daf-compta', 'Comptabilité', 20, 1), service('daf', 'DAF', 137, 2)],
    expected: { title: 'Votre service : DAF', rate: '99%', detail: '(135 / 137)' },
  },
];

const documentActivityFor = ({ counts }: ServiceCase): ReportsDocumentActivityResponse => ({
  total_active_documents: counts.total,
  validated_documents: 0,
  archived_documents: 0,
  reviewed_documents: 0,
  classified_documents: counts.classified,
  in_progress_documents: counts.inProgress,
  to_classify_documents: counts.toClassify,
  by_status: [],
  by_file_type: [],
  by_org_unit: [],
  signals: {
    unclassified_documents: counts.toClassify,
    documents_missing_information: 0,
    documents_needing_review: 0,
    imports_needing_review: 0,
    local_organize_runs: 0,
    local_organize_files: 0,
    local_organize_files_unranged: 0,
  },
  availability: { by_file_type: true, by_org_unit: true, urgent_documents: true, confidential_documents: true },
});

const serviceActivityFor = ({ services, counts }: ServiceCase): ReportsServiceActivityResponse => ({
  services,
  total_services: services.length,
  overloaded_services: 0,
  services_with_reviews: 0,
  documents_in_progress_total: counts.inProgress,
  estimated_delays_total: 0,
  availability: {},
});

const openReports = async (page: Page, width: number, scenario: ServiceCase) => {
  await page.setViewportSize({ width, height: 900 });
  const unmocked = await mockApi(page);
  const reply = async (pattern: RegExp, json: unknown) => page.route(pattern, (route) => route.fulfill({ json }));
  await reply(/\/api\/v1\/reports\/evolution(\?|$)/, evolution);
  await reply(/\/api\/v1\/reports\/document-activity(\?|$)/, documentActivityFor(scenario));
  await reply(/\/api\/v1\/reports\/workflow-activity(\?|$)/, workflowActivity);
  await reply(/\/api\/v1\/reports\/service-activity(\?|$)/, serviceActivityFor(scenario));
  const institutionCalls: string[] = [];
  page.on('request', (request) => {
    const { pathname } = new URL(request.url());
    if (INSTITUTION_ONLY.some((pattern) => pattern.test(pathname))) institutionCalls.push(pathname);
  });
  await signInAs(page, scenario.profile);
  await page.goto('reports');
  return { unmocked, institutionCalls };
};

const shoot = async (page: Page, testInfo: TestInfo, name: string) => {
  const shot = testInfo.outputPath(name);
  await page.screenshot({ path: shot, fullPage: true });
  await testInfo.attach(name, { path: shot, contentType: 'image/png' });
};

for (const width of [390, 1440] as const) {
  for (const scenario of CASES) {
    test(`${width} px — ${scenario.who} : synthèse de son service, sans compteurs de l'institution`, async ({ page }, testInfo) => {
      const { unmocked, institutionCalls } = await openReports(page, width, scenario);
      const { counts, expected } = scenario;

      await expect(page.getByRole('tab', { name: /Synthèse/ })).toHaveAttribute('aria-selected', 'true');
      await expect(page.getByRole('heading', { name: expected.title })).toBeVisible();
      const region = page.getByRole('region', { name: 'Indicateurs principaux' });
      const cards = region.locator('article');
      await expect(cards).toHaveCount(8);
      const card = (label: string) => cards.filter({ has: page.locator('p', { hasText: new RegExp(`^${label}$`) }) });
      await expect(card('Documents suivis')).toContainText(String(counts.total));
      await expect(card('Documents classés')).toContainText(String(counts.classified));
      await expect(card('Documents en cours')).toContainText(String(counts.inProgress));
      await expect(card('À ranger')).toContainText(String(counts.toClassify));
      await expect(card('Taux de traitement')).toContainText(`${expected.rate}${expected.detail}`);
      await expect(region.getByText(/institution/i)).toHaveCount(0);

      // Pas de défilement horizontal, rien ne sort des cartes : le nombre brut tient à côté du taux.
      const overflow = await page.evaluate(() => document.documentElement.scrollWidth - window.innerWidth);
      expect.soft(overflow, 'défilement horizontal (px)').toBeLessThanOrEqual(0);
      for (const item of await cards.all()) {
        const cut = await item.evaluate((el) =>
          Math.max(el.scrollWidth - el.clientWidth, ...[...el.querySelectorAll('p')].map((p) => p.scrollWidth - p.clientWidth)),
        );
        const name = (await item.innerText()).split('\n')[0];
        expect.soft(cut, `débordement dans « ${name} » (px)`).toBeLessThanOrEqual(0);
      }
      await shoot(page, testInfo, `rapports-${scenario.profile.id}-${width}.png`);

      await page.getByRole('tab', { name: /Services/ }).click();
      await expect(page.getByText('Services suivis', { exact: true })).toHaveCount(0);
      await expect(page.getByText('Services à revoir', { exact: true })).toHaveCount(0);
      const busiest = page.getByText('Services les plus chargés').locator('..');
      // Sans document en cours (UNIT001 : 0), le graphique affiche son état vide au lieu du service.
      await expect(busiest).toContainText(
        counts.inProgress === 0
          ? 'Aucun document en cours n’est encore visible par service.'
          : scenario.services[0]!.label,
      );

      // Les quatre onglets ont été chargés ensemble : aucun n'a demandé les compteurs de l'institution.
      expect(institutionCalls).toEqual([]);
      expectAllMocked(unmocked);
    });
  }
}
