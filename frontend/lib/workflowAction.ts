// Libellés des décisions sur une étape de circuit, partagés par « Tâches & Validations » (WorkflowTasks)
// et l'espace manager (ValidationHub) : l'étape de signature finale se dit « Signer » partout.
import type { PendingWorkflowTask } from '../types';

type ActionType = PendingWorkflowTask['expected_action_type'] | undefined;

export const isFinalSignature = (type: ActionType): boolean => type === 'final_signature';

/** Bouton d'accord dans l'espace manager. */
export const workflowActionLabel = (type: ActionType): string => {
  switch (type) {
    case 'visa': return 'Viser';
    case 'approval': return 'Approuver';
    case 'final_signature': return 'Signer';
    case 'read_ack': return "J'ai pris connaissance";
    default: return 'Valider';
  }
};

/** Titre de la boîte de confirmation. */
export const workflowConfirmTitle = (type: ActionType): string =>
  isFinalSignature(type) ? 'Signer ce document ?' : workflowActionLabel(type);

/** Bouton de la boîte de confirmation. */
export const workflowConfirmLabel = (type: ActionType): string => (isFinalSignature(type) ? 'Signer' : 'Confirmer');

/** Message affiché une fois la décision enregistrée. */
export const workflowDoneMessage = (type: ActionType, title: string): string => {
  switch (type) {
    case 'visa': return `Document visé : « ${title} ».`;
    case 'approval': return `Document approuvé : « ${title} ».`;
    case 'final_signature': return `Document signé : « ${title} ».`;
    case 'read_ack': return `Lecture confirmée : « ${title} ».`;
    default: return `Document validé : « ${title} ».`;
  }
};
