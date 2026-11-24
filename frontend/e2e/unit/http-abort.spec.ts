// Spec pur (npm run test:unit) : seule une annulation voulue par l'appelant échappe au bus d'erreurs.
import { test, expect } from '@playwright/test';
import { isAbortError } from '../../services/http/abort';

test.describe("Annulation d'une requête", () => {
  test('annulation par AbortController : reconnue, donc jamais poussée au bus', async () => {
    const controller = new AbortController();
    const pending = fetch('http://127.0.0.1:9/', { signal: controller.signal });
    controller.abort();
    const err = await pending.catch((e: unknown) => e);
    expect(isAbortError(err)).toBe(true);
  });

  test('délai dépassé, coupure réseau ou autre erreur : restent des erreurs', () => {
    expect(isAbortError(new DOMException('délai', 'TimeoutError'))).toBe(false);
    expect(isAbortError(new TypeError('Failed to fetch'))).toBe(false);
    expect(isAbortError(Object.assign(new Error('x'), { name: 'AbortError' }))).toBe(false);
    expect(isAbortError(undefined)).toBe(false);
  });
});
