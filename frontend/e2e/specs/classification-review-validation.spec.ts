import { test, expect } from '../fixtures/auth.fixture';

/**
 * Revue de classement à 1152×720 : le message de validation n'apparaît qu'après une
 * tentative d'envoi (bouton cliquable), et le titre de la colonne centrale n'est pas tronqué.
 * La liste des revues est simulée ; les référentiels restent ceux de la pile.
 */
const TITLE = 'Procès-verbal de la réunion budgétaire du mois d’octobre 2026 - version finale signée';

const review = {
  id: 'r-1',
  tenant_id: 't-1',
  document_id: 'd-1',
  import_job_item_id: null,
  review_source: 'document',
  review_status: 'pending',
  processing_mode: 'archive',
  arbitration_reason: 'Classement incertain',
  suggested_domain_id: null,
  suggested_activity_id: null,
  suggested_year: null,
  suggested_scope: null,
  created_at: '2026-11-10T09:00:00+00:00',
  updated_at: '2026-11-10T09:00:00+00:00',
  document: { id: 'd-1', title: TITLE, status: 'active', classification_status: 'pending' },
  import_job_item: null,
};

test.describe('Feature: revue de classement — validation', () => {
  test.use({ viewport: { width: 1152, height: 720 } });

  test('Given formulaire vierge, When clic sans domaine, Then message après tentative seulement, titre lisible', async ({ loginAs, page }) => {
    await page.route('**/api/v1/classification-reviews', (route) => route.fulfill({ json: [review] }));
    await loginAs('tenant_admin');
    await page.goto('classification-reviews');

    const heading = page.getByRole('heading', { name: TITLE });
    await expect(heading).toBeVisible({ timeout: 15_000 });
    await expect(page.getByText('Le domaine est obligatoire.')).toHaveCount(0);

    // Titre non tronqué : pas de débordement horizontal masqué.
    const box = await heading.evaluate((el) => ({ sw: el.scrollWidth, cw: el.clientWidth }));
    expect(box.sw).toBeLessThanOrEqual(box.cw);

    const classer = page.getByRole('button', { name: /classer et relancer/i });
    await expect(classer).toBeEnabled();
    await classer.click();
    await expect(page.getByText('Le domaine est obligatoire.').first()).toBeVisible();

    // Mise en page à 1152×720 : aucune colonne coupée, bouton entièrement visible, pas de défilement latéral.
    const rangee = await page.evaluate(() => {
      const el = document.querySelector('main') as HTMLElement | null;
      const doc = document.documentElement;
      return { mainOverflow: el ? el.scrollWidth - el.clientWidth : 0, pageOverflow: doc.scrollWidth - doc.clientWidth };
    });
    expect(rangee.pageOverflow).toBeLessThanOrEqual(0);
    expect(rangee.mainOverflow).toBeLessThanOrEqual(0);
    // La rangée des trois colonnes est en overflow-hidden : main et document ne voient jamais son débordement, on la mesure.
    const ligne = classer.locator("xpath=ancestor::div[contains(@class,'lg:flex-row')][1]");
    const mesure = await ligne.evaluate((el) => ({ sw: el.scrollWidth, cw: el.clientWidth, droite: el.getBoundingClientRect().right }));
    expect(mesure.sw).toBeLessThanOrEqual(mesure.cw);
    const b = await classer.boundingBox();
    expect(b).not.toBeNull();
    expect(b!.x).toBeGreaterThanOrEqual(0);
    expect(b!.x + b!.width).toBeLessThanOrEqual(Math.min(1152, mesure.droite));
    const liste = await page.getByRole('button').filter({ hasText: /Procès-verbal/ }).first().boundingBox();
    expect(liste).not.toBeNull();
    expect(liste!.x).toBeGreaterThanOrEqual(0);
  });
});
