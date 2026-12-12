# Vidéo B3 « Admin Service » — fiche, narration, plan des images

Date : 2026-11-25 — Série B, vague 2 (`series-videos.md`) — Statut : **texte proposé, en attente de validation du PO.** Voix non générée.

Version décrite : `release/v1.0.0`, commit **46617e38**.

## 1. Fiche de cadrage

| Rubrique | Contenu |
|---|---|
| Compte montré | UNIT001 (Paul, administrateur d'unité, DRH). La voix ne dit jamais le mot de passe. |
| Budget | 1 300 caractères au plus. |
| Ton | Celui des vidéos 1 à 4 : première personne, étapes numérotées, mots de liaison, fin sur « Demandez une présentation. ». |

## 2. Narration

Caractères comptés par script (texte entre « », espaces compris, guillemets exclus).

| Id | Réplique | Car. | Temps | Plan à l'écran | Source |
|---|---|---|---|---|---|
| `sb3-service-p01` | « Dans cette vidéo, je vous présente mon rôle. Je suis Paul, administrateur de service à la direction des ressources humaines. Je supervise les dossiers et l'équipe de mon service. » | 178 | T1 | Carton « Admin Service », puis tableau de bord de UNIT001 | Carton ; à tourner |
| `sb3-service-p02` | « Dans l'application, je vois les documents de mon service, et ceux des services qui en dépendent. Je ne vois pas le reste de l'institution. » | 138 | T2 | Menu de gauche de UNIT001 | À tourner (UNIT001) |
| `sb3-service-p03` | « Voici ma journée type. Premièrement, j'ouvre l'application, puis je me connecte avec mon compte. » | 96 | T3 | Écran de connexion, identifiant UNIT001 | À tourner |
| `sb3-service-p04` | « Deuxièmement, j'arrive sur les Indicateurs du Service. J'y supervise les dossiers et la productivité de mon équipe. » | 115 | T3 | « Indicateurs du Service » | À tourner |
| `sb3-service-p05` | « Troisièmement, j'ouvre la liste de mes documents, puis Tâches & Suivi pour voir ce qui est en attente. » | 102 | T3 | « Mes Documents », puis « Tâches & Suivi » | À tourner |
| `sb3-service-p06` | « Quatrièmement, je m'appuie sur les trois chiffres du haut : les documents, les dossiers en attente et les dossiers terminés. » | 124 | T3 | Trois compteurs du tableau de bord ; tenir 2 s | À tourner |
| `sb3-service-p07` | « Ainsi, mon service garde le rythme, et personne n'attend sans le savoir. » | 72 | T3 | Retour aux indicateurs | Plan de p04 |
| `sb3-service-p08` | « Demandez une présentation. » | 26 | Fin | Carton de fin commun | Carton |

**Total : 851 caractères** (budget 1300), soit ≈ 59 s de voix et ≈ 68 s de vidéo (repère : 14,4 caractères par seconde, vidéo = voix × 1,15).

### Choix d'écriture

- La portée suit la règle de `documents.py` (l. 107 à 109) : son unité et celles qui en dépendent.
- Le tableau de bord n'a que trois compteurs (relu par B) : p05 et p06 n'inventent aucun geste. Le mot « Workflows » n'est jamais dit.

## 3. Plans à tourner

- UNIT001 : tableau de bord, liste des dossiers du service. Aucune donnée modifiée.

## 4. Libellés relus dans `release/v1.0.0` (46617e38)

- « Indicateurs du Service », « Supervisez les dossiers et la productivité de votre équipe. » : `frontend/profiles/unit-admin/pages/ServiceDashboard.tsx`
- Portée de lecture : `backend/app/api/v1/endpoints/documents.py` (l. 107 à 109)
