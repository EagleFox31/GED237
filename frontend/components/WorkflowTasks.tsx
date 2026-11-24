
import React, { useState, useEffect } from 'react';
import type { PendingWorkflowTask } from '../types';
import { api } from '../services/api';
import type { WorkflowDecision } from '../services/resources/workflows.api';
import { RejectReasonDialog } from './workflow/RejectReasonDialog';
import { ViewDocumentButton } from './workflow/ViewDocumentButton';
import { DocumentThumbnail } from './workflow/DocumentThumbnail';
import { ApiError } from '../lib/errors';
import { notifyTasksChanged } from '../lib/taskCount';
import { pushClientOperationError } from '../lib/errors/clientOperationError';
import { workflowStepStatusLabel } from '../lib/workflowStepStatus';
import { ConfirmationModal } from './ui/ConfirmationModal';
import {
  isFinalSignature,
  workflowActionLabel,
  workflowConfirmLabel,
  workflowConfirmTitle,
  workflowDoneMessage,
} from '../lib/workflowAction';

const WorkflowTasks: React.FC = () => {
  const [tasks, setTasks] = useState<PendingWorkflowTask[]>([]);
  const [isLoading, setIsLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [processingId, setProcessingId] = useState<string | null>(null);
  const [rejecting, setRejecting] = useState<PendingWorkflowTask | null>(null);
  // Signature finale : confirmée avant envoi, comme dans l'espace manager. Les autres étapes restent en un clic.
  const [signing, setSigning] = useState<PendingWorkflowTask | null>(null);
  const [doneMessage, setDoneMessage] = useState<string | null>(null);

  const fetchTasks = async () => {
    try {
      const data = await api.getPendingWorkflows();
      setTasks(data);
    } catch (err) {
      console.error('Failed to fetch pending workflows:', err);
      setError('Impossible de charger les tâches en attente.');
    } finally {
      setIsLoading(false);
    }
  };

  useEffect(() => {
    fetchTasks();
  }, []);

  const decide = async (task: PendingWorkflowTask, decision: WorkflowDecision, comment?: string) => {
    setProcessingId(task.id);
    setDoneMessage(null);
    try {
      await api.decideWorkflowStep(task, decision, comment);
      setRejecting(null);
      if (decision === 'accept') {
        setDoneMessage(workflowDoneMessage(task.expected_action_type, task.document?.title || 'Document sans titre'));
      }
      notifyTasksChanged();
      await fetchTasks();
    } catch (err) {
      // Les erreurs HTTP sont déjà affichées par le bus global ; reste le cas local (version absente).
      if (!(err instanceof ApiError)) {
        pushClientOperationError(err, { fallbackDetail: 'Décision impossible sur ce document.' });
      }
    } finally {
      setProcessingId(null);
    }
  };

  return (
    <div className="p-8 space-y-8 animate-in fade-in duration-700">
      <div>
        <h2 className="text-3xl font-bold text-slate-900 tracking-tight">Tâches & Validations</h2>
        <p className="text-slate-500 mt-1">Gérez les circuits de signature et de validation sous votre responsabilité.</p>
      </div>

      {doneMessage && (
        <p role="status" className="rounded-2xl border border-emerald-200 bg-emerald-50 px-5 py-3 text-sm font-bold text-emerald-800">
          {doneMessage}
        </p>
      )}

      {isLoading && (
        <div className="flex items-center justify-center py-20">
          <div className="animate-spin rounded-full h-10 w-10 border-b-2 border-rdpc-blue"></div>
        </div>
      )}

      {error && (
        <div className="text-center py-20 text-red-500 font-bold">{error}</div>
      )}

      {!isLoading && !error && tasks.length === 0 && (
        <div className="glass p-12 rounded-[2rem] border-white text-center">
          <span className="material-symbols-outlined text-6xl text-slate-200 mb-4">task_alt</span>
          <p className="text-slate-400 font-bold text-lg">Aucune tâche en attente</p>
          <p className="text-slate-300 text-sm mt-1">Toutes les validations sont à jour.</p>
        </div>
      )}

      <div className="grid grid-cols-1 gap-6">
        {tasks.map((task) => (
          <div key={task.id} className="glass p-6 rounded-[2rem] border-white group hover:shadow-2xl hover:bg-white transition-all flex flex-col sm:flex-row sm:items-center gap-6">
            <DocumentThumbnail
              documentId={task.document_id}
              title={task.document?.title || 'Document sans titre'}
              fileType={task.document?.file_type}
            />

            <div className="flex-1 min-w-0">
              <div className="flex items-center gap-3 mb-1">
                <span className="px-2 py-0.5 rounded-md text-[10px] font-black uppercase tracking-widest bg-blue-500 text-white">
                  Étape {task.step_order}
                </span>
                <span className="text-[10px] font-bold text-slate-400 uppercase tracking-widest">{workflowStepStatusLabel(task.status)}</span>
              </div>
              <h3 className="text-lg font-bold text-slate-800">{task.label}</h3>
              <p className="text-sm text-slate-500">Document : <span className="font-bold text-slate-700">{task.document?.title || 'Document sans titre'}</span></p>
              <div className="mt-2"><ViewDocumentButton documentId={task.document_id} /></div>
            </div>

            <div className="flex flex-wrap gap-3">
              <button
                onClick={() => (isFinalSignature(task.expected_action_type) ? setSigning(task) : void decide(task, 'accept'))}
                disabled={processingId === task.id}
                className="px-6 py-3 bg-green-500 hover:bg-green-600 text-white rounded-2xl text-xs font-bold transition-all shadow-lg shadow-green-100 disabled:opacity-50"
              >
                {workflowActionLabel(task.expected_action_type)}
              </button>
              <button
                onClick={() => setRejecting(task)}
                disabled={processingId === task.id}
                className="px-6 py-3 bg-red-500 hover:bg-red-600 text-white rounded-2xl text-xs font-bold transition-all shadow-lg shadow-red-100 disabled:opacity-50"
              >
                Rejeter
              </button>
            </div>
          </div>
        ))}
      </div>

      <RejectReasonDialog
        documentTitle={rejecting ? rejecting.document?.title || rejecting.label : null}
        submitting={rejecting !== null && processingId === rejecting.id}
        onConfirm={(reason) => rejecting && void decide(rejecting, 'reject', reason)}
        onCancel={() => setRejecting(null)}
      />

      <ConfirmationModal
        open={signing !== null}
        title={workflowConfirmTitle(signing?.expected_action_type)}
        message={signing ? `« ${signing.document?.title || 'Document sans titre'} »` : ''}
        confirmLabel={workflowConfirmLabel(signing?.expected_action_type)}
        onCancel={() => setSigning(null)}
        onConfirm={() => {
          const task = signing;
          setSigning(null);
          if (task) void decide(task, 'accept');
        }}
      />

    </div>
  );
};

export default WorkflowTasks;
