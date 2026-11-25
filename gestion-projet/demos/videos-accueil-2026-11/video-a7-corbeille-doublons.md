# Vidéo A7 « Corbeille et doublons » — fiche, narration, plan des images

Date : 2026-11-25 — Série A, vague 2 (`series-videos.md`) — Statut : **texte proposé, en attente de validation du PO.** Voix non générée.

Version décrite : `release/v1.0.0`, commit **46617e38**.

## 1. Fiche de cadrage

| Rubrique | Contenu |
|---|---|
| Compte montré | MINFI001 (Marie, administratrice de l'institution). La voix ne dit jamais le mot de passe. |
| Budget | 1 100 caractères au plus. |
| Ton | Celui des vidéos 1 à 4 : première personne, étapes numérotées, mots de liaison, fin sur « Demandez une présentation. ». |

## 2. Narration

Caractères comptés par script (texte entre « », espaces compris, guillemets exclus).

| Id | Réplique | Car. | Temps | Plan à l'écran | Source |
|---|---|---|---|---|---|
| `sa7-corbeille-p01` | « Dans cette vidéo, je vous montre comment je garde mes documents propres. Je suis Marie, administratrice. J'utilise deux pages : la corbeille, et les doublons. » | 158 | T1 | Carton « Corbeille et doublons », puis « Mon Organisation » | Carton ; à tourner |
| `sa7-corbeille-p02` | « Premièrement, j'ouvre l'application, puis je me connecte avec mon compte d'administratrice. » | 91 | T3 | Écran de connexion, identifiant MINFI001 | Réutilisable : vidéo 4 |
| `sa7-corbeille-p03` | « Deuxièmement, j'ouvre la Corbeille. Un document supprimé n'est pas perdu : il y reste, et je peux le restaurer si c'était une erreur. » | 133 | T3 | « Corbeille » : documents supprimés ; restauration | À tourner (pile jetable) |
| `sa7-corbeille-p04` | « Troisièmement, j'ouvre Doublons. L'application me montre les copies probables, côte à côte. » | 91 | T3 | « Doublons » : « Copies probables » | À tourner |
| `sa7-corbeille-p05` | « Quatrièmement, je garde la bonne version, et je mets l'autre de côté. Seul le Super Admin peut effacer définitivement un document. » | 130 | T3 | Choix de la version à garder ; mention de la purge | À tourner |
| `sa7-corbeille-p06` | « Ainsi, mes dossiers restent propres, et rien ne disparaît par accident. » | 71 | T3 | Retour à la corbeille | Plan de p03 |
| `sa7-corbeille-p07` | « Demandez une présentation. » | 26 | Fin | Carton de fin commun | Carton |

**Total : 700 caractères** (budget 1100), soit ≈ 49 s de voix et ≈ 56 s de vidéo (repère : 14,4 caractères par seconde, vidéo = voix × 1,15).

### Choix d'écriture

- La purge est réservée au Super Admin (DEC-2026-006). Les libellés exacts des boutons de restauration et de tri des doublons sont à relever au tournage.

## 3. Plans à tourner

- Marie : suppression d'un document, restauration, page des doublons. Pile jetable.

## 4. Libellés relus dans `release/v1.0.0` (46617e38)

- « Corbeille », « Doublons », « Copies probables » : `frontend/components/Sidebar.tsx`, `TrashPage.tsx`, `DuplicatesPage.tsx`
