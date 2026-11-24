// Route /reports ouverte par URL : même règle que l'entrée de menu (lib/reportsAccess.ts).
// Collaborateur (MINFI002) et lecteur (READ001) sont renvoyés vers leur page d'accueil avec un message
// clair, sans que la page des rapports ne soit montée (donc aucun appel /reports/* refusé par l'API).
// À 390 et 1440 px. Seul le renvoi est contrôlé : les appels de la page d'accueil ne sont pas simulés.
// Mode d'emploi : e2e/visual/README.md.
import { expect, test } from '@playwright/test';
import type { UserProfile } from '../../stores/authStore';
import { mockApi, signInAs, tenantAdminProfile } from './api-mock';

const DENIED = "Vous n'avez pas accès aux rapports.";

const profile = (id: string, backendRole: string, label: string): UserProfile => ({
  ...tenantAdminProfile,
  id,
  label,
  backendRole,
  backendRoleLabel: label,
});

const CASES = [
  { who: 'collaborateur (MINFI002)', profile: profile('collab', 'collaborator', 'Collaborateur'), home: /\/dashboard$/ },
  { who: 'lecteur (READ001)', profile: profile('reader', 'reader', 'Lecteur'), home: /\/documents$/ },
];

for (const width of [390, 1440] as const) {
  for (const { who, profile: userProfile, home } of CASES) {
    test(`${width} px — ${who} : /reports renvoie à l'accueil avec un message`, async ({ page }, testInfo) => {
      await page.setViewportSize({ width, height: 900 });
      await mockApi(page);
      await page.route(/\/api\/v1\/workflows\/pending$/, (route) => route.fulfill({ json: [] }));
      await page.route(/\/api\/v1\/authz\/me\/permissions(\?|$)/, (route) => route.fulfill({ json: {} }));
      const reportsCalls: string[] = [];
      page.on('request', (request) => {
        const { pathname } = new URL(request.url());
        if (pathname.includes('/api/v1/reports/')) reportsCalls.push(pathname);
      });
      await signInAs(page, userProfile);
      await page.goto('reports');

      await expect(page).toHaveURL(home);
      await expect(page.getByText(DENIED)).toBeVisible();
      await expect(page.getByRole('tablist', { name: 'Vues des rapports' })).toHaveCount(0);
      const shot = testInfo.outputPath(`rapports-refus-${userProfile.id}-${width}.png`);
      await page.screenshot({ path: shot });
      await testInfo.attach(`rapports-refus-${userProfile.id}-${width}.png`, { path: shot, contentType: 'image/png' });
      expect(reportsCalls).toEqual([]);
    });
  }
}
