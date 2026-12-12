# Vidéo B6 « Lecteur » — fiche, narration, plan des images

Date : 2026-11-25 — Série B, vague 2 (`series-videos.md`) — Statut : **texte proposé, en attente de validation du PO.** Voix non générée.

Version décrite : `release/v1.0.0`, commit **46617e38**.

## 1. Fiche de cadrage

| Rubrique | Contenu |
|---|---|
| Compte montré | READ001 (Emmanuel, lecteur, DSI). La voix ne dit jamais le mot de passe. |
| Budget | 1 100 caractères au plus. |
| Ton | Celui des vidéos 1 à 4 : première personne, étapes numérotées, mots de liaison, fin sur « Demandez une présentation. ». |

## 2. Narration

Caractères comptés par script (texte entre « », espaces compris, guillemets exclus).

| Id | Réplique | Car. | Temps | Plan à l'écran | Source |
|---|---|---|---|---|---|
| `sb6-lecteur-p01` | « Dans cette vidéo, je vous présente mon rôle. Je suis Emmanuel, lecteur à la direction des systèmes d'information. Je consulte les documents de mon service, sans les modifier. » | 174 | T1 | Carton « Lecteur », puis « Explorateur GED » | Carton ; à tourner |
| `sb6-lecteur-p02` | « Dans l'application, je vois les documents de mon service, et seulement ceux-là. Je ne peux ni déposer, ni valider. » | 114 | T2 | Menu de gauche de READ001 | À tourner (READ001) |
| `sb6-lecteur-p03` | « Voici ma journée type. Premièrement, j'ouvre l'application, puis je me connecte avec mon compte. » | 96 | T3 | Écran de connexion, identifiant READ001 | À tourner |
| `sb6-lecteur-p04` | « Deuxièmement, j'ouvre l'Explorateur GED. Dans la barre de recherche du haut, je tape un mot, par exemple courrier, et les documents correspondants apparaissent. » | 160 | T3 | « Explorateur GED » ; barre de recherche du haut ; « courrier » | À tourner |
| `sb6-lecteur-p05` | « Troisièmement, j'ouvre un document pour le lire. Je peux le consulter à tout moment, sans rien demander à personne. » | 115 | T3 | Aperçu d'un document | À tourner |
| `sb6-lecteur-p06` | « Ainsi, l'information est à portée de main, et personne ne peut l'abîmer. » | 72 | T3 | Retour à l'explorateur | Plan de p04 |
| `sb6-lecteur-p07` | « Demandez une présentation. » | 26 | Fin | Carton de fin commun | Carton |

**Total : 757 caractères** (budget 1100), soit ≈ 53 s de voix et ≈ 60 s de vidéo (repère : 14,4 caractères par seconde, vidéo = voix × 1,15).

### Choix d'écriture

- Le mot « courrier » donne des résultats dans le lot de démo ; « transmission » n'en donne pas.
- La lecture est limitée à l'unité du lecteur (`documents.py` l. 109).

## 3. Plans à tourner

- READ001 : Explorateur GED, recherche « courrier », ouverture d'un document. Aucune donnée modifiée.

## 4. Libellés relus dans `release/v1.0.0` (46617e38)

- « Explorateur GED » : page d'accueil de READ001 (relevé de la répétition de F, 25/11) ; le profil lecteur n'a pas « Ma Bibliothèque »
- Lecture limitée à son unité : `backend/app/api/v1/endpoints/documents.py` (l. 109)
