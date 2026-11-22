import path from 'path';
import { defineConfig, loadEnv } from 'vite';
import react from '@vitejs/plugin-react';
import { linkPreviewImageTags } from './scripts/link-preview/meta';

const BASE = '/edossier/';

export default defineConfig(({ mode }) => {
  // Origine publique pour l'image d'aperçu de lien (og:image) ; vide = pas d'image dans l'aperçu.
  const { VITE_PUBLIC_URL } = loadEnv(mode, process.cwd(), 'VITE_');
  return {
    server: {
      port: 5173,
      host: '0.0.0.0',
    },
    plugins: [
      react(),
      { name: 'link-preview-image', transformIndexHtml: () => linkPreviewImageTags(VITE_PUBLIC_URL, BASE) },
    ],
    resolve: {
      alias: {
        '@': path.resolve(__dirname, '.'),
      }
    },
    base: BASE
  };
});
