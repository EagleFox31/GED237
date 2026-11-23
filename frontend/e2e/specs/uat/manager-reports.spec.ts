import { test, expect, API_URL, apiLogin } from '../../fixtures/uat.fixture';

/**
 * Rapports du Manager : entrée de menu et données limitées à son service.
 * La Synthèse lui est montrée au titre de son service : ses cartes lisent les réponses /reports/*,
 * que le serveur borne au service. Les compteurs de toute l'institution (/analytics/tenant,
 * /documents/stats, /workflows/stats) et les revues de classement ne sont jamais demandés,
 * sur aucun des onglets qu'il voit.
 */
const TENANT_WIDE = /\/(analytics\/tenant|documents\/stats|workflows\/stats|classification-reviews)\/?$/;

type ServiceActivity = { services: Array<{ id: string }> };
type DocumentActivity = { total_active_documents: number };

test.describe('Rapports — profil Manager', () => {
  test('menu Rapports, chaque onglet de son service, aucun compteur de toute l’institution', async ({ page, loginAs }) => {
    const tenantWideCalls: string[] = [];
    page.on('request', (r) => {
      if (TENANT_WIDE.test(new URL(r.url()).pathname)) tenantWideCalls.push(r.url());
    });

    await loginAs('manager');
    // Attente explicite des 3 panneaux /reports/* (pas de 'networkidle', LESSON-2026-025).
    const reports = ['document-activity', 'workflow-activity', 'service-activity'].map((name) =>
      page.waitForResponse((r) => r.url().includes(`/reports/${name}`) && r.ok()),
    );
    await page.getByRole('button', { name: 'Rapports' }).click();
    await expect(page).toHaveURL(/\/reports/);
    const [documentActivity] = await Promise.all(reports);
    const loadedAt = Date.now();
    const { total_active_documents: serviceTotal } = (await documentActivity!.json()) as DocumentActivity;

    await expect(page.getByRole('tablist')).toBeVisible();
    await expect(page.getByRole('tab', { name: /Synthèse/ })).toHaveAttribute('aria-selected', 'true');
    await expect(page.getByRole('heading', { level: 2, name: /^Votre service/ })).toBeVisible();
    // La carte affiche le total du service renvoyé par le serveur, pas un compteur de l'institution.
    const tracked = page.getByRole('article').filter({ has: page.getByText('Documents suivis', { exact: true }) });
    await expect(tracked.locator('p').nth(1)).toHaveText(String(serviceTotal));
    await expect(page.getByRole('button', { name: /Générer un rapport/ })).toHaveCount(0);
    await expect(page.getByRole('tabpanel')).toBeVisible();

    // Chaque onglet que voit le manager est ouvert, son contenu attendu : un appel à toute
    // l'institution lancé depuis l'un d'eux serait relevé ci-dessous.
    await expect(page.getByRole('tab')).toHaveText([/Synthèse/, /Traitement & délais/, /Services/, /Activité documentaire/]);
    const tabContent: Array<[RegExp, string[]]> = [
      [/Traitement & délais/, ['Situation actuelle du traitement']],
      [/Services/, ['Charge comparée des services']],
      [/Activité documentaire/, ['Indicateurs documentaires', 'Évolution dans le temps']],
    ];
    for (const [name, regions] of tabContent) {
      await page.getByRole('tab', { name }).click();
      await expect(page.getByRole('tab', { name })).toHaveAttribute('aria-selected', 'true');
      await expect(page.getByRole('heading', { level: 2, name: /^Votre service/ })).toBeVisible();
      for (const region of regions) {
        await expect(page.getByRole('tabpanel').getByRole('region', { name: region })).toBeVisible();
      }
    }
    // Seul contrôle qui rappelle le serveur dans un onglet : la courbe, bornée au service.
    const weekly = page.waitForResponse(
      (r) => r.url().includes('/reports/evolution') && r.url().includes('granularity=week') && r.ok(),
    );
    await page.getByRole('tabpanel').getByRole('button', { name: 'Semaines', exact: true }).click();
    await weekly;

    // Prouver une absence demande un temps d'observation : au moins 4 s après le chargement des données
    // et 1 s après le dernier clic, pour relever aussi un appel différé (minuterie, effet tardif).
    await page.waitForTimeout(Math.max(4_000 - (Date.now() - loadedAt), 1_000));
    expect(tenantWideCalls).toEqual([]);
  });

  // Seed MINFI : MGR001 est rattaché à une seule direction, l'administrateur voit toute l'institution.
  test('portée : le Manager ne voit que son service et ses sous-services', async ({ request }) => {
    const get = async (role: 'manager' | 'tenant_admin') => {
      const token = await apiLogin(request, role);
      const res = await request.get(`${API_URL}/reports/service-activity`, {
        headers: { Authorization: `Bearer ${token}` },
      });
      expect(res.ok(), `service-activity ${role}`).toBeTruthy();
      return ((await res.json()) as ServiceActivity).services.map((s) => s.id);
    };
    const manager = await get('manager');
    const admin = await get('tenant_admin');

    expect(manager.length).toBeGreaterThan(0);
    expect(manager.length).toBeLessThan(admin.length);
    for (const id of manager) expect(admin).toContain(id);
  });

  test('administrateur : synthèse et compteurs de l’institution inchangés', async ({ page, loginAs }) => {
    await loginAs('tenant_admin');
    const tenantCall = page.waitForRequest((r) => new URL(r.url()).pathname.endsWith('/analytics/tenant'));
    await page.goto('reports');
    await tenantCall;
    await expect(page.getByRole('tab', { name: /Synthèse/ })).toBeVisible();
    await expect(page.getByRole('button', { name: /Générer un rapport/ })).toBeVisible();
  });
});
