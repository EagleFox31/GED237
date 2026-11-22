// Spec pur (npm run test:unit) : aucun mot technique interne dans les textes de l'interface (REC-14).
// Les sources sont lues telles quelles, commentaires retirés : un identifiant de code contenant le mot échoue
// aussi, ce qui reste acceptable tant que le mot n'est utilisé nulle part dans le code de l'interface.
import { test, expect } from '@playwright/test';
import { readdirSync, readFileSync, statSync } from 'node:fs';
import { dirname, join, relative } from 'node:path';
import { fileURLToPath } from 'node:url';

// Mots à ne jamais montrer à l'utilisateur. Ajouter ici un mot interdit, avec sa raison.
const FORBIDDEN = [
  { word: /\bstaging\b/i, why: 'zone technique d’import ; dire « en attente de classement »' },
];
const ROOT = join(dirname(fileURLToPath(import.meta.url)), '..', '..');
const UI_DIRS = ['App.tsx', 'components', 'profiles', 'lib', 'hooks', 'constants', 'constants.tsx'];

const sources = (path: string): string[] => {
  if (statSync(path).isFile()) return /\.tsx?$/.test(path) ? [path] : [];
  return readdirSync(path).flatMap((name) => sources(join(path, name)));
};
// Commentaires retirés en gardant les sauts de ligne, pour que les numéros de ligne restent justes.
const withoutComments = (code: string) =>
  code.replace(/\/\*[\s\S]*?\*\//g, (c) => c.replace(/[^\n]/g, '')).replace(/(^|[^:])\/\/.*$/gm, '$1');

test('les textes de l’interface ne contiennent aucun mot technique interne', () => {
  const hits = UI_DIRS.flatMap((dir) => sources(join(ROOT, dir))).flatMap((file) =>
    withoutComments(readFileSync(file, 'utf8'))
      .split('\n')
      .flatMap((line, i) =>
        FORBIDDEN.filter(({ word }) => word.test(line)).map(
          ({ why }) => `${relative(ROOT, file)}:${i + 1} — ${line.trim()} (${why})`,
        ),
      ),
  );
  expect(hits).toEqual([]);
});
