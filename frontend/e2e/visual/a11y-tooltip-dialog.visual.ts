// Accessibilité de la page Rapports : l'aide d'un bouton « ? » est lue avec le bouton
// (aria-describedby vers l'infobulle), et « Générer un rapport » s'ouvre comme une vraie fenêtre
// (role="dialog", nommée par son titre). Réponses simulées. Mode d'emploi : e2e/visual/README.md.
import { expect, test, type Page } from '@playwright/test';
import { mockApi, signInAsTenantAdmin } from './api-mock';
import { expectAllMocked } from './screen-guard';

const noSeries = { documents_created: [], documents_auto_classified: [], documents_needing_review: [] };

const REPLIES: Array<[RegExp, unknown]> = [
  // Appels de la coque (menu, compteur de tâches), absents du socle commun sur main.
  [/\/api\/v1\/authz\/me\/permissions(\?|$)/, {}],
  [/\/api\/v1\/workflows\/pending$/, []],
  [/\/api\/v1\/analytics\/tenant(\?|$)/, {}],
  [/\/api\/v1\/documents\/stats(\?|$)/, { total: 12, by_status: { draft: 10, validated: 2 } }],
  [/\/api\/v1\/workflows\/stats(\?|$)/, { active_workflow_steps: 1, completed_workflow_steps: 3 }],
  [/\/api\/v1\/classification-reviews(\?|$)/, []],
  [/\/api\/v1\/reports\/evolution(\?|$)/, {
    filters: { tenant_id: 'visual-tenant', date_from: '2026-10-24', date_to: '2026-11-23', granularity: 'week', recursive: true },
    series: { ...noSeries, imports_completed: [], workflow_steps_completed: [], workflow_steps_rejected: [] },
    totals: {
      documents_created: 0, documents_auto_classified: 0, documents_needing_review: 0,
      imports_completed: 0, workflow_steps_completed: 0, workflow_steps_rejected: 0,
    },
    breakdowns: { org_units: noSeries, domains: [], activities: [], imports: [] },
  }],
  [/\/api\/v1\/reports\/document-activity(\?|$)/, {
    total_active_documents: 12, validated_documents: 2, archived_documents: 0, reviewed_documents: 0,
    by_status: [], by_file_type: [], by_org_unit: [],
    signals: {
      unclassified_documents: 0, documents_missing_information: 0, documents_needing_review: 0,
      imports_needing_review: 0, local_organize_runs: 0, local_organize_files: 0, local_organize_files_unranged: 0,
    },
    availability: { by_file_type: true, by_org_unit: true, urgent_documents: true, confidential_documents: true },
  }],
  [/\/api\/v1\/reports\/workflow-activity(\?|$)/, {
    active_steps: 1, completed_steps: 3, rejected_steps: 0, open_workflows: 1, completed_workflows: 2,
    blocked_workflows_estimated: 0, by_step: [], pending_actions: [], slowest_steps: [], delay_by_org_unit: [],
    availability: { by_step: true, pending_actions: true, delay_by_org_unit: true },
  }],
  [/\/api\/v1\/reports\/service-activity(\?|$)/, {
    services: [], total_services: 0, overloaded_services: 0, services_with_reviews: 0,
    documents_in_progress_total: 0, estimated_delays_total: 0, availability: {},
  }],
];

const openReports = async (page: Page) => {
  const unmocked = await mockApi(page);
  for (const [pattern, json] of REPLIES) await page.route(pattern, (route) => route.fulfill({ json }));
  await signInAsTenantAdmin(page);
  await page.goto('reports');
  await expect(page.getByRole('button', { name: 'Générer un rapport' })).toBeVisible();
  return unmocked;
};

test('un bouton d’aide « ? » annonce le texte de son infobulle', async ({ page }) => {
  const unmocked = await openReports(page);
  const help = page.getByRole('button', { name: /^Aide — / }).first();
  await expect(help).toBeVisible();
  const describedBy = await help.getAttribute('aria-describedby');
  expect(describedBy, 'aria-describedby du bouton d’aide').toBeTruthy();
  const tooltip = page.locator(`[id="${describedBy}"]`);
  await expect(tooltip).toHaveAttribute('role', 'tooltip');
  const text = (await tooltip.textContent())?.trim() ?? '';
  expect(text.length, 'texte de l’infobulle').toBeGreaterThan(0);
  await expect(help).toHaveAccessibleDescription(text);
  expectAllMocked(unmocked);
});

test('« Générer un rapport » s’ouvre comme une fenêtre nommée par son titre', async ({ page }, testInfo) => {
  await page.setViewportSize({ width: 1440, height: 900 });
  const unmocked = await openReports(page);
  await page.getByRole('button', { name: 'Générer un rapport' }).click();
  const dialog = page.getByRole('dialog', { name: 'Générer un rapport' });
  await expect(dialog).toBeVisible();
  await expect(dialog).toHaveAttribute('aria-modal', 'true');
  const shot = testInfo.outputPath('generer-rapport-dialog-1440.png');
  await page.screenshot({ path: shot });
  await testInfo.attach('generer-rapport-dialog-1440.png', { path: shot, contentType: 'image/png' });
  await dialog.getByRole('button', { name: 'Fermer la génération de rapport' }).click();
  await expect(dialog).toHaveCount(0);
  expectAllMocked(unmocked);
});
