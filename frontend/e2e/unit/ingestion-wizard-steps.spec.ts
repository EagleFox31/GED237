// Spec pur (npm run test:unit) : l'étape 4 de l'assistant d'import dit ce qu'elle fait selon l'objectif choisi.
import { test, expect } from '@playwright/test';
import { ingestionWizardSteps } from '../../lib/ingestionWizardSteps';

test.describe('Assistant d’import : titre de l’étape 4', () => {
  test('rangement local : « Ranger », sans parler d’import', () => {
    const last = ingestionWizardSteps('local').at(-1)!;
    expect(last.id).toBe('confirm');
    expect(last.title).toBe('Ranger');
    expect(last.helper).toBe('Lancez le rangement des fichiers prêts et consultez le résultat.');
    expect(`${last.title} ${last.helper}`).not.toMatch(/import/i);
  });

  test('envoi au serveur : « Importer » inchangé', () => {
    const last = ingestionWizardSteps('ged').at(-1)!;
    expect(last.id).toBe('confirm');
    expect(last.title).toBe('Importer');
    expect(last.helper).toBe('Lancez l’import des fichiers prêts et consultez le résultat.');
  });

  test('les deux objectifs gardent les mêmes étapes, dans le même ordre', () => {
    const ids = (goal: 'ged' | 'local') => ingestionWizardSteps(goal).map((s) => `${s.index}:${s.id}`);
    expect(ids('local')).toEqual(['1:select', '2:context', '3:review', '4:confirm']);
    expect(ids('ged')).toEqual(ids('local'));
    const titles = (goal: 'ged' | 'local') => ingestionWizardSteps(goal).slice(0, 3).map((s) => s.title);
    expect(titles('local')).toEqual(['Choisir les documents', 'Définir la destination', 'Vérifier le classement']);
    expect(titles('ged')).toEqual(titles('local'));
  });

  test('la liste rendue est une copie : la modifier ne change pas l’étape suivante', () => {
    const a = ingestionWizardSteps('local');
    a.pop();
    expect(ingestionWizardSteps('local')).toHaveLength(4);
  });
});
