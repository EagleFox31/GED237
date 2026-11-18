// frontend/lib/classificationSeries.ts
//
// Logique pure pour la revue de classement en série (Tâche G) :
// - Mémorise les 5 champs métier (domaine, activité, portée, service, catégorie)
//   de la revue qui vient d'être résolue ;
// - N'autorise la reprise en 1 clic que lorsque la revue courante n'a pas de
//   suggestion (`suggested_domain_id` absent) ;
// - Ne pré-remplit jamais en silence : l'agent déclenche explicitement la reprise.

export type ClassificationScope = 'person' | 'service' | 'subdirectorate' | 'directorate';

export const REUSE_PREVIOUS_CLASSIFICATION_LABEL = 'Reprendre le classement précédent';

export interface PreviousClassification {
  domainId: string;
  activityId: string;
  scope: ClassificationScope;
  targetOrgUnitId: string;
  categoryId: string;
}

export function extractPreviousClassification(
  form: PreviousClassification,
): PreviousClassification {
  return {
    domainId: form.domainId,
    activityId: form.activityId,
    scope: form.scope,
    targetOrgUnitId: form.targetOrgUnitId,
    categoryId: form.categoryId,
  };
}

/**
 * Le bouton « Reprendre le classement précédent » n'apparaît que si :
 * 1. Une revue est sélectionnée ;
 * 2. Cette revue n'a PAS de suggestion (`suggested_domain_id` absent ou vide) ;
 * 3. Un classement précédent valide (`domainId` non vide) a été enregistré.
 */
export function canReusePreviousClassification(
  review: { suggested_domain_id?: string | null } | null | undefined,
  previous: PreviousClassification | null | undefined,
): boolean {
  if (!review || !previous) return false;
  if (!previous.domainId.trim()) return false;
  const hasSuggestion = Boolean(review.suggested_domain_id && review.suggested_domain_id.trim());
  return !hasSuggestion;
}

/**
 * Applique les 5 champs du classement précédent sur l'état courant du formulaire
 * tout en conservant les champs propres au document courant (`year`, `newFilename`, `comment`, `relaunchWorkflow`).
 */
export function applyPreviousClassification<T extends PreviousClassification>(
  current: T,
  previous: PreviousClassification | null | undefined,
): T {
  if (!previous) return current;
  return {
    ...current,
    domainId: previous.domainId,
    activityId: previous.activityId,
    scope: previous.scope,
    targetOrgUnitId: previous.targetOrgUnitId,
    categoryId: previous.categoryId,
  };
}
