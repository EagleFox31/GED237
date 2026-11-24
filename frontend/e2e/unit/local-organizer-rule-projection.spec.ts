import { test, expect } from '@playwright/test';
import type { ClassificationRule } from '../../types';
import {
  OFFICIAL_CLASSIFICATION_PLAN,
  arrangeFiles,
  prepareBusinessRulesForLocalMatching,
  type LocalClassificationLexicon,
} from '../../services/localOrganizer';
import { REVIEW_ROOT } from '../../services/localOrganizer/constants';

// Projection d'une règle de classement sur le plan 01–06, hors jeu de démonstration :
// une règle aux libellés de l'institution, une règle dont le domaine n'a pas d'équivalent dans le plan.

const rule = (code: string, pattern: string, domain: string, activity: string) =>
  ({
    id: code, tenant_id: 't', code, name: code, priority: 1, is_active: true,
    source_scope: 'service', target_scope: 'service',
    filename_pattern: pattern, mime_type_pattern: null,
    domain_name: domain, activity_name: activity, year_strategy: 'document_date',
  }) as unknown as ClassificationRule;

const RULES = prepareBusinessRulesForLocalMatching([
  rule('R-FIN', 'facture;fournisseur', 'Finances et comptabilité', 'Factures fournisseurs'),
  rule('R-HORS-PLAN', 'zorglub', 'Zorglub interne', 'Archives zorglub'),
]);
const NO_LEXICON: LocalClassificationLexicon = { domains: [], activities: [] };
const pdf = (name: string) =>
  new File([`contenu ${name}`], name, { type: 'application/pdf', lastModified: Date.UTC(2025, 5, 1) });
const ALLOWED_ROOTS = new Set([...Object.keys(OFFICIAL_CLASSIFICATION_PLAN), REVIEW_ROOT]);
const arrangeOne = (name: string) => arrangeFiles([pdf(name)], 'by_business_rules', RULES, NO_LEXICON).files[0]!;

test.describe('Rangement local : une règle est ramenée au plan 01–06', () => {
  test('libellés de l’institution : la règle range sous 02, sans recopier son domaine', () => {
    const placed = arrangeOne('facture fournisseur eau 2025.pdf');
    expect(placed.folderPath).toMatch(/^02_Finances_Comptabilite\//);
    expect(placed.folderPath).not.toMatch(/Finances_et_comptabilit/i);
    expect(placed.decision.source).toBe('business_rule');
  });

  test('domaine sans équivalent dans le plan : la règle n’impose pas son chemin', () => {
    const placed = arrangeOne('zorglub rapport 2025.pdf');
    expect(ALLOWED_ROOTS.has(placed.folderPath.split('/')[0]!)).toBe(true);
    expect(placed.folderPath).not.toMatch(/zorglub/i);
    expect(placed.decision.source).not.toBe('business_rule');
  });
});
