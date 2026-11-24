/**
 * Étapes de l'assistant d'import documentaire (« Import en masse »).
 *
 * L'étape 4 dépend de l'objectif choisi à l'étape 1 :
 * - 'ged'   : les fichiers partent vers le serveur de l'application → « Importer » ;
 * - 'local' : les fichiers sont rangés sur le poste, rien n'est envoyé → « Ranger ».
 * Le fil des étapes et l'en-tête de l'étape courante lisent tous deux cette liste.
 */
export type IngestionWizardStep = 'select' | 'context' | 'review' | 'confirm';
export type IngestionWizardGoal = 'ged' | 'local';

export interface IngestionWizardStepMeta {
  id: IngestionWizardStep;
  index: number;
  title: string;
  helper: string;
}

const COMMON_STEPS: IngestionWizardStepMeta[] = [
  {
    id: 'select',
    index: 1,
    title: 'Choisir les documents',
    helper: 'Sélectionnez un dossier complet ou seulement quelques fichiers.',
  },
  {
    id: 'context',
    index: 2,
    title: 'Définir la destination',
    helper: 'Précisez le niveau de classement, la destination et le mode de traitement.',
  },
  {
    id: 'review',
    index: 3,
    title: 'Vérifier le classement',
    helper: 'Contrôlez les propositions avant toute création de document définitif.',
  },
];

const FINAL_STEP: Record<IngestionWizardGoal, IngestionWizardStepMeta> = {
  ged: {
    id: 'confirm',
    index: 4,
    title: 'Importer',
    helper: 'Lancez l’import des fichiers prêts et consultez le résultat.',
  },
  local: {
    id: 'confirm',
    index: 4,
    title: 'Ranger',
    helper: 'Lancez le rangement des fichiers prêts et consultez le résultat.',
  },
};

export function ingestionWizardSteps(goal: IngestionWizardGoal): IngestionWizardStepMeta[] {
  return [...COMMON_STEPS, FINAL_STEP[goal]];
}
