# Vidéo A6 « Import en masse et bannette » — fiche, narration, plan des images

Date : 2026-11-25 — Série A, vague 2 (`series-videos.md`) — Statut : **texte proposé, en attente de validation du PO.** Voix non générée.

Version décrite : `release/v1.0.0`, commit **46617e38**.

## 1. Fiche de cadrage

| Rubrique | Contenu |
|---|---|
| Compte montré | MINFI001 (Marie, administratrice de l'institution). La voix ne dit jamais le mot de passe. |
| Budget | 1 500 caractères au plus. |
| Ton | Celui des vidéos 1 à 4 : première personne, étapes numérotées, mots de liaison, fin sur « Demandez une présentation. ». |

## 2. Narration

Caractères comptés par script (texte entre « », espaces compris, guillemets exclus).

| Id | Réplique | Car. | Temps | Plan à l'écran | Source |
|---|---|---|---|---|---|
| `sa6-import-p01` | « Dans cette vidéo, je vous montre comment j'importe des dizaines de documents d'un coup. Je suis Marie, administratrice de l'institution. Je range d'abord, puis je vérifie ce qui reste à classer. » | 194 | T1 | Carton « Import en masse », puis « Mon Travail » de MINFI001 | Carton ; à tourner |
| `sa6-import-p02` | « Premièrement, j'ouvre l'application, puis je me connecte avec mon compte d'administratrice. » | 91 | T3 | Écran de connexion, identifiant MINFI001 | Réutilisable : vidéo 4 |
| `sa6-import-p03` | « Deuxièmement, dans Configuration GED, je clique sur Import en masse. Je choisis sur mon ordinateur le dossier qui contient mes fichiers. » | 136 | T3 | Menu « Configuration GED », « Import en masse », choix du dossier | À tourner (pile jetable) |
| `sa6-import-p04` | « Troisièmement, l'application vérifie tout, sans rien créer. Je lis le résumé : les fichiers prêts, ceux à vérifier, les copies probables et ceux qu'elle ignore. » | 160 | T3 | Aperçu : « Prêts à importer », « Copies probables », « Ignorés / doublons » | À tourner (pile jetable) |
| `sa6-import-p05` | « Quatrièmement, je confirme la destination, puis je lance l'import. Les fichiers sont rangés, et les sous-dossiers sont créés tout seuls. » | 136 | T3 | « Destination finale », lancement, « Fichiers rangés » | À tourner (pile jetable) |
| `sa6-import-p06` | « Cinquièmement, j'ouvre Ma bannette. Les documents que l'application n'a pas su classer m'y attendent, dans la Revue de classement. » | 130 | T3 | Menu « Mon Travail », « Ma bannette », « Revue de classement » | À tourner (pile jetable) |
| `sa6-import-p07` | « Pour chacun, je choisis le domaine, l'activité et l'année, puis je clique sur Classer et relancer. » | 98 | T3 | Champs « Domaine », « Activité », « Année » ; « Classer et relancer » | À tourner (pile jetable) |
| `sa6-import-p08` | « Ainsi, un gros lot est rangé en quelques minutes, et rien ne se perd en route. » | 78 | T3 | Retour à « Mon Travail » | Plan de p03 |
| `sa6-import-p09` | « Demandez une présentation. » | 26 | Fin | Carton de fin commun | Carton |

**Total : 1049 caractères** (budget 1500), soit ≈ 73 s de voix et ≈ 84 s de vidéo (repère : 14,4 caractères par seconde, vidéo = voix × 1,15).

### Choix d'écriture

- Les mots de la vérification suivent l'écran : « Prêts à importer », « Copies probables », « Ignorés / doublons ».
- Le geste « À distribuer » n'est pas refait ici : il est montré dans B2 p08 (plan partagé A6/B2).

## 3. Plans à tourner

- Menu de Marie, import d'un petit lot de démo (une dizaine de PDF neutres), retour à la bannette. Pile jetable, remise à zéro après la prise.

## 4. Libellés relus dans `release/v1.0.0` (46617e38)

- « Import en masse », « Prêts à importer », « Copies probables », « Ignorés / doublons », « Destination finale », « Fichiers rangés » : `frontend/profiles/tenant-admin/pages/DirectoryIngestion.tsx`
- « Ma bannette », « Revue de classement », « Classer et relancer » : `ClassificationReviewPage.tsx`, `frontend/components/Sidebar.tsx`
