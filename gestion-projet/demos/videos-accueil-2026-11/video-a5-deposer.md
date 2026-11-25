# Vidéo A5 « Déposer un document » — fiche, narration, plan des images

Date : 2026-11-25 — Série A, vague 2 (`series-videos.md`) — Statut : **texte proposé, en attente de validation du PO.** Voix non générée.

Version décrite : `release/v1.0.0`, commit **46617e38**.

## 1. Fiche de cadrage

| Rubrique | Contenu |
|---|---|
| Compte montré | MINFI002 (Rosine, Direction des Affaires Financières). La voix ne dit jamais le mot de passe. |
| Budget | 1 200 caractères au plus. |
| Ton | Celui des vidéos 1 à 4 : première personne, étapes numérotées, mots de liaison, fin sur « Demandez une présentation. ». |

## 2. Narration

Caractères comptés par script (texte entre « », espaces compris, guillemets exclus).

| Id | Réplique | Car. | Temps | Plan à l'écran | Source |
|---|---|---|---|---|---|
| `sa5-depot-p01` | « Dans cette vidéo, je vous montre comment je dépose un document. Je suis Rosine, agente à la direction des affaires financières. Cela prend moins d'une minute. » | 158 | T1 | Carton « Déposer », puis « Mon Atelier » | Carton |
| `sa5-depot-p02` | « Premièrement, j'ouvre l'application, puis je me connecte avec mon compte. » | 73 | T3 | Écran de connexion, identifiant MINFI002 | Réutilisable : B5 p04 |
| `sa5-depot-p03` | « Deuxièmement, je clique sur Nouveau Document. Je glisse mon fichier dans la fenêtre, ou je le choisis sur mon ordinateur. » | 121 | T3 | « Nouveau Document » ; « Glissez un fichier ici » | Plan partagé A5/B5 (B5 p05) |
| `sa5-depot-p04` | « Troisièmement, je donne un titre, je choisis une catégorie, puis je clique sur Juste le ranger, et sur Envoyer. » | 111 | T3 | « Titre », « Catégorie », « Juste le ranger », « Envoyer » | Plan partagé A5/B5 (B5 p05) |
| `sa5-depot-p05` | « Mon document apparaît aussitôt dans mon atelier. Pour le faire valider, je clique sur Soumettre, et je choisis mon valideur. » | 124 | T3 | Carte du document ; « Soumettre » ; « Valideur » | Plan partagé A5/B5 (B5 p06) |
| `sa5-depot-p06` | « Ainsi, un document n'attend plus dans un tiroir : il est rangé, et il suit son chemin. » | 86 | T3 | Retour à « Mon Atelier » | Plan de p03 |
| `sa5-depot-p07` | « Demandez une présentation. » | 26 | Fin | Carton de fin commun | Carton |

**Total : 699 caractères** (budget 1200), soit ≈ 49 s de voix et ≈ 56 s de vidéo (repère : 14,4 caractères par seconde, vidéo = voix × 1,15).

### Choix d'écriture

- Le chemin montré est celui choisi par le PO pour B5 : « Juste le ranger », puis « Soumettre ». Le chemin direct n'est pas montré.
- Cette vidéo cite les plans de B5 (p05 et p06) sans les refaire.

## 3. Plans à tourner

- Aucun plan nouveau : les prises de B5 p05 et p06 suffisent.

## 4. Libellés relus dans `release/v1.0.0` (46617e38)

- « Nouveau Document », « Titre », « Catégorie », « Juste le ranger », « Envoyer » : `frontend/components/UploadDocumentModal.tsx`
- « Soumettre », « Valideur » : `DraftWorkspace.tsx`
