# Vidéo A10 « Bibliothèque locale » — fiche, narration, plan des images

Date : 2026-11-25 — Série A, vague 3 (`series-videos.md`) — Statut : **texte proposé, en attente de validation du PO.** Voix non générée.

Version décrite : `release/v1.0.0`, commit **46617e38**.

## 1. Fiche de cadrage

| Rubrique | Contenu |
|---|---|
| Compte montré | MINFI001 (Marie, administratrice de l'institution). La voix ne dit jamais le mot de passe. |
| Budget | 1 000 caractères au plus. |
| Ton | Celui des vidéos 1 à 4 : première personne, étapes numérotées, mots de liaison, fin sur « Demandez une présentation. ». |

## 2. Narration

Caractères comptés par script (texte entre « », espaces compris, guillemets exclus).

| Id | Réplique | Car. | Temps | Plan à l'écran | Source |
|---|---|---|---|---|---|
| `sa10-biblio-p01` | « Dans cette vidéo, je vous montre comment je range un dossier de mon ordinateur. Je suis Marie, administratrice. Rien n'est envoyé : les fichiers restent chez moi. » | 162 | T1 | Carton « Bibliothèque locale », puis menu « Configuration GED » | Carton ; à tourner |
| `sa10-biblio-p02` | « Premièrement, j'ouvre l'application, puis je me connecte avec mon compte d'administratrice. » | 91 | T3 | Écran de connexion, identifiant MINFI001 | Réutilisable : vidéo 4 |
| `sa10-biblio-p03` | « Deuxièmement, dans Configuration GED, j'ouvre la Bibliothèque locale. Je choisis le dossier à ranger sur mon ordinateur. » | 120 | T3 | « Bibliothèque locale » ; choix du dossier | À tourner |
| `sa10-biblio-p04` | « Troisièmement, je regarde le classement proposé, puis je clique sur Télécharger un ZIP organisé. J'obtiens un fichier avec la même arborescence, à ouvrir où je veux. » | 165 | T3 | « Classement proposé » ; « Télécharger un ZIP organisé » | À tourner |
| `sa10-biblio-p05` | « Ainsi, mon dossier est rangé proprement, sans que rien ne quitte mon ordinateur. » | 80 | T3 | Retour à la bibliothèque | Plan de p03 |
| `sa10-biblio-p06` | « Demandez une présentation. » | 26 | Fin | Carton de fin commun | Carton |

**Total : 644 caractères** (budget 1000), soit ≈ 45 s de voix et ≈ 51 s de vidéo (repère : 14,4 caractères par seconde, vidéo = voix × 1,15).

### Choix d'écriture

- Le texte reprend la promesse de la vidéo 0 (p09) : pour ranger un dossier de l'ordinateur, rien n'est envoyé. Vague 3 : voix après le 6/12.

## 3. Plans à tourner

- Dossier de démonstration neutre, classement proposé, téléchargement du ZIP.

## 4. Libellés relus dans `release/v1.0.0` (46617e38)

- « Bibliothèque locale », « Classement proposé », « Télécharger un ZIP organisé » : `frontend/profiles/tenant-admin/pages/LocalLibraryPage.tsx`, `DirectoryIngestion.tsx`
