import { test, expect } from '@playwright/test';
import { buildReportsViewModel } from '../../profiles/tenant-admin/pages/reports/reportsViewModel';

// Recette rec10 (22/11) : « Documents en cours 702 » pour 351 documents, et
// « Retards estimés » à 0 sur Services contre 47 sur la Synthèse.

const unit = (id: string, inProgress: number, delays: number) => ({
  id,
  label: id,
  documents_total: inProgress,
  documents_in_progress: inProgress,
  documents_needing_review: 0,
  open_workflows: 0,
  estimated_delays: delays,
  average_workflow_days: 0,
  active_users: 0,
  inactive_users: 0,
});

const build = (overrides: Record<string, unknown> = {}) =>
  buildReportsViewModel({
    tenantMetrics: null,
    documentStats: { total: 351, by_status: { draft: 351 } },
    workflowStats: { active_workflow_steps: 4 },
    documentActivity: null,
    workflowActivity: { blocked_workflows_estimated: 2 } as never,
    // The root unit's row already holds its directions: 351 = 140 + 137 + 74.
    serviceActivity: {
      services: [unit('cabinet', 351, 2), unit('drh', 140, 1), unit('daf', 137, 1), unit('dsi', 74, 0)],
      total_services: 4,
      overloaded_services: 4,
      services_with_reviews: 0,
      documents_in_progress_total: 351,
      estimated_delays_total: 2,
      availability: {},
    },
    classificationReviews: [
      { review_status: 'open', review_source: 'document' },
      { review_status: 'open', review_source: 'import_job_item' },
    ] as never,
    ...overrides,
  });

const kpi = (items: { id: string; value: string }[], id: string) =>
  items.find((item) => item.id === id)?.value;

test.describe('rapports : totaux comptés une seule fois', () => {
  test('Services : documents en cours et retards viennent des totaux du serveur', () => {
    const vm = build();
    expect(kpi(vm.serviceKpis, 'services-documents-in-progress')).toBe('351');
    expect(kpi(vm.serviceKpis, 'services-overloaded')).toBe('2');
  });

  test('Synthèse : retards estimés = même mesure que les autres onglets', () => {
    const vm = build();
    expect(kpi(vm.kpis, 'estimated_delay_pressure')).toBe('2');
    const row = vm.rowsByMode.synthese.find((item) => item.id === 'syn-estimated-delays');
    expect(row?.value).toBe(2);
  });

  test('Synthèse : les reprises ouvertes ne comptent pas comme retards', () => {
    const vm = build({ workflowActivity: { blocked_workflows_estimated: 0 } as never });
    expect(kpi(vm.kpis, 'estimated_delay_pressure')).toBe('0');
  });
});

test.describe('Synthèse : cartes « Documents classés » et « Validations »', () => {
  const card = (items: { id: string; label: string }[], id: string) => items.find((item) => item.id === id);

  test('les valeurs viennent des champs du serveur', () => {
    const vm = build({
      documentActivity: { classified_documents: 349, signals: {} } as never,
      workflowActivity: { blocked_workflows_estimated: 2, validation_documents: 12 } as never,
    });
    expect(card(vm.kpis, 'documents_classified')?.label).toBe('Documents classés');
    expect(kpi(vm.kpis, 'documents_classified')).toBe('349');
    expect(card(vm.kpis, 'validation_documents')?.label).toBe('Validations');
    expect(kpi(vm.kpis, 'validation_documents')).toBe('12');
  });

  test('champ absent ou réponse en échec : 0', () => {
    // Serveur qui n'envoie pas encore les champs.
    const older = build({ documentActivity: { reviewed_documents: 3, signals: {} } as never });
    expect(kpi(older.kpis, 'documents_classified')).toBe('0');
    expect(kpi(older.kpis, 'validation_documents')).toBe('0');
    // Appels en échec : pas de réponse du tout.
    const failed = build({ documentActivity: null, workflowActivity: null });
    expect(kpi(failed.kpis, 'documents_classified')).toBe('0');
    expect(kpi(failed.kpis, 'validation_documents')).toBe('0');
  });

  test('les autres cartes ne changent pas', () => {
    const before = build();
    const after = build({
      documentActivity: { classified_documents: 349, signals: {} } as never,
      workflowActivity: { blocked_workflows_estimated: 2, validation_documents: 12 } as never,
    });
    expect(kpi(after.kpis, 'documents_in_progress')).toBe(kpi(before.kpis, 'documents_in_progress'));
    expect(after.kpis.map((item) => item.id)).toEqual([
      'documents_total',
      'documents_classified',
      'documents_to_classify',
      'documents_in_progress',
      'documents_processed',
      'validation_documents',
      'estimated_delay_pressure',
      'processing_rate',
    ]);
  });
});

