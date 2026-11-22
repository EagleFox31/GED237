/**
 * Balises d'aperçu de lien qui exigent une adresse absolue (og:image, twitter:image).
 * L'origine publique vient du réglage de build `VITE_PUBLIC_URL` (ex. https://ged.example.cm) :
 * aucun domaine n'est codé en dur. Réglage vide → aucune de ces balises (une adresse relative
 * serait ignorée par WhatsApp et les réseaux) ; le titre et la description restent dans index.html.
 */
export const LINK_PREVIEW_IMAGE = 'og-image.png';
export const LINK_PREVIEW_SIZE = { width: 1200, height: 630 } as const;

export type MetaTag = { tag: 'meta'; attrs: Record<string, string>; injectTo: 'head' };

/** Adresse absolue de l'image, ou `null` si le réglage est vide. Lève une erreur claire s'il est invalide. */
export const linkPreviewImageUrl = (publicUrl: string | undefined, base: string): string | null => {
  const raw = (publicUrl ?? '').trim();
  if (!raw) return null;
  let origin: URL;
  try {
    origin = new URL(raw);
  } catch {
    throw new Error(`VITE_PUBLIC_URL invalide (« ${raw} ») : attendu une origine comme https://ged.example.cm`);
  }
  if (origin.protocol !== 'https:' && origin.protocol !== 'http:') {
    throw new Error(`VITE_PUBLIC_URL doit commencer par https:// ou http:// (reçu « ${raw} »)`);
  }
  // `base` (ex. /edossier/) est absolu : seule l'origine du réglage compte.
  return new URL(`${base.endsWith('/') ? base : `${base}/`}${LINK_PREVIEW_IMAGE}`, origin.origin).href;
};

export const linkPreviewImageTags = (publicUrl: string | undefined, base: string): MetaTag[] => {
  const image = linkPreviewImageUrl(publicUrl, base);
  if (!image) return [];
  const meta = (attrs: Record<string, string>): MetaTag => ({ tag: 'meta', attrs, injectTo: 'head' });
  return [
    meta({ property: 'og:image', content: image }),
    meta({ property: 'og:image:width', content: String(LINK_PREVIEW_SIZE.width) }),
    meta({ property: 'og:image:height', content: String(LINK_PREVIEW_SIZE.height) }),
    meta({ property: 'og:image:alt', content: 'E-Dossier Cameroun, gestion électronique de documents' }),
    meta({ name: 'twitter:image', content: image }),
  ];
};
