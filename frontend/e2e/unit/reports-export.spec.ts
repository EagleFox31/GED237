import { test, expect } from '@playwright/test';
import * as XLSX from 'xlsx';
import { buildReportsViewModel } from '../../profiles/tenant-admin/pages/reports/reportsViewModel';
import { buildReportsRowsWorkbook } from '../../profiles/tenant-admin/pages/reports/reportsExport';

// Recette rec10 (22/11) : dans l'export Excel de l'onglet Services, un service compte
// aussi ses services rattachés. Additionner la colonne donnait 702 pour 351 documents.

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

const build = (services = [unit('cabinet', 351, 2), unit('drh', 140, 1), unit('daf', 137, 1), unit('dsi', 74, 0)]) =>
  buildReportsViewModel({
    tenantMetrics: null,
    documentStats: { total: 351, by_status: { draft: 351 } },
    workflowStats: { active_workflow_steps: 4 },
    documentActivity: null,
    workflowActivity: { blocked_workflows_estimated: 2 } as never,
    serviceActivity: {
      services,
      total_services: services.length,
      overloaded_services: 0,
      services_with_reviews: 0,
      documents_in_progress_total: 351,
      estimated_delays_total: 2,
      availability: {},
    },
    classificationReviews: [] as never,
  });

const sheetLines = (workbook: XLSX.WorkBook): unknown[][] => {
  const sheet = workbook.Sheets.Indicateurs;
  if (!sheet) throw new Error('feuille Indicateurs absente');
  return XLSX.utils.sheet_to_json<unknown[]>(sheet, { header: 1, defval: '' });
};

test.describe('export Excel des rapports : onglet Services', () => {
  test('la ligne Total reprend les totaux du serveur, pas la somme des lignes', () => {
    const vm = build();
    const lines = sheetLines(buildReportsRowsWorkbook(XLSX, vm.rowsByMode.services, vm.exportFooterByMode.services));
    const header = lines[0] ?? [];
    const total = lines.find((line) => line[1] === 'Total');
    expect(total, 'ligne Total absente').toBeTruthy();
    const cell = (name: string) => total?.[header.indexOf(name)];
    expect(cell('Rubrique')).toBe('Services');
    expect(cell('Valeur')).toBe('351 en cours');
    expect(cell('Suite à donner')).toBe('2 retard(s) estimé(s)');
    // Pas de total fiable pour ces colonnes : elles restent vides.
    expect(cell('État')).toBe('');
    expect(cell('Détail')).toBe('');
    const flat = lines.flat().map(String).join(' | ');
    expect(flat).not.toContain('702');
  });

  test('la note sous le tableau dit de ne pas additionner les lignes', () => {
    const vm = build();
    const lines = sheetLines(buildReportsRowsWorkbook(XLSX, vm.rowsByMode.services, vm.exportFooterByMode.services));
    const note = String(lines.at(-1)?.[0]);
    expect(note).toContain('services qui lui sont rattachés');
    expect(note).toContain("Le total est celui affiché à l'écran");
    // Une ligne vide sépare le total de la note.
    expect(lines.at(-2)?.every((value) => value === '')).toBe(true);
  });

  test('les lignes de service restent intactes au-dessus du total', () => {
    const vm = build();
    const lines = sheetLines(buildReportsRowsWorkbook(XLSX, vm.rowsByMode.services, vm.exportFooterByMode.services));
    expect(lines.length).toBe(1 + vm.rowsByMode.services.length + 3);
    expect(lines.findIndex((line) => line[1] === 'Total')).toBe(1 + vm.rowsByMode.services.length);
  });

  test('sans pied de tableau, le classeur est inchangé', () => {
    const vm = build();
    const lines = sheetLines(buildReportsRowsWorkbook(XLSX, vm.rowsByMode.services));
    expect(lines.length).toBe(1 + vm.rowsByMode.services.length);
    expect(vm.exportFooterByMode.synthese).toBeUndefined();
    expect(vm.exportFooterByMode.documents).toBeUndefined();
  });

  test('aucun service : pas de ligne Total', () => {
    const vm = build([]);
    expect(vm.exportFooterByMode.services).toBeUndefined();
  });
});
