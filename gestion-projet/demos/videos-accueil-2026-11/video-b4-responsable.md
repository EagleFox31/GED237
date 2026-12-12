# Vidéo B4 « Responsable » — fiche, narration, plan des images

Date : 2026-11-24 — Série B, vague 1 (`series-videos.md`, section 5) — Statut : **texte validé par le PO le 24/11, voix générée (`sb4-resp-*`).** Toute modification d'une réplique passe par O, car la voix est déjà payée.

Version décrite : `release/v1.0.0`, commit **46617e38**. Chaque libellé cité a été relu dans le code de ce commit (section 4).

## 1. Fiche de cadrage

| Rubrique | Contenu |
|---|---|
| Objectif | Montrer le rôle du chef de service : il vise ou rejette les documents de son équipe, et suit l'activité de son service. |
| Public | Chefs de service et directeurs qui valident des documents chaque jour. |
| Compte montré | MGR001 (Célestin, Direction des Affaires Financières). La voix ne dit jamais le mot de passe. |
| Structure | Les trois temps demandés par le PO : le profil, son institution et son périmètre, sa journée type. |
| Budget | 1 600 caractères au plus (`series-videos.md`). |
| Ton | Celui des vidéos 1 à 4 : première personne, étapes numérotées, mots de liaison, fin sur « Demandez une présentation. ». |

Dans les vidéos 2 et 3, MGR001 se présente déjà comme « chef de service ». Le menu du produit l'appelle « Responsable ». La voix garde « chef de service », plus parlant.

## 2. Narration

Caractères comptés par script (texte entre « », espaces compris, guillemets exclus), même convention que `narration.md`.

| Id | Réplique | Car. | Temps | Plan à l'écran (page, geste, compte) | Source |
|---|---|---|---|---|---|
| `sb4-resp-p01` | « Dans cette vidéo, je vous présente mon rôle. Je suis Célestin, chef de service à la direction des affaires financières. C'est moi qui vise les documents de mon équipe, avant leur signature. » | 189 | T1 | Carton « Responsable », puis Espace Manager de MGR001 en fond | Carton ; Espace Manager **à tourner** |
| `sb4-resp-p02` | « Dans l'application, je vois les documents de mon service, et seulement ceux-là. Chaque jour, j'utilise surtout quatre pages : mon tableau de bord, Mes Documents, Tâches & Suivi et Rapports. » | 189 | T2 | Menu de gauche ; survol de « Tableau de Bord », « Mes Documents », « Tâches & Suivi », « Rapports » | **À tourner** (MGR001) |
| `sb4-resp-p03` | « Je peux aussi déposer un document moi-même. En revanche, je ne règle ni les comptes ni les circuits : c'est le rôle de l'administratrice. De même, les imports en masse passent par elle. » | 185 | T2 | « Mes Documents » de MGR001, liste des documents de la DAF | **Réutilisable** : vidéo 2, `s2-recherche-g04` |
| `sb4-resp-p04` | « Voici ma journée type. Premièrement, j'ouvre l'application, puis je me connecte avec mon compte de chef de service. » | 115 | T3 | Écran de connexion, identifiant MGR001 | **Réutilisable** : vidéo 2 (`s2-recherche-g02`) ou vidéo 3 (`s3-validation-g02`) |
| `sb4-resp-p05` | « Deuxièmement, mon tableau de bord, l'Espace Manager, m'affiche aussitôt les dossiers qui attendent ma décision. » | 111 | T3 | Page d'accueil « Espace Manager » : liste des dossiers en attente ; tenir 2 s | **À tourner** (MGR001) |
| `sb4-resp-p06` | « Troisièmement, dans Tâches & Suivi, je lis le premier document, puis je clique sur Viser. Il part alors tout seul à l'étape suivante. » | 133 | T3 | « Tâches & Suivi » : aperçu, puis « Viser » | **Réutilisable** : vidéo 3, `s3-validation-g04` à `g07` |
| `sb4-resp-p07` | « Quatrièmement, un autre document est incomplet. Je clique donc sur Rejeter, j'écris ce que le rédacteur doit corriger, puis je confirme le rejet. Mon motif lui parvient aussitôt. » | 178 | T3 | « Rejeter » ; fenêtre « Rejeter le document » ; saisie du motif ; « Confirmer le rejet » | **À tourner** (MGR001, pile jetable, données modifiées) |
| `sb4-resp-p08` | « Enfin, j'ouvre Rapports, pour voir ce que mon service a traité, et ce qui est en retard. » | 88 | T3 | « Rapports », onglet « Synthèse », chiffres de la DAF ; tenir 2 s | **À tourner** (MGR001) ; la vidéo 4 est tournée avec MINFI001 et ne convient pas |
| `sb4-resp-p09` | « Ainsi, rien ne dort sur mon bureau, et chacun sait où en est son document. » | 74 | T3 | Retour à l'Espace Manager, liste réduite | Plan de p05 |
| `sb4-resp-p10` | « Demandez une présentation. » | 26 | Fin | Carton de fin commun | Carton |

