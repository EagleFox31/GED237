import { test, expect, API_URL, apiLogin, type UploadedDocument } from '../../fixtures/uat.fixture';

/**
 * REC-04 — Espaces documentaires vus par un Manager (aucun test ne jouait /spaces avec un autre rôle que l'admin).
 *
 * Seed : MGR001 (manager) est rattaché à MINFI-DAF, sous le Cabinet du Ministre (MINFI-CAB).
 * L'arbre montre toute l'institution, mais un Manager ne lit que les documents de son service.
 */
const SPACES_API = /\/api\/v1\/spaces\//;
const FILTERS_API = /\/api\/v1\/(spaces|classification-rules)\//;

type Named = { id: string; name: string };
type Unit = { id: string; code?: string | null; children?: Unit[] };
type Doc = {
  classification_domain_id?: string | null;
  classification_activity_id?: string | null;
  classification_year?: number | null;
};
const flatten = (units: Unit[]): Unit[] => units.flatMap((u) => [u, ...flatten(u.children ?? [])]);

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

  // Étape 2 de la démo (P4) : Domaine, puis Activité, puis année. Les domaines et activités sont lisibles par le
  // Manager depuis REC-05 (#543). Jeu de démo chargé : son enchaînement, sans rien créer. Sinon (base e2e) : le test
  // crée un domaine, une activité, une règle et un document classé dans la DAF, puis les retire en fin de test.
  test('filtres Domaine, Activité, année : des documents, sans erreur', async ({
    page,
    loginAs,
    request,
    adminApi,
    adminToken,
    runId,
  }) => {
    const headers = { Authorization: `Bearer ${await apiLogin(request, 'manager')}` };
    const get = async <T>(path: string): Promise<T> => {
      const res = await request.get(`${API_URL}${path}`, { headers });
      expect(res.status(), path).toBe(200);
      return (await res.json()) as T;
    };
    const domains = await get<Named[]>('/classification-rules/domains');
    const activities = await get<Named[]>('/classification-rules/activities');
    const daf = flatten(await get<Unit[]>('/spaces/tree')).find((u) => u.code === 'MINFI-DAF');
    if (!daf) throw new Error('MINFI-DAF absent de l’arbre');
    // Lecture page par page : l'API plafonne `limit` à 200 (WORKSPACE_PAGE_MAX) et le jeu de démo peut en avoir plus.
    const PAGE = 200;
    const docs: Doc[] = [];
    for (let offset = 0; ; offset += PAGE) {
      const batch = await get<Doc[]>(
        `/spaces/documents?org_unit_id=${daf.id}&classification_status=classified&limit=${PAGE}&offset=${offset}`,
      );
      docs.push(...batch);
      if (batch.length < PAGE || offset >= 50 * PAGE) break; // borne : 10 000 documents au plus
    }
    const nameOf = (list: Named[], id?: string | null) => list.find((x) => x.id === id)?.name;
    const demo = docs.find(
      (d) =>
        nameOf(domains, d.classification_domain_id) === 'Finances et comptabilité' &&
        nameOf(activities, d.classification_activity_id) === 'Marchés publics' &&
        d.classification_year === 2025,
    );

    // Données propres au test, retirées dans le `finally` (corbeille pour le document : purge réservée, hors seed).
    const adminHeaders = { Authorization: `Bearer ${adminToken}` };
    const cleanup: string[] = [];
    try {
      let pick: { classification_domain_id: string; classification_activity_id: string; classification_year: number };
      let expected: RegExp;
      if (demo) {
        pick = demo as typeof pick; // champs garantis par le filtre `demo` ci-dessus
        expected = /^\d+ documents?$/;
      } else {
        const domain = await adminApi.createDomain(`uat-mgr-${runId}`, `Filtres manager ${runId}`);
        cleanup.unshift(`/classification-rules/domains/${domain.id}`);
        const activity = await adminApi.createActivity(domain.id, `uat-mgra-${runId}`, `Activité manager ${runId}`);
        cleanup.unshift(`/classification-rules/activities/${activity.id}`);
        const keyword = `filtremgr${runId}`;
        const rule = await adminApi.createRule({
          code: `uat-mgr-rule-${runId}`,
          name: `Filtres manager ${runId}`,
          filenamePattern: keyword,
          domainId: domain.id,
          activityId: activity.id,
        });
        cleanup.unshift(`/classification-rules/rules/${rule.id}`);
        const doc = await adminApi.uploadDocument(`${keyword}.txt`, `Filtres manager ${runId}`, `Filtres ${runId}`, daf.id);
        cleanup.unshift(`/documents/${doc.id}`);
        const created = (await adminApi.getDocument(doc.id)) as UploadedDocument & Doc;
        expect(created.classification_status, 'document classé par la règle').toBe('classified');
        expect(created.org_unit_id, 'document rangé à la DAF').toBe(daf.id);
        pick = {
          classification_domain_id: domain.id,
          classification_activity_id: activity.id,
          classification_year: created.classification_year ?? new Date().getFullYear(),
        };
        expected = /^1 document$/;
      }

      const filterErrors: string[] = [];
      page.on('response', (r) => {
        if (FILTERS_API.test(r.url()) && r.status() >= 400) filterErrors.push(`${r.status()} ${new URL(r.url()).pathname}`);
      });
      await loginAs('manager');
      const toasts = page.getByRole('status');
      const before = await toasts.count();
      await page.goto('spaces');
      await expect(page.getByRole('heading', { level: 2, name: /Direction des Affaires Financi[eè]res/ })).toBeVisible();

      await page.getByLabel('Filtre domaine').selectOption(pick.classification_domain_id);
      await page.getByLabel('Filtre activité').selectOption(pick.classification_activity_id);
      const filtered = page.waitForResponse(
        (r) => r.url().includes('/spaces/documents') && r.url().includes(`year=${pick.classification_year}`) && r.ok(),
      );
      await page.getByLabel('Filtre année').selectOption(String(pick.classification_year));
      await filtered;

      const count = page.getByText(/^\d+ documents?$/);
      await expect(count).toHaveText(expected);
      expect(Number((await count.innerText()).split(' ')[0])).toBeGreaterThan(0);
      await expect(page.getByRole('alert')).toHaveCount(0);
      await page.waitForTimeout(1_500);
      await expect(toasts).toHaveCount(before);
      expect(filterErrors).toEqual([]);
      test.info().annotations.push({ type: 'jeu', description: demo ? 'déroulé de la démo' : 'données créées par le test' });
    } finally {
      // Ordre inverse de création : règle, document, activité, domaine. Un échec de nettoyage ne masque pas celui du test.
      for (const path of cleanup) {
        const res = await request.delete(`${API_URL}${path}`, { headers: adminHeaders });
        if (!res.ok()) console.warn(`nettoyage ${path} : HTTP ${res.status()}`);
      }
    }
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
