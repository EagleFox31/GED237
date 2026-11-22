import { test, expect } from '../../fixtures/uat.fixture';

/**
 * REC-04 — Espaces documentaires vus par un Manager (aucun test ne jouait /spaces avec un autre rôle que l'admin).
 *
 * Seed : MGR001 (manager) est rattaché à MINFI-DAF, sous le Cabinet du Ministre (MINFI-CAB).
 * L'arbre montre toute l'institution, mais un Manager ne lit que les documents de son service.
 */
const SPACES_API = /\/api\/v1\/spaces\//;

test.describe('REC-04 — Espaces, profil Manager', () => {
  test('arrive sur son service, sans erreur ; un autre service est refusé en français', async ({ page, loginAs }) => {
    const spacesErrors: string[] = [];
    page.on('response', (r) => {
      if (SPACES_API.test(r.url()) && r.status() >= 400) spacesErrors.push(`${r.status()} ${new URL(r.url()).pathname}`);
    });

    await loginAs('manager');
    const toasts = page.getByRole('status');
    const before = await toasts.count();
    const documents = page.waitForResponse((r) => SPACES_API.test(r.url()) && r.url().includes('/spaces/documents'));
    await page.goto('spaces');
    await documents;

    // Service ouvert : celui du Manager, pas la racine de l'arbre.
    await expect(page.getByRole('heading', { level: 2, name: /Direction des Affaires Financi[eè]res/ })).toBeVisible();
    await expect(page.getByText('MINFI-DAF', { exact: true })).toBeVisible();
    await expect(page.getByText(/^\d+ documents?$/)).toBeVisible();
    await expect(page.getByRole('alert')).toHaveCount(0);
    await page.waitForTimeout(1_500); // laisse au bus le temps d'afficher un message éventuel
    await expect(toasts).toHaveCount(before);
    expect(spacesErrors).toEqual([]);

    // Repli de la démo (« F5 une fois ») : toujours sur son service après rechargement.
    await page.reload();
    await expect(page.getByRole('heading', { level: 2, name: /Direction des Affaires Financi[eè]res/ })).toBeVisible();
    await expect(page.getByRole('alert')).toHaveCount(0);

    // Service parent : accès refusé, message en français dans la page, pas de toast en double.
    const refused = page.waitForResponse((r) => r.url().includes('/spaces/documents') && r.status() === 403);
    await page.getByRole('button', { name: /^Retour vers/ }).click();
    await refused;
    await expect(page.getByRole('alert')).toHaveText("Vous n'avez pas accès aux documents de ce service.");
    await page.waitForTimeout(1_500);
    await expect(toasts).toHaveCount(before);
    // Seul refus attendu : les documents du service parent (le double montage du mode dev peut le répéter).
    expect(spacesErrors.length).toBeGreaterThan(0);
    expect(spacesErrors.filter((e) => e !== '403 /api/v1/spaces/documents')).toEqual([]);
  });

  // Non-régression : MINFI001 (tenant_admin) est rattaché à la racine, il y arrive et voit les sous-services.
  test('l’administrateur arrive toujours sur la racine de l’arbre', async ({ page, loginAs }) => {
    await loginAs('tenant_admin');
    await page.goto('spaces');
    await expect(page.getByRole('heading', { level: 2, name: 'Cabinet du Ministre' })).toBeVisible();
    await expect(page.getByRole('button', { name: /Direction des Affaires Financi[eè]res/ }).first()).toBeVisible();
    await expect(page.getByRole('alert')).toHaveCount(0);
  });
});
