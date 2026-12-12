# Vidéo B2 « Admin Institution » — fiche, narration, plan des images

Date : 2026-11-24 — Série B, vague 1 (`series-videos.md`, section 5) — Statut : **texte à valider par le PO.** Aucune voix n'est générée et rien n'est écrit dans `voix/narration.json`.

Version décrite : `release/v1.0.0`, commit **46617e38**. Chaque libellé cité a été relu dans le code de ce commit (section 4).

## 1. Fiche de cadrage

| Rubrique | Contenu |
|---|---|
| Objectif | Montrer le rôle de l'administratrice d'une institution : ce qu'elle voit, ce qu'elle règle, ce qu'elle ne fait pas, puis sa journée type. |
| Public | Directions et secrétariats généraux qui désigneront l'administrateur de leur institution. |
| Compte montré | MINFI001 (Marie, Ministère des Finances). La voix ne dit jamais le mot de passe. |
| Structure | Les trois temps demandés par le PO : le profil, son institution et son périmètre, sa journée type. |
| Budget | 2 100 caractères au plus (`series-videos.md`). |
| Ton | Celui des vidéos 1 à 4 : première personne, étapes numérotées, mots de liaison, fin sur « Demandez une présentation. ». |

## 2. Narration

Caractères comptés par script (texte entre « », espaces compris, guillemets exclus), même convention que `narration.md`.

| Id | Réplique | Car. | Temps | Plan à l'écran (page, geste, compte) | Source |
|---|---|---|---|---|---|
| `sb2-admin-p01` | « Dans cette vidéo, je vous présente mon rôle. Je suis Marie, administratrice de l'institution. C'est moi qui organise l'application pour tout le ministère, et qui veille à ce qu'aucun document ne reste bloqué. » | 208 | T1 | Carton « Admin Institution », puis Tableau de bord de MINFI001 en fond | Carton ; Tableau de bord **à tourner** |
| `sb2-admin-p02` | « Concrètement, je vois les documents de tous les services. Je règle aussi l'organisation : les services, les comptes des agents, les types de documents, les circuits de validation et le plan de classement. » | 204 | T1 | Défilement lent du menu de gauche, section « Mon Organisation » puis « Configuration GED » | **À tourner** (MINFI001) |
| `sb2-admin-p03` | « Mon menu de gauche suit donc mon travail. D'abord, mon tableau de bord, ma bannette, mes validations, et les documents à distribuer. Ensuite, l'organisation et les réglages. Enfin, le journal des actions et les rapports. » | 220 | T2 | Survol des quatre sections du menu : « Mon Travail », « Mon Organisation », « Configuration GED », « Administration » | **À tourner** (MINFI001), même prise que p02 |
| `sb2-admin-p04` | « En revanche, certaines actions ne sont pas à moi. Par exemple, je ne supprime jamais un document pour de bon : je le mets à la corbeille, et seul le super administrateur peut le supprimer définitivement. » | 203 | T2 | Page « Corbeille » : bouton « Restaurer » visible, aucun bouton de suppression définitive | **À tourner** (MINFI001) |
| `sb2-admin-p05` | « Voici maintenant ma journée type. Premièrement, j'ouvre l'application, puis je me connecte avec mon compte d'administratrice. » | 125 | T3 | Écran de connexion, identifiant MINFI001 | **Réutilisable** : connexion de MINFI001, vidéo 4 (`s4-rapports-g02`) ou vidéo 3 (`s3-validation-g08`) |
| `sb2-admin-p06` | « Deuxièmement, je lis mon tableau de bord. Il me donne les chiffres clés du ministère : les documents enregistrés, ceux en attente de visa, et les doublons refusés. » | 163 | T3 | « Tableau de bord » : cartes « Total enregistrés », « En Attente de Visa », « Doublons refusés » ; tenir 2 s | **À tourner** (MINFI001) |
| `sb2-admin-p07` | « Troisièmement, j'ouvre Ma bannette. Elle contient les documents que l'application n'a pas su ranger seule. Pour l'un d'eux, je choisis le domaine, l'activité et l'année, puis je clique sur Classer et relancer. » | 209 | T3 | « Ma bannette » (page « Revue de classement ») : choisir une revue, remplir « Domaine », « Activité », « Année », cliquer « Classer et relancer » ; tenir le message de succès | **À tourner** (MINFI001, pile jetable, données modifiées) |
| `sb2-admin-p08` | « Quatrièmement, j'ouvre À distribuer. Une note de Célestin y est bloquée, car il ne peut pas viser son propre document. Je clique dessus, je me choisis comme valideuse, puis je clique sur Forcer l'Assignation. » | 208 | T3 | Carte « Bloqué » (note de service de MGR001) ; panneau « Débloquer l'Étape » ; liste « Acteur Manuel », choix de Marie Atangana ; « Forcer l'Assignation » | **À tourner** (MINFI001, pile jetable, données modifiées) |
| `sb2-admin-p09` | « Cinquièmement, j'ouvre Tâches & Validations. Les documents qui attendent ma signature y sont réunis. Je lis le document, puis je clique sur Signer. » | 147 | T3 | « Tâches & Validations » : aperçu, « Signer », confirmation « Signer » | **Réutilisable** : vidéo 3, `s3-validation-g08` et `g09` |
| `sb2-admin-p10` | « Ainsi, en quelques minutes, mon ministère reste en ordre, et chaque document avance. » | 84 | T3 | Retour au Tableau de bord | Plan de p06 |
| `sb2-admin-p11` | « Demandez une présentation. » | 26 | Fin | Carton de fin commun | Carton |