**Total : 1 288 caractères** (budget 1 600), soit ≈ 89 s de voix et ≈ 1 min 43 de vidéo (repère : 14,4 caractères par seconde, vidéo = voix × 1,15).

### Choix d'écriture

- **p02 :** le menu de MGR001 compte aussi « Ranger / Importer », « Bibliothèque locale », « Corbeille » et « Doublons ». La voix cite les quatre pages de son travail quotidien, sans dire que le menu n'a que celles-là.
- **p03 :** « Ranger / Importer » affiche, pour ce profil, que l'administrateur prend en charge les imports en masse. La voix le dit sans montrer l'écran verrouillé.
- **p07 :** le motif est visible par l'auteur dans son espace (« Motif : », `DraftWorkspace.tsx`). La vidéo B5 montre ce motif du côté de l'auteur.

## 3. Plans à tourner

Compte MGR001, sur la pile jetable, remise à zéro après la prise (p07 modifie les données). Le lot « vidéos » laisse 3 étapes ouvertes à MGR001 (`demo-videos-manifest.json`, `expected.openSteps`), assez pour viser un document et en rejeter un autre.

1. Espace Manager, liste des dossiers en attente (p01, p05, p09).
2. Menu de gauche, survol des quatre pages (p02).
3. Rejet avec motif, jusqu'à la confirmation (p07).
4. Rapports, onglet « Synthèse », limité à la DAF (p08).

Réutilisés : connexion de MGR001 et « Mes Documents » (vidéo 2), visa dans « Tâches & Suivi » (vidéo 3).

## 4. Libellés relus dans `release/v1.0.0` (46617e38)

| Libellé | Fichier |
|---|---|
| « Tableau de Bord », « Mes Documents », « Tâches & Suivi », « Rapports », « Ranger / Importer », « Corbeille », « Doublons » | `frontend/components/Sidebar.tsx` (l. 112 à 135) ; `frontend/lib/reportsAccess.ts` (Rapports ouverts au profil `manager`) |
| « Espace Manager », « Validez et signez les dossiers en attente de décision. » | `frontend/profiles/manager/pages/ValidationHub.tsx` (page d'accueil de MGR001, `frontend/App.tsx` l. 151) |
| « Viser », « Rejeter » | `frontend/lib/workflowAction.ts` (l. 12) ; `frontend/components/WorkflowTasks.tsx` (l. 134) |
| « Rejeter le document », « Ce que le rédacteur doit corriger », « Confirmer le rejet » | `frontend/components/workflow/RejectReasonDialog.tsx` |
| « Pour l'instant, votre administrateur prend en charge les imports en masse. » | `frontend/profiles/tenant-admin/pages/DirectoryIngestion.tsx` (l. 1058) |
| Lecture limitée à son unité | `backend/app/api/v1/endpoints/documents.py` (l. 109) |
| Droits : dépôt, visa, aucune gestion des comptes ni des circuits | `backend/app/core/authz/policy.csv` (lignes `p, manager, …`) |
