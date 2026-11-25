# Vidéo A8 « Mise en service de l'institution » — fiche, narration, plan des images

Date : 2026-11-25 — Série A, vague 2 (`series-videos.md`) — Statut : **texte proposé, en attente de validation du PO.** Voix non générée.

Version décrite : `release/v1.0.0`, commit **46617e38**.

## 1. Fiche de cadrage

| Rubrique | Contenu |
|---|---|
| Compte montré | MINFI001 (Marie, administratrice de l'institution). La voix ne dit jamais le mot de passe. |
| Budget | 1 700 caractères au plus. |
| Ton | Celui des vidéos 1 à 4 : première personne, étapes numérotées, mots de liaison, fin sur « Demandez une présentation. ». |

## 2. Narration

Caractères comptés par script (texte entre « », espaces compris, guillemets exclus).

| Id | Réplique | Car. | Temps | Plan à l'écran | Source |
|---|---|---|---|---|---|
| `sa8-service-p01` | « Dans cette vidéo, je vous montre comment je prépare l'application pour mon institution. Je suis Marie, administratrice. Je décris mon organisation, j'ajoute mes agents, puis je règle le classement. » | 197 | T1 | Carton « Mise en service », puis « Mon Organisation » en fond | Carton ; à tourner |
| `sa8-service-p02` | « Premièrement, j'ouvre l'application, puis je me connecte avec mon compte d'administratrice. » | 91 | T3 | Écran de connexion, identifiant MINFI001 | Réutilisable : vidéo 4 |
| `sa8-service-p03` | « Deuxièmement, dans Mon Organisation, j'ouvre la Structure hiérarchique. Je clique sur Nouveau service racine, puis sur Ajouter sous-service, avec un code unique pour chacun. » | 173 | T3 | « Structure hiérarchique » ; fenêtre « Nouveau service racine » (champs « Nom du service », « Code », bouton « Créer ») ; « Ajouter sous-service » | À tourner (pile jetable) |
| `sa8-service-p04` | « Troisièmement, j'ouvre Agents et Rôles. Je clique sur Nouvel agent, je le place dans son service, je lui donne un rôle, puis je clique sur Créer l'agent. » | 153 | T3 | « Agents & Rôles » ; « Nouvel agent » ; unité et rôle ; « Créer l'agent » | À tourner (pile jetable) |
| `sa8-service-p05` | « Quatrièmement, dans Configuration GED, j'ouvre le Plan de classement. J'y retrouve les catégories de documents de mon institution, et je les adapte. » | 148 | T3 | « Plan de classement » : catégories | À tourner |
| `sa8-service-p06` | « Cinquièmement, j'ouvre Traitement des documents. J'y règle la lecture automatique, et les règles qui classent ou orientent les documents. » | 137 | T3 | « Traitement des documents » : onglets des règles | À tourner |
| `sa8-service-p07` | « Pour finir, je dépose un document de test avec un compte d'agent, et je vérifie qu'il est bien rangé, puis retrouvé par la recherche. » | 133 | T3 | Dépôt d'un document de test ; recherche | Plan partagé A8/B2 et vidéo 2 |
| `sa8-service-p08` | « Ainsi, mon institution est prête, et mes agents peuvent travailler dès demain. » | 78 | T3 | Retour au tableau de bord | Plan de p03 |
| `sa8-service-p09` | « Demandez une présentation. » | 26 | Fin | Carton de fin commun | Carton |

**Total : 1136 caractères** (budget 1700), soit ≈ 79 s de voix et ≈ 91 s de vidéo (repère : 14,4 caractères par seconde, vidéo = voix × 1,15).

### Choix d'écriture

- Aucun mot de passe n'est dit : l'accès des agents n'est pas détaillé.
- Les noms de menus suivent le menu de l'administratrice : « Mon Organisation » et « Configuration GED ».

## 3. Plans à tourner

- Tournage sur pile jetable, remise à zéro après la prise (création d'unité et d'agent). Libellés d'ajout relus par B ; ne pas passer par « Créer un agent » de la structure.

## 4. Libellés relus dans `release/v1.0.0` (46617e38)

- « Structure hiérarchique », « Agents & Rôles », fenêtre « Nouveau service racine » (« Nom du service », « Code », « Créer ») : `frontend/profiles/tenant-admin/pages/OrganizationPage.tsx`
- « Plan de classement », « Traitement des documents » : `frontend/profiles/tenant-admin/menuConfig.ts`, `GEDRulesPage.tsx`