**Total : 1 797 caractères** (budget 2 100), soit ≈ 124 s de voix et ≈ 2 min 22 de vidéo (repère : 14,4 caractères par seconde, vidéo = voix × 1,15).

### Choix d'écriture

- **p03 :** la voix décrit les quatre sections du menu sans dire leurs titres (« Configuration GED » est un terme interne). Les titres restent lisibles à l'écran.
- **p04 :** une seule limite est dite, celle de la purge, parce qu'elle est décidée (DEC-2026-006). La création d'une institution, réservée au Super Admin, est laissée à la vidéo B1.
- **p08 :** cas réel obtenu par les données seules : une note de MGR001 dont le circuit n'a qu'une étape, son propre visa. Marie se choisit elle-même (« Acteur Manuel »). Remplace l'écran vide (réplique de 193 caractères, non voicée). Validée par le PO le 25/11, voix générée.

## 3. Plans à tourner

Compte MINFI001, sur la pile jetable, remise à zéro après la prise (p07 modifie les données) :

1. Tableau de bord, cartes de chiffres (p01, p06, p10).
2. Menu de gauche, les quatre sections (p02, p03).
3. Corbeille, sans bouton de suppression définitive (p04).
4. Ma bannette : une revue classée jusqu'au message de succès (p07). À vérifier avant la prise : le lot de démo laisse des revues ouvertes (`backend/scripts/seed_demo.py`, statut `needs_review`).
5. À distribuer : carte bloquée, « Débloquer l'Étape », choix de Marie, « Forcer l'Assignation » (p08). Pile jetable.

Réutilisés : connexion de MINFI001 et signature dans « Tâches & Validations » (vidéo 3).

## 4. Libellés relus dans `release/v1.0.0` (46617e38)

| Libellé | Fichier |
|---|---|
| « Mon Travail », « Tableau de bord », « Ma bannette », « Tâches & Validations », « À distribuer », « Mon Organisation », « Corbeille », « Configuration GED », « Administration » | `frontend/profiles/tenant-admin/menuConfig.ts` (l. 16 à 47) |
| « Total enregistrés », « En Attente de Visa », « Doublons refusés » | `frontend/profiles/tenant-admin/pages/OrgDashboard.tsx` |
| « Revue de classement », « Domaine », « Activité », « Année », « Classer et relancer » | `frontend/profiles/tenant-admin/pages/ClassificationReviewPage.tsx` (route `/classification-reviews`, `frontend/App.tsx` l. 271) |
| « Aucune étape orpheline. », « Forcer l'Assignation » | `frontend/profiles/tenant-admin/pages/PendingAssignmentsInbox.tsx` (l. 183) |
| « Signer » | `frontend/lib/workflowAction.ts` (l. 14) |
| « Restaurer », « Supprimer définitivement » réservé à `documents:purge` | `frontend/components/TrashPage.tsx` ; DEC-2026-006 |
| Lecture de toute l'institution | `backend/app/api/v1/endpoints/documents.py` (l. 107) |
