import { test, expect } from '@playwright/test';
import JSZip from 'jszip';
import { readFileSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';
import type { ClassificationRule } from '../../types';
import {
  OFFICIAL_CLASSIFICATION_PLAN,
  arrangeFiles,
  downloadArrangedAsZip,
  prepareBusinessRulesForLocalMatching,
  writeArrangedToDirectory,
  type LocalClassificationLexicon,
} from '../../services/localOrganizer';
import { REVIEW_ROOT } from '../../services/localOrganizer/constants';

// Classement intelligent local : les règles de l'institution (libellés propres au tenant)
// sont ramenées au plan 01–06 ; une seule nomenclature de racines, quel que soit le jeu de règles.

const UNIT_DIR = dirname(fileURLToPath(import.meta.url));

interface ManifestRule {
  code: string; name: string; priority: number; isActive: boolean;
  filenamePattern: string | null; mimeTypePattern: string | null;
  domain: string; activity: string; yearStrategy: ClassificationRule['year_strategy'];
}
interface ManifestDomain { code: string; name: string; activities: Array<{ code: string; name: string }> }

const manifest = JSON.parse(readFileSync(join(UNIT_DIR, '..', 'data', 'demo-manifest.json'), 'utf8')) as {
  rules: ManifestRule[];
  classification: { domains: ManifestDomain[] };
};
const domains = manifest.classification.domains;
const domainName = (code: string) => domains.find((d) => d.code === code)!.name;
const activityName = (code: string) => domains.flatMap((d) => d.activities).find((a) => a.code === code)!.name;

/** Règles du jeu de démonstration, telles que l'API les renvoie au rangement local. */
const RULES = prepareBusinessRulesForLocalMatching(
  manifest.rules.map(
    (r) =>
      ({
        id: r.code, tenant_id: 't', code: r.code, name: r.name, priority: r.priority, is_active: r.isActive,
        source_scope: 'service', target_scope: 'service',
        filename_pattern: r.filenamePattern, mime_type_pattern: r.mimeTypePattern,
        domain_name: domainName(r.domain), activity_name: activityName(r.activity), year_strategy: r.yearStrategy,
      }) as ClassificationRule,
  ),
);
const LEXICON: LocalClassificationLexicon = {
  domains: domains.map((d) => ({ id: d.code, name: d.name })),
  activities: domains.flatMap((d) => d.activities.map((a) => ({ id: a.code, domain_id: d.code, name: a.name }))),
};

const MIME: Record<string, string> = { pdf: 'application/pdf', png: 'image/png', jpg: 'image/jpeg' };
const file = (name: string) =>
  new File([`contenu ${name}`], name, { type: MIME[name.split('.').pop()!] ?? '', lastModified: Date.UTC(2025, 5, 1) });

/** Les 33 fichiers du bureau filmé dans la vidéo d'accueil 1 (noms neutres). */
const BUREAU = [
  'facture_eau_2025_03.pdf', 'facture_eau_2025_03 (1).pdf', 'Facture-telephone-janvier-2026.pdf',
  'facture électricité mai 2024.pdf', 'facture_fournitures_bureau_2025.pdf', 'devis_travaux_peinture_2025.pdf',
  'devis climatisation salle reunion 2026.pdf', 'proforma_imprimantes_2025.pdf', 'bon de commande cartouches 2025.pdf',
  'Contrat de bail bureaux 2024.docx', 'contrat_prestation_nettoyage_2025.pdf', 'avenant contrat maintenance 2025.docx',
  'convention de stage 2026.pdf', 'bulletin_paie_2025_03.pdf', 'Bulletin de salaire avril 2025.pdf',
  'bulletin-paie-mai-2025.pdf', 'CV_candidat_comptable_2025.pdf', 'curriculum vitae - assistante de direction.docx',
  'CV-final-v2.docx', 'attestation de travail 2025.pdf', 'demande de conge annuel 2025.docx',
  'budget_previsionnel_2025.xlsx', 'budget_previsionnel_2026.xlsx', 'tableau suivi courriers 2025.xlsx',
  'note de service n°12 2025.docx', 'Compte rendu réunion du 15 mars 2025.docx',
  'proces-verbal conseil de direction 2024.pdf', 'rapport activite annuel 2024.pdf',
  'marche public fournitures 2025 - avis.pdf', 'IMG_20250312_101523.jpg', 'photo identite agent.png',
  'Capture ecran 2025-05-10.png', 'Document1.docx',
].map(file);

const tree = () => arrangeFiles(BUREAU, 'by_business_rules', RULES, LEXICON);
const pathOf = (t: ReturnType<typeof tree>, name: string) => t.files.find((f) => f.file.name === name)!.folderPath;
const ALLOWED_ROOTS = new Set([...Object.keys(OFFICIAL_CLASSIFICATION_PLAN), REVIEW_ROOT]);

test.describe('Rangement local : une seule nomenclature de racines', () => {
  test('toutes les racines appartiennent au plan 01–06 ou à 99_A_Verifier', () => {
    const t = tree();
    expect(t.files).toHaveLength(33);
    const roots = new Set(t.files.map((f) => f.folderPath.split('/')[0]!));
    expect([...roots].filter((r) => !ALLOWED_ROOTS.has(r))).toEqual([]);
  });

  test('les règles du tenant sont ramenées au plan : finances sous 02, paie sous 03', () => {
    const t = tree();
    for (const name of ['facture_eau_2025_03.pdf', 'devis_travaux_peinture_2025.pdf', 'bon de commande cartouches 2025.pdf']) {
      expect(pathOf(t, name), name).toMatch(/^02_Finances_Comptabilite\//);
    }
    for (const name of ['bulletin_paie_2025_03.pdf', 'Bulletin de salaire avril 2025.pdf', 'bulletin-paie-mai-2025.pdf']) {
      expect(pathOf(t, name), name).toMatch(/^03_Ressources_Humaines\//);
    }
    // Une règle projetée garde la main (source et motif conservés dans la décision).
    const facture = t.files.find((f) => f.file.name === 'facture_eau_2025_03.pdf')!;
    expect(facture.decision.source).toBe('business_rule');
  });

  test('un contrat attrapé par la règle « maintenance » de la DSI ne part pas sous l’informatique', () => {
    const t = tree();
    for (const name of ['Contrat de bail bureaux 2024.docx', 'contrat_prestation_nettoyage_2025.pdf']) {
      expect(pathOf(t, name), name).not.toMatch(/^05_Systemes_Information\//);
    }
  });
});

/** Dossier de poste en mémoire (sous-ensemble de FileSystemDirectoryHandle utilisé par l'écriture). */
class MemoryDir {
  dirs = new Map<string, MemoryDir>();
  files = new Map<string, Blob>();
  async getDirectoryHandle(name: string, _opts?: { create?: boolean }) {
    if (!this.dirs.has(name)) this.dirs.set(name, new MemoryDir());
    return this.dirs.get(name)!;
  }
  async getFileHandle(name: string, opts?: { create?: boolean }) {
    if (!opts?.create && !this.files.has(name)) throw Object.assign(new Error(name), { name: 'NotFoundError' });
    return {
      createWritable: async () => ({ write: async (b: Blob) => { this.files.set(name, b); }, close: async () => undefined }),
    };
  }
}

test.describe('Rangement local : contrat LocalWriteResult inchangé', () => {
  test('écriture sur le poste : 33 fichiers, aucune erreur, racines du plan', async () => {
    const root = new MemoryDir();
    const res = await writeArrangedToDirectory(root as unknown as FileSystemDirectoryHandle, tree());
    expect(res).toEqual({ ok: 33, errors: [] });
    expect([...root.dirs.keys()].filter((r) => !ALLOWED_ROOTS.has(r))).toEqual([]);
  });

  test('ZIP : même contrat, mêmes 33 fichiers, rangés sous les racines du plan', async () => {
    const g = globalThis as Record<string, unknown>;
    g.document ??= { createElement: () => ({ click() {}, remove() {} }), body: { appendChild() {} } };
    g.FileReader ??= class {
      result: ArrayBuffer | null = null;
      onload: ((e: { target: unknown }) => void) | null = null;
      onerror: ((e: unknown) => void) | null = null;
      readAsArrayBuffer(b: Blob) {
        b.arrayBuffer().then((r) => { this.result = r; this.onload?.({ target: this }); }, (e) => this.onerror?.(e));
      }
    };
    // Le blob remis au téléchargement est relu : le ZIP porte les chemins de rangement, pas seulement 33 fichiers.
    let zipBlob: Blob | undefined;
    const createObjectURL = URL.createObjectURL;
    URL.createObjectURL = (b: Blob) => { zipBlob = b; return 'blob:rangement'; };
    let res: Awaited<ReturnType<typeof downloadArrangedAsZip>>;
    try {
      res = await downloadArrangedAsZip(tree(), 'rangement.zip');
    } finally {
      URL.createObjectURL = createObjectURL;
    }
    expect(res).toEqual({ ok: 33, errors: [] });
    expect(zipBlob, 'ZIP remis au téléchargement').toBeDefined();
    const entries = Object.values((await JSZip.loadAsync(await zipBlob!.arrayBuffer())).files)
      .filter((e) => !e.dir)
      .map((e) => e.name);
    expect(entries).toHaveLength(33);
    expect(entries.map((p) => p.split('/')[0]!).filter((r) => !ALLOWED_ROOTS.has(r))).toEqual([]);
    // Chaque fichier est dans le ZIP au chemin que l'aperçu annonce.
    expect(entries.sort()).toEqual(tree().files.map((f) => `${f.folderPath}/${f.newName}`).sort());
    expect(entries.some((p) => p.startsWith('02_Finances_Comptabilite/'))).toBe(true);
    expect(entries.some((p) => p.startsWith('03_Ressources_Humaines/'))).toBe(true);
  });
});
