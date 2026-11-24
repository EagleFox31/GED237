// Grilles de cartes dans une page en colonne flexible : avec beaucoup de cartes, la grille défile, et chaque carte
// garde sa hauteur. Mon Atelier sans `auto-rows-max` : la grille rétrécit pour tenir dans la page ; ses cartes, en
// overflow-hidden, ont une hauteur minimale nulle, et les lignes `auto` se partagent la hauteur restante : titres et
// statuts coupés (constaté sur 45 cartes à 1152 × 720, et dès 3 cartes en largeur mobile).
// L'Espace Manager a la même mise en page mais des cartes sans overflow-hidden : il n'est pas touché, et ce test
// garde ce comportement. La capture est prise avant le contrôle, pour voir l'écran même quand il échoue.
// Mode d'emploi : e2e/visual/README.md.
import { expect, test, type Page, type TestInfo } from '@playwright/test';
import type { Document, PendingWorkflowTask, WorkflowValidator } from '../../types';
import type { UserProfile } from '../../stores/authStore';
import { mockApi, signInAs, tenantAdminProfile } from './api-mock';
import { expectAllMocked } from './screen-guard';

const STAMP = '2026-01-15T09:00:00+00:00';
const STATUSES: Document['status'][] = ['draft', 'in_review', 'returned'];

const collaborator = {
  ...tenantAdminProfile,
  id: 'collab',
  label: 'Collaborateur',
  backendRole: 'collaborator',
  backendRoleLabel: 'Collaborateur',
} satisfies UserProfile;

const manager = {
  ...tenantAdminProfile,
  id: 'manager',
  label: 'Manager',
  backendRole: 'manager',
  backendRoleLabel: 'Manager',
} satisfies UserProfile;

const draft = (n: number) =>
  ({
    id: `visual-draft-${n}`,
    title: `Note de service n° ${n} - fournitures`,
    tenant_id: 'visual-tenant',
    org_unit_id: null,
    owner_id: 'visual-owner',
    file_path: `visual/note-${n}.pdf`,
    file_type: 'pdf',
    file_size: 512,
    mime_type: 'application/pdf',
    document_category_id: null,
    category_code: null,
    category_name: null,
    tags: [],
    status: STATUSES[n % STATUSES.length] ?? 'draft',
    current_version_number: '1',
    current_version_id: `visual-draft-version-${n}`,
    created_at: STAMP,
    updated_at: STAMP,
  }) satisfies Document;

const task = (n: number) =>
  ({
    id: `visual-step-${n}`,
    document_id: `visual-doc-${n}`,
    step_order: 1,
    label: `Visa ${n}`,
    assigned_to: null,
    status: 'current',
    expected_action_type: 'visa',
    completed_at: null,
    comment: null,
    created_at: STAMP,
    document: {
      id: `visual-doc-${n}`,
      title: `Facture n° ${n} - maintenance`,
      status: 'in_review',
      file_type: 'pdf',
      current_version_id: `visual-version-${n}`,
      created_at: STAMP,
    },
  }) satisfies PendingWorkflowTask;

const validators = [{ id: 'visual-manager', full_name: 'Chef de service' }] satisfies WorkflowValidator[];
const range = (count: number) => Array.from({ length: count }, (_, i) => i + 1);

/** Cartes dont le contenu dépasse la hauteur affichée (contenu coupé). */
async function clippedCards(page: Page, cards: string) {
  return page.locator(cards).evaluateAll((els) =>
    els.filter((el) => el.scrollHeight > el.clientHeight + 1).map((el) => `${el.clientHeight}/${el.scrollHeight}px`),
  );
}

async function capture(page: Page, testInfo: TestInfo, name: string) {
  const path = testInfo.outputPath(name);
  await page.screenshot({ path });
  await testInfo.attach(name, { path, contentType: 'image/png' });
}

const VIEWPORTS = [
  { name: 'bureau', width: 1152, height: 720 },
  { name: 'mobile', width: 390, height: 844 },
] as const;

for (const viewport of VIEWPORTS) {
  for (const count of [45, 3]) {
    test(`Mon Atelier, ${count} cartes, ${viewport.name} : aucune carte coupée`, async ({ page }, testInfo) => {
      await page.setViewportSize(viewport);
      const unmocked = await mockApi(page);
      await page.route(/\/api\/v1\/documents\/?(\?|$)/, (route) => route.fulfill({ json: range(count).map(draft) }));
      await page.route(/\/api\/v1\/workflows\/validators(\?|$)/, (route) => route.fulfill({ json: validators }));
      await page.route(/\/api\/v1\/authz\/me\/permissions(\?|$)/, (route) => route.fulfill({ json: {} }));

      await signInAs(page, collaborator);
      await page.goto('dashboard');
      await expect(page.getByTestId('draft-card')).toHaveCount(count);
      await expect(page.getByTestId('draft-card').first()).toContainText('Note de service n° 1');

      await capture(page, testInfo, `atelier-${count}-${viewport.name}.png`);
      expect(await clippedCards(page, '[data-testid="draft-card"]')).toEqual([]);
      expectAllMocked(unmocked);
    });

    test(`Espace Manager, ${count} cartes, ${viewport.name} : aucune carte coupée`, async ({ page }, testInfo) => {
      await page.setViewportSize(viewport);
      const unmocked = await mockApi(page);
      await page.route('**/api/v1/workflows/pending', (route) => route.fulfill({ json: range(count).map(task) }));
      await page.route(/\/api\/v1\/authz\/me\/permissions(\?|$)/, (route) => route.fulfill({ json: {} }));

      await signInAs(page, manager);
      await page.goto('dashboard');
      const cards = page.locator('main .grid > div').filter({ has: page.locator('h4') });
      await expect(cards).toHaveCount(count);
      await expect(cards.first()).toContainText('Facture n° 1');

      await capture(page, testInfo, `hub-${count}-${viewport.name}.png`);
      expect(await clippedCards(page, 'main .grid > div:has(h4)')).toEqual([]);
      expectAllMocked(unmocked);
    });
  }
}
