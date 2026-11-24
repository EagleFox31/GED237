// Rapports, onglet « Synthèse » : les huit cartes (dont « Documents classés », « À ranger » et « Validations »)
// tiennent dans la largeur à 390 px et à 1440 px. Contrôles « soft » : la capture est jointe au rapport
// même si une carte déborde. Réponses simulées au format du serveur. Mode d'emploi : e2e/visual/README.md.
import { expect, test, type Page, type TestInfo } from '@playwright/test';
import type {
  ReportsDocumentActivityResponse,
  ReportsEvolutionResponse,
  ReportsServiceActivityResponse,
  ReportsWorkflowActivityResponse,
} from '../../services/resources/reports.api';
import { mockApi, signInAs, signInAsTenantAdmin, tenantAdminProfile } from './api-mock';
import { expectAllMocked } from './screen-guard';

const KPI_LABELS = [
  'Documents suivis',
  'Documents classés',
  'À ranger',
  'Documents en cours',
  'Documents traités',
  'Validations',
  'Retards estimés',
  'Taux de traitement',
];

const noSeries = {
  documents_created: [],
  documents_auto_classified: [],
  documents_needing_review: [],
};

const evolution = {
  filters: {
    tenant_id: 'visual-tenant',
    date_from: '2026-10-24',
    date_to: '2026-11-23',
    granularity: 'week',
    recursive: true,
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

const documentActivity = {
  total_active_documents: 351,
  validated_documents: 40,
  archived_documents: 10,
  reviewed_documents: 5,
  classified_documents: 349,
  in_progress_documents: 7,
  to_classify_documents: 2,
  by_status: [],
  by_file_type: [],
  by_org_unit: [],
  signals: {
    unclassified_documents: 2,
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
  active_steps: 4,
  completed_steps: 20,
  rejected_steps: 1,
  open_workflows: 4,
  completed_workflows: 8,
  blocked_workflows_estimated: 0,
  validation_documents: 12,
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
  documents_in_progress_total: 0,
  estimated_delays_total: 0,
  availability: {},
} satisfies ReportsServiceActivityResponse;

const mockReports = async (page: Page) => {
  const unmocked = await mockApi(page);
  const reply = async (pattern: RegExp, json: unknown) =>
    page.route(pattern, (route) => route.fulfill({ json }));
  await reply(/\/api\/v1\/reports\/evolution(\?|$)/, evolution);
  await reply(/\/api\/v1\/reports\/document-activity(\?|$)/, documentActivity);
  await reply(/\/api\/v1\/reports\/workflow-activity(\?|$)/, workflowActivity);
  await reply(/\/api\/v1\/reports\/service-activity(\?|$)/, serviceActivity);
  await reply(/\/api\/v1\/documents\/stats(\?|$)/, { total: 351, by_status: { draft: 300, validated: 40, archived: 11 } });
  await reply(/\/api\/v1\/workflows\/stats(\?|$)/, { active_workflow_steps: 4, completed_workflow_steps: 20 });
  await reply(/\/api\/v1\/classification-reviews(\?|$)/, []);
  return unmocked;
};

const kpiCards = (page: Page) => page.getByRole('region', { name: 'Indicateurs principaux' }).locator('article');

const openSummary = async (page: Page, signIn: (page: Page) => Promise<void> = signInAsTenantAdmin) => {
  await signIn(page);
  await page.goto('reports');
  const cards = kpiCards(page);
  await expect(cards).toHaveCount(KPI_LABELS.length);
  await expect(cards.filter({ hasText: 'Documents classés' })).toContainText('349');
  await expect(cards.filter({ hasText: 'Validations' })).toContainText('12');
  await expect(cards.filter({ hasText: 'À ranger' })).toContainText('2');
  await expect(cards.filter({ hasText: 'Documents en cours' })).toContainText('7');
  await expect(cards.filter({ hasText: 'Taux de traitement' })).toContainText('99%');
  return cards;
};

/** Ordre des cartes, pas de défilement horizontal, aucun texte qui sort de sa carte. */
const expectCardsFit = async (page: Page) => {
  const cards = kpiCards(page);
  // textContent : le libellé tel qu'écrit, avant la mise en majuscules par le CSS.
  const labels = await cards.evaluateAll((els) => els.map((el) => el.querySelector('p')?.textContent?.trim()));
  expect.soft(labels).toEqual(KPI_LABELS);
  const overflow = await page.evaluate(() => document.documentElement.scrollWidth - window.innerWidth);
  expect.soft(overflow, 'défilement horizontal (px)').toBeLessThanOrEqual(0);
  for (const card of await cards.all()) {
    const cut = await card.evaluate((el) =>
      Math.max(el.scrollWidth - el.clientWidth, ...[...el.querySelectorAll('p')].map((p) => p.scrollWidth - p.clientWidth)),
    );
    expect.soft(cut, `débordement dans « ${(await card.innerText()).split('\n')[0]} » (px)`).toBeLessThanOrEqual(0);
  }
};

/** Rangées de cartes : nombre de cartes par ligne, d'après leur position verticale. */
const cardsPerRow = async (page: Page) => {
  const tops = await kpiCards(page).evaluateAll((els) => els.map((el) => Math.round(el.getBoundingClientRect().top)));
  const rows = new Map<number, number>();
  for (const top of tops) rows.set(top, (rows.get(top) ?? 0) + 1);
  return [...rows.values()];
};

const attachShot = async (page: Page, testInfo: TestInfo, name: string) => {
  const path = testInfo.outputPath(name);
  await page.screenshot({ path, fullPage: true });
  await testInfo.attach(name, { path, contentType: 'image/png' });
};

test('petit écran 390×844 : les huit cartes, une par ligne, sans débordement', async ({ page }, testInfo) => {
  await page.setViewportSize({ width: 390, height: 844 });
  const unmocked = await mockReports(page);
  await openSummary(page);
  await expectCardsFit(page);
  expect.soft(await cardsPerRow(page)).toEqual([1, 1, 1, 1, 1, 1, 1, 1]);
  await attachShot(page, testInfo, 'synthese-390.png');
  expectAllMocked(unmocked);
});

test('grand écran 1440×900 : quatre cartes puis quatre, sans débordement', async ({ page }, testInfo) => {
  await page.setViewportSize({ width: 1440, height: 900 });
  const unmocked = await mockReports(page);
  await openSummary(page);
  await expectCardsFit(page);
  expect.soft(await cardsPerRow(page)).toEqual([4, 4]);
  await attachShot(page, testInfo, 'synthese-1440.png');
  expectAllMocked(unmocked);
});

// L'auditeur n'a pas accès aux reprises de classement (403) : la page s'affiche quand même,
// avec les compteurs auxquels il a droit, au lieu de « Impossible de charger les rapports ».
test('auditeur : un compteur refusé (403) ne fait pas tomber la page', async ({ page }, testInfo) => {
  await page.setViewportSize({ width: 1440, height: 900 });
  const unmocked = await mockReports(page);
  await page.route(/\/api\/v1\/classification-reviews(\?|$)/, (route) =>
    route.fulfill({ status: 403, json: { detail: 'Privileges insuffisants' } }));
  const auditor = { ...tenantAdminProfile, id: 'audit', label: 'Auditeur', backendRole: 'auditor', backendRoleLabel: 'Auditeur' };
  await openSummary(page, (p) => signInAs(p, auditor));
  await expect(page.getByText('Impossible de charger les rapports pour le moment.')).toHaveCount(0);
  // Refus attendu pour ce rôle : aucune alerte « Privileges insuffisants ».
  await expect(page.getByText('Privileges insuffisants')).toHaveCount(0);
  await attachShot(page, testInfo, 'synthese-auditeur-1440.png');
  expectAllMocked(unmocked);
});

// Fenêtre « Générer un rapport » sur un écran de portable : sans hauteur bornée, le bas de la fenêtre
// sortait de l'écran et Générer / Annuler n'étaient plus atteignables (aucun défilement possible).
for (const size of [{ width: 1152, height: 720 }, { width: 1366, height: 768 }]) {
  test(`fenêtre « Générer un rapport » ${size.width}×${size.height} : Générer et Annuler atteignables`, async ({ page }, testInfo) => {
    await page.setViewportSize(size);
    const unmocked = await mockReports(page);
    await openSummary(page);
    await page.getByRole('button', { name: 'Générer un rapport' }).click();
    await expect(page.getByRole('heading', { name: 'Générer un rapport' })).toBeVisible();
    for (const name of ['Générer', 'Annuler']) {
      const button = page.getByRole('button', { name, exact: true });
      await button.scrollIntoViewIfNeeded();
      const box = await button.boundingBox();
      expect(box, `${name} : position`).not.toBeNull();
      if (!box) continue;
      expect(box.y, `${name} : haut dans l'écran`).toBeGreaterThanOrEqual(0);
      expect(box.y + box.height, `${name} : bas dans l'écran`).toBeLessThanOrEqual(size.height);
      // Rien ne recouvre le bouton : c'est lui qui reçoit un clic en son centre.
      const center = { x: box.x + box.width / 2, y: box.y + box.height / 2 };
      const onTop = await button.evaluate((el, { x, y }) => el.contains(document.elementFromPoint(x, y)), center);
      expect(onTop, `${name} : non recouvert`).toBe(true);
    }
    await attachShot(page, testInfo, `generer-rapport-${size.width}.png`);
    expectAllMocked(unmocked);
  });
}
