import { test, expect } from '@playwright/test';
import { arrangeFiles } from '../../services/localOrganizer/arrangement';
import { probableCopiesNotice } from '../../services/localOrganizer/duplicates';

/** Fichier d'un octet : deux copies ont la même taille, comme une vraie copie. */
const fileNamed = (name: string) => new File(['x'], name, { lastModified: Date.UTC(2026, 10, 20) });

// Doublons probables : une copie faite par l'explorateur, le Finder ou le navigateur garde le nom d'origine.
test.describe('Rangement local : copies signalées comme doublons', () => {
  const groupsOf = (...files: File[]) => arrangeFiles(files, 'by_year').files.map((f) => f.duplicateGroupId ?? null);
  const ORIGINAL = 'rapport annuel.docx';
  for (const copy of [
    'rapport annuel (1).docx',
    'Copie de rapport annuel.docx',
    'rapport annuel - Copie.docx',
    'rapport annuel - Copie (2).docx',
    'rapport_annuel_copie.docx',
    'rapport annuel copie 2.docx',
    'Copy of rapport annuel.docx',
    'rapport annuel - Copy.docx',
    'rapport annuel (1) - Copie.docx',
  ]) {
    test(`« ${copy} » est un doublon de « ${ORIGINAL} »`, () => {
      const [a, b] = groupsOf(fileNamed(ORIGINAL), fileNamed(copy));
      expect(a).not.toBeNull();
      expect(b).toBe(a);
    });
  }

  test('même nom dans deux dossiers : toujours un doublon', () => {
    const [a, b] = groupsOf(fileNamed(ORIGINAL), fileNamed(ORIGINAL));
    expect(a).not.toBeNull();
    expect(b).toBe(a);
  });

  for (const [first, second] of [
    ['rapport annuel 2024.docx', 'rapport annuel 2025.docx'],
    ['rapport annuel.docx', 'rapport annuel (1).pdf'],
    ['diplome.pdf', 'copie conforme diplome.pdf'],
  ] as const) {
    test(`« ${first} » et « ${second} » restent distincts`, () => {
      expect(groupsOf(fileNamed(first), fileNamed(second))).toEqual([null, null]);
    });
  }

  test("une copie d'une autre taille n'est pas un doublon", () => {
    const changed = new File(['xy'], 'rapport annuel (1).docx', { lastModified: Date.UTC(2026, 10, 20) });
    expect(groupsOf(fileNamed(ORIGINAL), changed)).toEqual([null, null]);
  });

  test('un fichier nommé « copie » garde son nom', () => {
    const [a, b] = groupsOf(fileNamed('copie.pdf'), fileNamed('copie.pdf'));
    expect(a).not.toBeNull();
    expect(b).toBe(a);
  });
});

// Recette #568 : les copies étaient détectées mais l'aperçu n'en disait rien.
test.describe("Rangement local : avertissement de l'aperçu", () => {
  const filesOf = (...names: string[]) => arrangeFiles(names.map(fileNamed), 'by_year').files;

  test('aucune copie : rien à afficher', () => {
    expect(probableCopiesNotice(filesOf('facture_2025_03.pdf', 'budget_2025.xlsx'))).toBeNull();
  });

  test('deux copies : message au pluriel, liste sans les originaux', () => {
    const notice = probableCopiesNotice(
      filesOf('facture_2025_03.pdf', 'facture_2025_03 (1).pdf', 'budget_2025.xlsx', 'Copie de budget_2025.xlsx', 'note.docx'),
    );
    expect(notice?.count).toBe(2);
    expect(notice?.message).toBe(
      "2 fichiers semblent être des copies d'un autre fichier (même nom, même taille). Ils seront quand même copiés.",
    );
    expect(notice?.names.sort()).toEqual(['Copie de budget_2025.xlsx', 'facture_2025_03 (1).pdf']);
  });

  test('une copie : message au singulier', () => {
    expect(probableCopiesNotice(filesOf('rapport.docx', 'rapport - Copie.docx'))?.message).toBe(
      "1 fichier semble être la copie d'un autre fichier (même nom, même taille). Il sera quand même copié.",
    );
  });

  test('trois exemplaires du même fichier : deux copies', () => {
    expect(probableCopiesNotice(filesOf('plan.pdf', 'plan (1).pdf', 'plan (2).pdf'))?.names.sort()).toEqual([
      'plan (1).pdf',
      'plan (2).pdf',
    ]);
  });
});
