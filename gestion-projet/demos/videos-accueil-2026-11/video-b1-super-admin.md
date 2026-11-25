# Vidéo B1 « Super Admin » — fiche, narration, plan des images

Date : 2026-11-25 — Série B, vague 2 (`series-videos.md`) — Statut : **texte proposé, en attente de validation du PO.** Voix non générée.

Version décrite : `release/v1.0.0`, commit **46617e38**.

## 1. Fiche de cadrage

| Rubrique | Contenu |
|---|---|
| Compte montré | SUPER001 (Jean-Pierre, Super Admin de la plateforme). La voix ne dit jamais le mot de passe. |
| Budget | 1 700 caractères au plus. |
| Ton | Celui des vidéos 1 à 4 : première personne, étapes numérotées, mots de liaison, fin sur « Demandez une présentation. ». |

## 2. Narration

Caractères comptés par script (texte entre « », espaces compris, guillemets exclus).

| Id | Réplique | Car. | Temps | Plan à l'écran | Source |
|---|---|---|---|---|---|
| `sb1-super-p01` | « Dans cette vidéo, je vous présente mon rôle. Je suis Jean-Pierre, Super Admin de la plateforme. Je crée les institutions, et je garde la main sur la sécurité de l'ensemble. » | 172 | T1 | Carton « Super Admin », puis « Dashboard Global » | Carton ; à tourner |
| `sb1-super-p02` | « Dans l'application, je vois toutes les institutions hébergées, et la plateforme entière. Mon menu comprend le tableau de bord, les institutions, les utilisateurs, la gestion des droits, l'audit et les paramètres. » | 212 | T2 | Menu de gauche de SUPER001 | À tourner (SUPER001) |
| `sb1-super-p03` | « Voici ma journée type. Premièrement, j'ouvre l'application, puis je me connecte avec mon compte de Super Admin. » | 111 | T3 | Écran de connexion, identifiant SUPER001 | À tourner |
| `sb1-super-p04` | « Deuxièmement, mon tableau de bord affiche l'état des institutions : combien sont actives, et quels modules elles utilisent. » | 123 | T3 | « Dashboard Global » : « Institutions Actives », « État des Institutions » | À tourner |
| `sb1-super-p05` | « Troisièmement, j'ouvre Institutions, et je clique sur Nouvelle institution. J'indique son nom complet, son sigle et son domaine. » | 128 | T3 | « Institutions » ; « Nouvelle institution » ; « Nom complet », « Sigle », « Domaine » | À tourner (pile jetable) |
| `sb1-super-p06` | « Quatrièmement, j'ouvre la nouvelle institution. Une liste d'étapes m'indique ce qui reste à faire pour qu'elle soit opérationnelle. » | 131 | T3 | « Configuration de l'institution » : liste d'étapes | À tourner (pile jetable) |
| `sb1-super-p07` | « Cinquièmement, je crée son premier administrateur, avec son matricule et son rôle. Un accès sécurisé lui est envoyé. » | 116 | T3 | « Créer un utilisateur » ; « Matricule », « Rôle » | À tourner (pile jetable) |
| `sb1-super-p08` | « Enfin, je suis l'audit de la plateforme. La purge définitive de la corbeille m'est aussi réservée. » | 98 | T3 | « Audit » ; corbeille ouverte par son adresse (aucune entrée de menu) | À tourner |
| `sb1-super-p09` | « Ainsi, chaque institution démarre proprement, et je garde une vue d'ensemble. » | 77 | T3 | Retour au tableau de bord | Plan de p04 |
| `sb1-super-p10` | « Demandez une présentation. » | 26 | Fin | Carton de fin commun | Carton |

**Total : 1194 caractères** (budget 1700), soit ≈ 83 s de voix et ≈ 95 s de vidéo (repère : 14,4 caractères par seconde, vidéo = voix × 1,15).

### Choix d'écriture

- Le mot de passe temporaire n'est pas dit : « un accès sécurisé lui est envoyé ».
- La purge de la corbeille réservée au Super Admin suit DEC-2026-006.

## 3. Plans à tourner

- Tournage sur pile jetable (création d'institution et d'administrateur), remise à zéro après la prise.

## 4. Libellés relus dans `release/v1.0.0` (46617e38)

- « Dashboard Global », « Institutions », « Utilisateurs », « Gestion AuthZ », « Audit » : `frontend/profiles/super-admin/menuConfig.ts`
- « Institutions Actives », « État des Institutions » : `PlatformDashboard.tsx`
- « Nouvelle institution », « Nom complet », « Sigle », « Domaine » : `TenantsAdmin.tsx`
- « Configuration de l'institution », « Créer un utilisateur », « Matricule », « Rôle » : `TenantDetail.tsx`, `tenant-detail/CreateAdminModal.tsx`
