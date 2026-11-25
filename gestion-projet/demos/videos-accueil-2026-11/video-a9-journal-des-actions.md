# Vidéo A9 « Journal des actions » — fiche, narration, plan des images

Date : 2026-11-25 — Série A, vague 3 (`series-videos.md`) — Statut : **texte proposé, en attente de validation du PO.** Voix non générée.

Version décrite : `release/v1.0.0`, commit **46617e38**.

## 1. Fiche de cadrage

| Rubrique | Contenu |
|---|---|
| Compte montré | MINFI001 (Marie) puis AUDIT001. La voix ne dit jamais le mot de passe. |
| Budget | 1 100 caractères au plus. |
| Ton | Celui des vidéos 1 à 4 : première personne, étapes numérotées, mots de liaison, fin sur « Demandez une présentation. ». |

## 2. Narration

Caractères comptés par script (texte entre « », espaces compris, guillemets exclus).

| Id | Réplique | Car. | Temps | Plan à l'écran | Source |
|---|---|---|---|---|---|
| `sa9-journal-p01` | « Dans cette vidéo, je vous montre comment je retrouve qui a fait quoi. Je suis Marie, administratrice. Le journal des actions garde la trace de chaque geste. » | 156 | T1 | Carton « Journal des actions », puis menu « Administration » | Carton ; à tourner |
| `sa9-journal-p02` | « Premièrement, j'ouvre l'application, puis je me connecte avec mon compte d'administratrice. » | 91 | T3 | Écran de connexion, identifiant MINFI001 | Réutilisable : vidéo 4 |
| `sa9-journal-p03` | « Deuxièmement, dans Administration, j'ouvre Audit et Traçabilité. Chaque ligne indique la date, l'heure, l'action et la personne. » | 128 | T3 | « Audit & Traçabilité » ; colonnes « Date et heure », « Action » | Plan partagé A9/B7 |
| `sa9-journal-p04` | « Troisièmement, je regarde le détail d'une action sur un document, par exemple un visa ou un rejet. » | 98 | T3 | Ligne détaillée d'une action | Plan partagé A9/B7 |
| `sa9-journal-p05` | « Ainsi, en cas de doute, je peux expliquer ce qui s'est passé, et le prouver. » | 76 | T3 | Retour au registre | Plan de p03 |
| `sa9-journal-p06` | « Demandez une présentation. » | 26 | Fin | Carton de fin commun | Carton |

**Total : 575 caractères** (budget 1100), soit ≈ 40 s de voix et ≈ 46 s de vidéo (repère : 14,4 caractères par seconde, vidéo = voix × 1,15).

### Choix d'écriture

- Cette vidéo cite les plans de B7 (registre) sans les refaire. Vague 3 : voix après le 6/12.

## 3. Plans à tourner

- Plans de B7 : aucun plan nouveau.

## 4. Libellés relus dans `release/v1.0.0` (46617e38)

- « Audit & Traçabilité » : `frontend/profiles/tenant-admin/menuConfig.ts` ; registre : `frontend/profiles/auditor/pages/AuditLogs.tsx`
