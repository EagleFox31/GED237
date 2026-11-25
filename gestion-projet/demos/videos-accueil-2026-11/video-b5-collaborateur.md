# Vidéo B5 « Collaborateur » — fiche, narration, plan des images

Date : 2026-11-24 (p07 rouverte et validée le 25/11 sans le mot « signé ») — Série B, vague 1 (`series-videos.md`, section 5) — Statut : **texte validé par le PO le 24/11, voix générée (`sb5-collab-*`).** Toute modification d'une réplique passe par O, car la voix est déjà payée.

Version décrite : `release/v1.0.0`, commit **46617e38**. Chaque libellé cité a été relu dans le code de ce commit (section 4).

## 1. Fiche de cadrage

| Rubrique | Contenu |
|---|---|
| Objectif | Montrer le rôle de l'agent qui prépare les documents : déposer, envoyer en validation, suivre, corriger. |
| Public | Agents des services, qui seront les utilisateurs les plus nombreux. |
| Compte montré | MINFI002 (Rosine, Direction des Affaires Financières). La voix ne dit jamais le mot de passe. |
| Structure | Les trois temps demandés par le PO : le profil, son institution et son périmètre, sa journée type. |
| Budget | 1 500 caractères au plus (`series-videos.md`). |
| Ton | Celui des vidéos 1 à 4 : première personne, étapes numérotées, mots de liaison, fin sur « Demandez une présentation. ». |

## 2. Narration

Caractères comptés par script (texte entre « », espaces compris, guillemets exclus), même convention que `narration.md`.

| Id | Réplique | Car. | Temps | Plan à l'écran (page, geste, compte) | Source |
|---|---|---|---|---|---|
| `sb5-collab-p01` | « Dans cette vidéo, je vous présente mon rôle. Je suis Rosine, agente à la direction des affaires financières. Je prépare les documents de mon service, puis je les envoie en validation. » | 183 | T1 | Carton « Collaborateur », puis « Mon Atelier » de MINFI002 en fond | Carton ; Mon Atelier **à tourner** |
| `sb5-collab-p02` | « Dans l'application, je vois mes propres documents, et seulement les miens. Mon menu tient en quelques pages : mon atelier, Mes Documents, Tâches & Suivi, et la corbeille. » | 170 | T2 | Menu de gauche de MINFI002 | **À tourner** (MINFI002) |
| `sb5-collab-p03` | « Je peux déposer, corriger et suivre mes documents. En revanche, déposer ne veut pas dire valider : mon chef de service vise, puis la responsable signe. Je n'ai pas non plus accès aux rapports. » | 192 | T2 | « Mes Documents » de MINFI002 : ses seuls documents, avec leurs statuts | **À tourner** (MINFI002) |
| `sb5-collab-p04` | « Voici ma journée type. Premièrement, j'ouvre l'application, puis je me connecte avec mon compte. » | 96 | T3 | Écran de connexion, identifiant MINFI002 | **Réutilisable** : vidéo 3, `s3-validation-g10` |
| `sb5-collab-p05` | « Deuxièmement, dans mon atelier, je clique sur Nouveau Document. Je glisse mon fichier, je lui donne un titre et une catégorie, puis je choisis Juste le ranger, et je clique sur Envoyer. » | 185 | T3 | « Mon Atelier » ; « Nouveau Document » ; dépôt du fichier ; « Titre », « Catégorie » ; « Juste le ranger » ; « Envoyer » | **À tourner** (MINFI002, pile jetable, données modifiées) |
| `sb5-collab-p06` | « Troisièmement, mon document apparaît dans mon atelier. Je clique sur Soumettre, je choisis mon valideur, puis je clique sur Soumettre au visa. » | 142 | T3 | Carte du document ; « Soumettre » ; fenêtre « Circuit de Validation » ; « Valideur » ; « Soumettre au visa » | **À tourner** (MINFI002), même prise que p05 |
| `sb5-collab-p07` | « Quatrièmement, je suis l'état de chaque document : en validation, validé, ou à corriger. Si l'un d'eux revient, je lis le motif, puis je clique sur Corriger et resoumettre. » | 172 | T3 | « Mon Atelier » : étiquettes de statut ; un document rejeté, « Motif : », « Lire tout », « Corriger et resoumettre » | **À tourner** (MINFI002) ; le rejet vient de la prise B4 p07 |
| `sb5-collab-p08` | « Et quand mon document est approuvé, une notification me prévient. » | 65 | T3 | Clic sur la cloche, notification « approuvé » | **Réutilisable** : vidéo 3, `s3-validation-g10` |
| `sb5-collab-p09` | « Ainsi, je n'ai plus à porter mes dossiers de bureau en bureau. » | 62 | T3 | Retour à « Mon Atelier » | Plan de p06 |
| `sb5-collab-p10` | « Demandez une présentation. » | 26 | Fin | Carton de fin commun | Carton |

