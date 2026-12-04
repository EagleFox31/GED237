import type { APIRequestContext } from '@playwright/test';
import { test, expect, API_URL } from '../../fixtures/uat.fixture';

/**
 * Post-rc1 L2 (#152): DELETE /documents/{id} moves to the trash; permanent deletion only from the trash.
 * API only, real backend, institution admin (MINFI001). Each test uploads its own document (runId), so the
 * spec replays on any database.
 * Purge is reserved to the super_admin (DEC-2026-006, policy.csv) and tested elsewhere:
 * backend/tests/api/test_trash_purge.py (409 outside the trash, audited purge, tenant_admin refused) and
 * e2e/specs/uat/trash.spec.ts (403 and no purge button for the tenant_admin). POST /documents/trash/empty is
 * left to test_trash_purge.py too: it empties the whole institution trash and would remove documents other
 * specs running in parallel have just trashed.
 */
test.describe('Corbeille : suppression et restauration', () => {
  const auth = (token: string) => ({ Authorization: `Bearer ${token}` });

  const trashedIds = async (request: APIRequestContext, token: string) => {
    const res = await request.get(`${API_URL}/documents/trash`, { headers: auth(token), params: { limit: '200' } });
    expect(res.status()).toBe(200);
    return ((await res.json()) as { id: string }[]).map((d) => d.id);
  };

  test('DELETE met à la corbeille (idempotent), restauration, document de nouveau actif', async ({
    request,
    adminApi,
    adminToken,
    runId,
  }) => {
    const doc = await adminApi.uploadDocument(`cycle-${runId}.txt`, `Cycle ${runId}`, `Contenu ${runId}`);
    const call = (method: 'delete' | 'post', path: string) =>
      request[method](`${API_URL}/documents/${doc.id}${path}`, { headers: auth(adminToken) });

    // DELETE keeps its 204 contract but only trashes the document.
    expect((await call('delete', '')).status()).toBe(204);
    expect(await trashedIds(request, adminToken)).toContain(doc.id);
    // Idempotent: a second DELETE on a trashed document is still 204.
    expect((await call('delete', '')).status()).toBe(204);

    expect((await call('post', '/restore')).status()).toBe(200);
    expect(await trashedIds(request, adminToken)).not.toContain(doc.id);
    expect((await request.get(`${API_URL}/documents/${doc.id}`, { headers: auth(adminToken) })).status()).toBe(200);
  });
});
