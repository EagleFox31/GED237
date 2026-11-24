import { useEffect, useRef, useState } from 'react';

import { api } from '../../services/api';

/**
 * URL locale de la vignette d'un document, demandée une seule fois quand l'élément devient visible.
 * null tant qu'elle n'est pas chargée, si elle n'existe pas ou si le chargement échoue (repli à l'appelant).
 */
export function useVisibleThumbnail<T extends Element>(documentId: string, enabled: boolean) {
  const ref = useRef<T | null>(null);
  const [visible, setVisible] = useState(false);
  const [url, setUrl] = useState<string | null>(null);

  useEffect(() => {
    const node = ref.current;
    if (!enabled || visible || !node) return;
    if (typeof IntersectionObserver === 'undefined') {
      setVisible(true);
      return;
    }
    const observer = new IntersectionObserver(
      (entries) => {
        if (entries.some((e) => e.isIntersecting)) {
          setVisible(true);
          observer.disconnect();
        }
      },
      // Un peu de marge : la vignette est prête quand la carte arrive à l'écran.
      { rootMargin: '200px' },
    );
    observer.observe(node);
    return () => observer.disconnect();
  }, [enabled, visible]);

  useEffect(() => {
    if (!enabled || !visible) return;
    let cancelled = false;
    let created: string | null = null;
    api
      .getDocumentThumbnailBlob(documentId)
      .then((blob) => {
        if (cancelled) return;
        created = URL.createObjectURL(blob);
        setUrl(created);
      })
      .catch(() => {
        // Pas de vignette : la tuile typée reste affichée.
      });
    return () => {
      cancelled = true;
      if (created) URL.revokeObjectURL(created);
      setUrl(null);
    };
  }, [documentId, enabled, visible]);

  return { ref, url, clear: () => setUrl(null) };
}