// Contrat du serveur (23/11) : « en cours » = en validation ou revenus pour correction, sans les brouillons ;
// « À ranger » = documents pas encore rangés ; taux de traitement = rangés / suivis.
test.describe('Synthèse : « en cours », « À ranger » et taux de traitement', () => {
  const activity = (fields: Record<string, unknown>) => ({ signals: {}, ...fields }) as never;
  const row = (vm: ReturnType<typeof build>, id: string) => vm.rowsByMode.synthese.find((item) => item.id === id)?.value;
  const withStatuses = { documentStats: { total: 351, by_status: { draft: 300, in_review: 5, returned: 2, archived: 44 } } };

  test('les valeurs viennent des champs du serveur', () => {
    const vm = build({
      ...withStatuses,
      documentActivity: activity({
        total_active_documents: 351,
        classified_documents: 349,
        in_progress_documents: 7,
        to_classify_documents: 2,
      }),
    });
    expect(kpi(vm.kpis, 'documents_in_progress')).toBe('7');
    expect(kpi(vm.kpis, 'documents_to_classify')).toBe('2');
    expect(kpi(vm.kpis, 'processing_rate')).toBe('99%');
    // Tableau de la Synthèse (et donc son export) : mêmes valeurs que les cartes.
    expect(row(vm, 'syn-in-progress')).toBe(7);
    expect(row(vm, 'syn-to-classify')).toBe(2);
    expect(row(vm, 'syn-processing-rate')).toBe('99%');
  });

  test('« en cours » absent : validation + correction par statut, jamais les brouillons', () => {
    const vm = build({ ...withStatuses, documentActivity: activity({ total_active_documents: 351, classified_documents: 349 }) });
    expect(kpi(vm.kpis, 'documents_in_progress')).toBe('7');
    expect(row(vm, 'syn-in-progress')).toBe(7);
    // Sans aucune réponse : 0, pas les 351 brouillons.
    expect(kpi(build({ documentActivity: null }).kpis, 'documents_in_progress')).toBe('0');
  });

  test('« À ranger » absent : 0', () => {
    const vm = build({ documentActivity: activity({ total_active_documents: 351, classified_documents: 349 }) });
    expect(kpi(vm.kpis, 'documents_to_classify')).toBe('0');
    expect(kpi(build({ documentActivity: null }).kpis, 'documents_to_classify')).toBe('0');
  });

  test('taux : ancien calcul seulement si les champs manquent ; 0 % sans document suivi', () => {
    // 44 archivés / 351 suivis = 13 % (états finaux), faute des champs du serveur.
    const older = build({ ...withStatuses, documentActivity: null });
    expect(kpi(older.kpis, 'processing_rate')).toBe('13%');
    const empty = build({ documentActivity: activity({ total_active_documents: 0, classified_documents: 0 }) });
    expect(kpi(empty.kpis, 'processing_rate')).toBe('0%');
  });

  test('aucune aide ne parle de brouillon', () => {
    const vm = build();
    const texts = [
      ...vm.kpis.flatMap((item) => [item.helper, item.shortHelper]),
      ...vm.rowsByMode.synthese.map((item) => item.detail),
    ];
    for (const text of texts) expect(text ?? '').not.toMatch(/brouillon/i);
  });
});

