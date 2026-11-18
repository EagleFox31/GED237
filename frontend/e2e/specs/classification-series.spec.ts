// Spec pur (npm run test:unit) : revue de classement en série (Tâche G).
import { test, expect } from '@playwright/test';
import {
  REUSE_PREVIOUS_CLASSIFICATION_LABEL,
  applyPreviousClassification,
  canReusePreviousClassification,
  extractPreviousClassification,
} from '../../lib/classificationSeries';

test.describe('Revue de classement en série (ClassificationReviewPage)', () => {
  const samplePrevious = extractPreviousClassification({
    domainId: 'dom-finances',
    activityId: 'act-budget',
    scope: 'subdirectorate',
    targetOrgUnitId: 'ou-budget',
    categoryId: 'cat-note',
  });

  test('expose le libellé exact du bouton de reprise en 1 clic', () => {
    expect(REUSE_PREVIOUS_CLASSIFICATION_LABEL).toBe('Reprendre le classement précédent');
  });

  test('affiche le bouton uniquement quand la revue suivante n a pas de suggestion et qu un classement précédent existe', () => {
    // Pas de revue ou pas de classement précédent -> caché
    expect(canReusePreviousClassification(null, samplePrevious)).toBe(false);
    expect(canReusePreviousClassification({ suggested_domain_id: null }, null)).toBe(false);
    expect(
      canReusePreviousClassification(
        { suggested_domain_id: null },
        { ...samplePrevious, domainId: '   ' },
      ),
    ).toBe(false);

    // Revue SANS suggestion (suggested_domain_id absent / null / vide) -> bouton visible
    expect(canReusePreviousClassification({}, samplePrevious)).toBe(true);
    expect(canReusePreviousClassification({ suggested_domain_id: null }, samplePrevious)).toBe(true);
    expect(canReusePreviousClassification({ suggested_domain_id: '' }, samplePrevious)).toBe(true);

    // Revue AVEC suggestion (suggested_domain_id présent) -> la suggestion reste prioritaire, bouton caché
    expect(
      canReusePreviousClassification({ suggested_domain_id: 'dom-rh' }, samplePrevious),
    ).toBe(false);
  });

  test('remplit les 5 champs (domaine, activité, portée, service, catégorie) au clic sans écraser les autres champs', () => {
    const currentForm = {
      domainId: '',
      activityId: '',
      year: '2026',
      scope: 'service' as const,
      targetOrgUnitId: '',
      targetUserId: '',
      categoryId: '',
      newFilename: 'scan-002.pdf',
      comment: 'Vérifié',
      relaunchWorkflow: true,
    };

    const nextForm = applyPreviousClassification(currentForm, samplePrevious);

    expect(nextForm.domainId).toBe('dom-finances');
    expect(nextForm.activityId).toBe('act-budget');
    expect(nextForm.scope).toBe('subdirectorate');
    expect(nextForm.targetOrgUnitId).toBe('ou-budget');
    expect(nextForm.categoryId).toBe('cat-note');

    // Les champs spécifiques au document courant sont préservés
    expect(nextForm.year).toBe('2026');
    expect(nextForm.newFilename).toBe('scan-002.pdf');
    expect(nextForm.comment).toBe('Vérifié');
    expect(nextForm.relaunchWorkflow).toBe(true);
  });
});
