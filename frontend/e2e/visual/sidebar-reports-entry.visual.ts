// Menu latéral : l'entrée « Rapports » suit les droits de l'API (backend/app/services/reports_scope.py).
// Admin de service, manager et auditeur l'ont ; collaborateur (403 côté API) et lecteur (sans droit)
// ne l'ont pas. À 390 et 1440 px.
// Seul le menu est contrôlé : les appels de la page d'accueil de chaque profil ne sont pas simulés.
// Mode d'emploi : e2e/visual/README.md.
import { expect, test, type Page } from '@playwright/test';
import type { UserProfile } from '../../stores/authStore';
import { mockApi, signInAs, tenantAdminProfile } from './api-mock';

// Profils tels que `normalizeBackendUser` les stocke (stores/authStore.ts, ROLE_PROFILE_MAP).
const profile = (id: string, backendRole: string, label: string): UserProfile => ({
  ...tenantAdminProfile,
  id,
  label,
  backendRole,
  backendRoleLabel: label,
});

const CASES = [
  { who: 'admin de service (UNIT001)', profile: profile('unit', 'unit_admin', 'Admin Unité'), hasReports: true },
  { who: 'manager (MGR001)', profile: profile('manager', 'manager', 'Manager'), hasReports: true },
  { who: 'auditeur (AUDIT001)', profile: profile('audit', 'auditor', 'Auditeur'), hasReports: true },
  { who: 'collaborateur (MINFI002)', profile: profile('collab', 'collaborator', 'Collaborateur'), hasReports: false },
  { who: 'lecteur (READ001)', profile: profile('reader', 'reader', 'Lecteur'), hasReports: false },
];

const openMenu = async (page: Page, width: number, userProfile: UserProfile) => {
  await page.setViewportSize({ width, height: 900 });
  await mockApi(page);
  await page.route(/\/api\/v1\/workflows\/pending$/, (route) => route.fulfill({ json: [] }));
  await page.route(/\/api\/v1\/authz\/me\/permissions(\?|$)/, (route) => route.fulfill({ json: {} }));
  await signInAs(page, userProfile);
  await page.goto('dashboard');
  const sidebar = page.locator('#app-sidebar');
  // Écran étroit : le menu est replié derrière le bouton de l'en-tête.
  if (width < 1024) await page.getByRole('button', { name: 'Ouvrir le menu' }).click();
  // Repère commun à tous les profils du menu par défaut.
  await expect(sidebar.getByRole('button', { name: 'Corbeille' })).toBeInViewport();
  return sidebar;
};

for (const width of [390, 1440] as const) {
  for (const { who, profile: userProfile, hasReports } of CASES) {
    test(`${width} px — ${who} : entrée « Rapports » ${hasReports ? 'présente' : 'absente'}`, async ({ page }, testInfo) => {
      const sidebar = await openMenu(page, width, userProfile);
      const entry = sidebar.getByRole('button', { name: 'Rapports', exact: true });
      const shot = testInfo.outputPath(`menu-${userProfile.id}-${width}.png`);
      await page.screenshot({ path: shot });
      await testInfo.attach(`menu-${userProfile.id}-${width}.png`, { path: shot, contentType: 'image/png' });
      if (!hasReports) {
        await expect(entry).toHaveCount(0);
        return;
      }
      await expect(entry).toBeInViewport();
      await entry.click();
      await expect(page).toHaveURL(/\/reports$/);
    });
  }
}