// Décision du PO (23/11) : en vue « service » (manager, admin de service), les mêmes cartes que l'institution,
// calculées sur les réponses /reports/* que le serveur limite au service. Jeu de démo : UNIT001 et MGR001.
test.describe('vue « service » : mêmes cartes, chiffres du service', () => {
  const serviceView = (total: number, classified: number, inProgress: number, toClassify: number) =>
    buildReportsViewModel({
      tenantMetrics: null,
      documentStats: null,
      workflowStats: null,
      documentActivity: {
        total_active_documents: total,
        classified_documents: classified,
        in_progress_documents: inProgress,
        to_classify_documents: toClassify,
        by_status: [{ key: 'archived', label: 'Archivé', value: classified }],
        signals: {},
      } as never,
      workflowActivity: { blocked_workflows_estimated: 0, validation_documents: 3 } as never,
      serviceActivity: null,
      classificationReviews: [],
      scope: 'unit',
    });

  test('UNIT001 : 140 suivis, 140 classés, 0 en cours, 0 à ranger, 100 % avec le nombre brut', () => {
    const vm = serviceView(140, 140, 0, 0);
    expect(kpi(vm.kpis, 'documents_total')).toBe('140');
    expect(kpi(vm.kpis, 'documents_classified')).toBe('140');
    expect(kpi(vm.kpis, 'documents_in_progress')).toBe('0');
    expect(kpi(vm.kpis, 'documents_to_classify')).toBe('0');
    expect(kpi(vm.kpis, 'processing_rate')).toBe('100%');
    expect(vm.kpis.find((item) => item.id === 'processing_rate')?.valueDetail).toBe('(140 / 140)');
    expect(kpi(vm.kpis, 'documents_processed')).toBe('140');
    expect(kpi(vm.kpis, 'validation_documents')).toBe('3');
  });

  test('MGR001 : 137 suivis, 135 classés, 2 en cours, 2 à ranger', () => {
    const vm = serviceView(137, 135, 2, 2);
    expect(kpi(vm.kpis, 'documents_total')).toBe('137');
    expect(kpi(vm.kpis, 'documents_classified')).toBe('135');
    expect(kpi(vm.kpis, 'documents_in_progress')).toBe('2');
    expect(kpi(vm.kpis, 'documents_to_classify')).toBe('2');
    expect(kpi(vm.kpis, 'processing_rate')).toBe('99%');
    expect(vm.kpis.find((item) => item.id === 'processing_rate')?.valueDetail).toBe('(135 / 137)');
  });

  test('ni nombre de services ni services à revoir ; aides au service, pas à l’institution', () => {
    const vm = serviceView(140, 140, 0, 0);
    expect(vm.serviceKpis.map((item) => item.id)).toEqual(['services-documents-in-progress', 'services-overloaded']);
    for (const item of [...vm.kpis, ...vm.documentKpis]) {
      expect(`${item.helper} ${item.shortHelper ?? ''}`).not.toMatch(/institution/i);
    }
  });

  test('administrateur : mêmes chiffres qu’avant, lus dans document-activity (351, 349, 2, 2, 99 %)', () => {
    const vm = buildReportsViewModel({
      tenantMetrics: { documents: { total: 351 } } as never,
      documentStats: { total: 351, by_status: { archived: 349 } },
      workflowStats: null,
      documentActivity: {
        total_active_documents: 351,
        classified_documents: 349,
        in_progress_documents: 2,
        to_classify_documents: 2,
        by_status: [{ key: 'archived', label: 'Archivé', value: 349 }],
        signals: {},
      } as never,
      workflowActivity: null,
      serviceActivity: null,
      classificationReviews: [],
    });
    expect(kpi(vm.kpis, 'documents_total')).toBe('351');
    expect(kpi(vm.kpis, 'documents_classified')).toBe('349');
    expect(kpi(vm.kpis, 'documents_in_progress')).toBe('2');
    expect(kpi(vm.kpis, 'documents_to_classify')).toBe('2');
    expect(kpi(vm.kpis, 'processing_rate')).toBe('99%');
    expect(kpi(vm.kpis, 'documents_processed')).toBe('349');
    expect(vm.serviceKpis).toHaveLength(4);
    expect(vm.kpis.find((item) => item.id === 'processing_rate')?.valueDetail).toBeUndefined();
  });
});
