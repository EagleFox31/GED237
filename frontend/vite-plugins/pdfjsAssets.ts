/**
 * Ressources de pdf.js servies par l'application elle-même, sans CDN (même règle que le worker) :
 * - wasm : décodeurs des images de PDF scannés (JPEG 2000, JBIG2) et des profils de couleur,
 *   avec leur repli en JavaScript pour les navigateurs sans WebAssembly ;
 * - standard_fonts : polices standard absentes du PDF (Symbol, ZapfDingbats…) ;
 * - cmaps : tables de caractères prédéfinies (textes chinois, japonais, coréens) ;
 * - iccs : profil de couleur CMJN.
 * Le worker de pdf.js ne télécharge un fichier que si le PDF ouvert en a besoin.
 * Le moteur de scripts de pdf.js (quickjs) n'est pas copié : les scripts d'un PDF ne s'exécutent jamais.
 *
 * Plugin maison plutôt qu'une dépendance de copie de fichiers : une liste fermée de fichiers,
 * le même chemin en développement et dans le build, aucun paquet de plus.
 */
import fs from 'node:fs';
import { createRequire } from 'node:module';
import path from 'node:path';
import type { Plugin } from 'vite';

/** Dossier des ressources sous la base de l'application (repris par components/preview/pdfjs.ts). */
export const PDFJS_ASSETS_DIR = 'pdfjs';

const KEEP: Record<string, RegExp> = {
  cmaps: /^(.+\.bcmap|LICENSE)$/,
  standard_fonts: /^(.+\.(pfb|ttf)|LICENSE_.+)$/,
  wasm: /^((openjpeg|jbig2|qcms)[\w-]*\.(wasm|js)|LICENSE_(PDFJS_)?(OPENJPEG|JBIG2|QCMS))$/,
  iccs: /^(.+\.icc|LICENSE)$/,
};

const CONTENT_TYPES: Record<string, string> = {
  '.wasm': 'application/wasm',
  '.js': 'text/javascript',
};

const pdfjsRoot = (): string => path.dirname(createRequire(import.meta.url).resolve('pdfjs-dist/package.json'));

/** Fichiers servis, relatifs à la racine de pdfjs-dist (« wasm/openjpeg.wasm »…). */
export const pdfjsAssetFiles = (root: string = pdfjsRoot()): string[] =>
  Object.entries(KEEP)
    .flatMap(([dir, keep]) => fs.readdirSync(path.join(root, dir))
      .filter((name) => keep.test(name))
      .map((name) => `${dir}/${name}`))
    .sort();

export const pdfjsAssets = (): Plugin => {
  let files: Set<string> | null = null;
  const served = (): Set<string> => {
    files ??= new Set(pdfjsAssetFiles());
    return files;
  };
  return {
    name: 'pdfjs-assets',
    configureServer(server) {
      const prefix = `${server.config.base}${PDFJS_ASSETS_DIR}/`;
      server.middlewares.use((req, res, next) => {
        const url = (req.url ?? '').split('?')[0] ?? '';
        const file = url.startsWith(prefix) ? url.slice(prefix.length) : '';
        // Liste fermée : aucun autre fichier du disque n'est servi.
        if (!served().has(file)) {
          next();
          return;
        }
        res.setHeader('Content-Type', CONTENT_TYPES[path.extname(file)] ?? 'application/octet-stream');
        res.end(fs.readFileSync(path.join(pdfjsRoot(), file)));
      });
    },
    generateBundle() {
      const root = pdfjsRoot();
      for (const file of served()) {
        this.emitFile({ type: 'asset', fileName: `${PDFJS_ASSETS_DIR}/${file}`, source: fs.readFileSync(path.join(root, file)) });
      }
    },
  };
};
