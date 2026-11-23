// Étape de signature finale : « Signer » sur « Tâches & Validations » (/tasks) et dans l'espace manager
// (accueil du manager), avec une confirmation et un message qui parlent de signature. Les autres étapes
// gardent leur libellé (« Valider » sur /tasks, « Viser » pour un visa dans l'espace manager). À 390 et 1440 px.
// Seuls les appels des circuits sont simulés en plus du socle commun.
// Mode d'emploi : e2e/visual/README.md.
import { expect, test, type Page } from '@playwright/test';
import type { PendingWorkflowTask } from '../../types';
import type { UserProfile } from '../../stores/authStore';
import { mockApi, signInAs, tenantAdminProfile } from './api-mock';

const task = (id: string, label: string, type: PendingWorkflowTask['expected_action_type'], title: string): PendingWorkflowTask => ({
  id,
  document_id: `doc-${id}`,
  step_order: 1,
  label,
  assigned_to: 'visual-user',
  status: 'current',
  expected_action_type: type,
  completed_at: null,
  comment: null,
  created_at: '2026-11-20T09:00:00Z',
  document: {
    id: `doc-${id}`,
    title,
    status: 'in_review',
    current_version_id: `version-${id}`,
    created_at: '2026-11-20T09:00:00Z',
  },
});

const VISA = task('step-visa', 'Visa du chef de service', 'visa', 'Note de service 7');
const SIGNATURE = task('step-sign', 'Signature du directeur', 'final_signature', 'Arrêté 12');

const manager: UserProfile = {
  ...tenantAdminProfile,
  id: 'manager',
  label: 'Manager',
  backendRole: 'manager',
  backendRoleLabel: 'Manager',
};

/** Simule les tâches en attente ; une décision retire l'étape de la liste. Renvoie les décisions envoyées. */
const mockTasks = async (page: Page) => {
  let pending = [VISA, SIGNATURE];
  const decisions: Array<{ stepId: string; action_type: string }> = [];
  await page.route(/\/api\/v1\/workflows\/pending$/, (route) => route.fulfill({ json: pending }));
  await page.route(/\/api\/v1\/workflows\/step\/([^/]+)\/actions$/, async (route) => {
    const parts = new URL(route.request().url()).pathname.split('/');
    const stepId = parts[parts.length - 2] ?? '';
    const body = route.request().postDataJSON() as { action_type: string };
    decisions.push({ stepId, action_type: body.action_type });
    pending = pending.filter((item) => item.id !== stepId);
    await route.fulfill({ json: { id: 'action-1' } });
  });
  await page.route(/\/api\/v1\/authz\/me\/permissions(\?|$)/, (route) => route.fulfill({ json: {} }));
  return decisions;
};

const SCREENS = [
  { where: 'Tâches & Validations', profile: tenantAdminProfile, path: 'tasks', otherLabel: 'Valider' },
  { where: 'espace manager', profile: manager, path: 'dashboard', otherLabel: 'Viser' },
];

for (const width of [390, 1440] as const) {
  for (const { where, profile, path, otherLabel } of SCREENS) {
    test(`${width} px — ${where} : « Signer » pour la signature finale seulement`, async ({ page }, testInfo) => {
      await page.setViewportSize({ width, height: 900 });
      await mockApi(page);
      const decisions = await mockTasks(page);
      await signInAs(page, profile);
      await page.goto(path);

      const card = (title: string) => page.locator('.glass').filter({ hasText: title });
      await expect(card('Note de service 7').getByRole('button', { name: otherLabel, exact: true })).toBeVisible();
      await expect(card('Note de service 7').getByRole('button', { name: 'Signer', exact: true })).toHaveCount(0);
      await card('Arrêté 12').getByRole('button', { name: 'Signer', exact: true }).click();

      const dialog = page.getByRole('dialog', { name: 'Signer ce document ?' });
      await expect(dialog).toContainText('« Arrêté 12 »');
      const shot = testInfo.outputPath(`signer-${profile.id}-${width}.png`);
      await page.screenshot({ path: shot });
      await testInfo.attach(`signer-${profile.id}-${width}.png`, { path: shot, contentType: 'image/png' });
      await dialog.getByRole('button', { name: 'Signer', exact: true }).click();

      await expect(page.getByRole('status').filter({ hasText: 'Document signé : « Arrêté 12 ».' })).toBeVisible();
      await expect(card('Arrêté 12')).toHaveCount(0);
      expect(decisions).toEqual([{ stepId: 'step-sign', action_type: 'final_signature' }]);
      const done = testInfo.outputPath(`signe-${profile.id}-${width}.png`);
      await page.screenshot({ path: done });
      await testInfo.attach(`signe-${profile.id}-${width}.png`, { path: done, contentType: 'image/png' });
    });
  }
}
