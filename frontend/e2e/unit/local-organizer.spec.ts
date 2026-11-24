import { test, expect } from '@playwright/test';
import { readFileSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { yearInfoForFile } from '../../services/localOrganizer/filenameYear';
import { arrangeFiles } from '../../services/localOrganizer/arrangement';
import { isSystemFile } from '../../services/localOrganizer/systemFiles';
import { buildRunListCsv, buildRunListPlainText } from '../../services/localLibraryExport';
import type { LocalLibraryRun } from '../../services/localLibrary';

/** Fichier vide, modifié en 2026 : la date du fichier ne doit jamais l'emporter sur l'année du nom. */
const fileNamed = (name: string) => new File(['x'], name, { lastModified: Date.UTC(2026, 10, 20) });

test.describe("Rangement local : l'année écrite dans le nom prime", () => {
  for (const [name, year] of [
    ['facture_2025_03_SONARA.pdf', '2025'],
    ['bulletin_paie_mars_2025.pdf', '2025'],
    ['budget_2025_DAF.xlsx', '2025'],
    ['contrat_maintenance_2025.docx', '2025'],
    ['rapport-2023-final.pdf', '2023'],
    ['facture ENEO mai 2024.pdf', '2024'],
    ['IMG_20250312_101523.jpg', '2025'],
    ['scan20231105.pdf', '2023'],
  ] as const) {
    test(`${name} → ${year}`, () => {
      expect(yearInfoForFile(fileNamed(name))).toEqual({ year, source: 'filename' });
    });
  }

  test("un nombre plus long n'est pas une année", () => {
    expect(yearInfoForFile(fileNamed('ref_120245_scan.pdf')).source).toBe('metadata');
  });

  test('8 chiffres sans mois ni jour valides ne sont pas une date', () => {
    expect(yearInfoForFile(fileNamed('dossier_20251399.pdf')).source).toBe('metadata');
  });
});

test.describe('Rangement local : fichiers système ignorés', () => {
  for (const name of ['desktop.ini', 'Desktop.ini', 'Thumbs.db', '.DS_Store', '~$rapport.docx', '._photo.jpg']) {
    test(`${name} est un fichier système`, () => {
      expect(isSystemFile(name)).toBe(true);
    });
  }

  for (const name of ['rapport.docx', 'notes.ini.txt', 'thumbs_up.png']) {
    test(`${name} est un fichier de l'utilisateur`, () => {
      expect(isSystemFile(name)).toBe(false);
    });
  }

  test("ils ne sont ni rangés ni copiés", () => {
    const tree = arrangeFiles([fileNamed('desktop.ini'), fileNamed('Thumbs.db'), fileNamed('budget_2025_DAF.xlsx')], 'by_year');
    expect(tree.files.map((f) => f.file.name)).toEqual(['budget_2025_DAF.xlsx']);
  });
});

test.describe('Bibliothèque : listes .txt et .csv triées par dossier', () => {
  const entry = (folder_path: string, name: string, size = 10) => ({ folder_path, name, size, last_modified: 0 });
  // Ordre d'écriture réel : les fichiers arrivent dans l'ordre du dossier source, pas du rangement.
  const run = {
    files: [
      entry('Finances/2025', 'facture_2025_03_SONARA.pdf'),
      entry('RH/2024', 'CV_candidat.pdf'),
      entry('Finances/2024', 'facture ENEO mai 2024.pdf'),
      entry('', 'lisez-moi.txt'),
      entry('Finances/2025', 'budget_2025_DAF.xlsx'),
    ],
  } as unknown as LocalLibraryRun;

  test('texte : racine, puis dossier par dossier', () => {
    expect(buildRunListPlainText(run).split('\n')).toEqual([
      'lisez-moi.txt',
      'Finances/2024/facture ENEO mai 2024.pdf',
      'Finances/2025/budget_2025_DAF.xlsx',
      'Finances/2025/facture_2025_03_SONARA.pdf',
      'RH/2024/CV_candidat.pdf',
    ]);
  });

  test('csv : même ordre, colonnes inchangées', () => {
    const lines = buildRunListCsv(run).split('\r\n');
    expect(lines[0]).toBe('chemin_relatif,taille_octets');
    expect(lines.slice(1).map((l) => l.split(',')[0])).toEqual([
      'lisez-moi.txt',
      'Finances/2024/facture ENEO mai 2024.pdf',
      'Finances/2025/budget_2025_DAF.xlsx',
      'Finances/2025/facture_2025_03_SONARA.pdf',
      'RH/2024/CV_candidat.pdf',
    ]);
  });
});

// Textes des deux écrans du rangement : même méthode que ui-jargon.spec.ts (sources lues, commentaires retirés).
const PAGES = join(dirname(fileURLToPath(import.meta.url)), '..', '..', 'profiles', 'tenant-admin', 'pages');
const withoutComments = (code: string) =>
  code.replace(/\/\*[\s\S]*?\*\//g, (c) => c.replace(/[^\n]/g, '')).replace(/(^|[^:])\/\/.*$/gm, '$1');
const pageText = (name: string) =>
  withoutComments(readFileSync(join(PAGES, name), 'utf8'))
    .split('\n')
    .filter((line) => !/console\.(warn|error|info|log)/.test(line));

test.describe('Rangement local : textes en français courant', () => {
  const FORBIDDEN = [
    { word: /IndexedDB/, why: 'dire « ce navigateur »' },
    { word: /manifeste/i, why: 'dire « liste des fichiers »' },
    { word: /\bKB\b|\bMB\b|\bGB\b/, why: 'tailles en Ko, Mo, Go' },
    { word: /Sans date|«\s*Autres\s*»/, why: 'les fichiers non classés vont dans 99_A_Verifier' },
    { word: /copie compte/, why: 'dire « copie du compte »' },
  ];
  for (const name of ['DirectoryIngestion.tsx', 'LocalLibraryPage.tsx']) {
    test(`${name} : aucun mot technique`, () => {
      const hits = pageText(name).flatMap((line, i) =>
        FORBIDDEN.filter(({ word }) => word.test(line)).map(({ why }) => `${name}:${i + 1} — ${line.trim()} (${why})`),
      );
      expect(hits).toEqual([]);
    });
  }
  test('les tailles affichées viennent du formateur en Ko', () => {
    const source = readFileSync(join(PAGES, 'DirectoryIngestion.tsx'), 'utf8');
    expect(source).toMatch(/import \{ formatFileSize \} from '\.\.\/\.\.\/\.\.\/lib\/uploadFeedback';/);
  });
});

// Classement intelligent sans règle ni plan : seul le nom du fichier décide (constats de recette du 22/11).
test.describe('Rangement local : classement par le nom du fichier', () => {
  const folderOf = (name: string) => arrangeFiles([fileNamed(name)], 'by_business_rules').files[0]?.folderPath ?? '';
  const CASES: Array<[string, string]> = [
    ['devis_travaux_bureau.pdf', '02_Finances_Comptabilite/'],
    ['proforma-imprimantes.xlsx', '02_Finances_Comptabilite/'],
    ['facture pro forma toner.pdf', '02_Finances_Comptabilite/'],
    ['curriculum vitae - candidat.pdf', '03_Ressources_Humaines/Documents_personnels/'],
    ['CV_candidat.pdf', '03_Ressources_Humaines/Documents_personnels/'],
    ['cv-assistante-direction.docx', '03_Ressources_Humaines/Documents_personnels/'],
    ['facture ENEO mai 2024.pdf', '02_Finances_Comptabilite/Factures/'],
    ['PV de recette lot 2.pdf', '04_Projets_et_Marches/Recettes_et_tests/'],
    ['cahier_de_recette_v3.xlsx', '04_Projets_et_Marches/Recettes_et_tests/'],
  ];
  for (const [name, expected] of CASES) {
    test(`${name} → ${expected}`, () => {
      expect(folderOf(name).slice(0, expected.length)).toBe(expected);
    });
  }
  test('une recette de cuisine ne va pas dans « Recettes et tests »', () => {
    expect(folderOf('recette_ndolé.txt')).not.toMatch(/Recettes_et_tests/);
  });
});