**Total : 1 293 caractères** (budget 1 500), soit ≈ 90 s de voix et ≈ 1 min 44 de vidéo (repère : 14,4 caractères par seconde, vidéo = voix × 1,15).

### Choix d'écriture

- **p05, « Juste le ranger » :** le formulaire propose aussi « Le ranger et lancer le traitement », qui démarre le circuit tout seul. Le texte suit le chemin du guide par profil : le document reste dans l'atelier, puis l'agent choisit lui-même son valideur. Le PO a retenu ce chemin en deux gestes le 24/11 (section 3).
- **p02 :** le menu de MINFI002 contient aussi « Doublons ». La voix cite les pages utiles au quotidien.
- **p03 :** « la responsable » reprend le mot de la vidéo 3 (g07), pour MINFI001 qui signe.

## 3. Plans à tourner et décision du PO

Compte MINFI002, sur la pile jetable, remise à zéro après la prise (p05 et p06 créent un document) :

1. Mon Atelier, puis menu de gauche (p01, p02).
2. Mes Documents, ses seuls documents (p03).
3. Dépôt d'un nouveau document jusqu'à « Soumettre au visa » (p05, p06). Le fichier : un PDF du lot de démo, déjà neutre.
4. Un document rejeté avec son motif (p07). On l'obtient en tournant B4 p07 juste avant, sur la même pile.

Réutilisés : connexion de MINFI002 et notification (vidéo 3, `s3-validation-g10`).

**Décision du PO (24/11) :** le dépôt se fait en deux gestes : « Juste le ranger », puis « Soumettre » et choix du valideur. Le chemin direct (« Le ranger et lancer le traitement ») n'est pas montré. Le texte de p05 et p06 est inchangé.

## 4. Libellés relus dans `release/v1.0.0` (46617e38)

| Libellé | Fichier |
|---|---|
| Menu sans « Ranger / Importer » ni « Rapports » pour ce profil ; « Mes Documents », « Tâches & Suivi », « Corbeille », « Doublons » | `frontend/components/Sidebar.tsx` (l. 113 à 135) ; `frontend/lib/reportsAccess.ts` |
| « Mon Atelier », « Nouveau Document », « Soumettre », « Circuit de Validation », « Valideur », « Soumettre au visa », « Motif : », « Lire tout », « Corriger et resoumettre » | `frontend/profiles/collaborator/pages/DraftWorkspace.tsx` (page d'accueil de MINFI002, `frontend/App.tsx` l. 152) |
| Statuts « En Validation », « Rejeté », « À corriger », « Validé », « Signé » (la voix de p07 ne cite plus « Signé ») | `frontend/profiles/collaborator/pages/DraftWorkspace.tsx` (l. 17 à 23) |
| « Titre », « Catégorie », « Juste le ranger », « Le ranger et lancer le traitement », « Envoyer » | `frontend/components/UploadDocumentModal.tsx` (l. 224 à 317) |
| Lecture limitée à ses propres documents | `backend/app/api/v1/endpoints/documents.py` (l. 239) ; `backend/app/core/authz/policy.csv` (`documents, read_own`) |
