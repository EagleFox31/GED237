# Vidéo B7 « Auditeur » — fiche, narration, plan des images

Date : 2026-11-25 — Série B, vague 2 (`series-videos.md`) — Statut : **texte proposé, en attente de validation du PO.** Voix non générée.

Version décrite : `release/v1.0.0`, commit **46617e38**.

## 1. Fiche de cadrage

| Rubrique | Contenu |
|---|---|
| Compte montré | AUDIT001 (auditeur, unité racine). La voix ne dit jamais le mot de passe. |
| Budget | 1 500 caractères au plus. |
| Ton | Celui des vidéos 1 à 4 : première personne, étapes numérotées, mots de liaison, fin sur « Demandez une présentation. ». |

## 2. Narration

Caractères comptés par script (texte entre « », espaces compris, guillemets exclus).

| Id | Réplique | Car. | Temps | Plan à l'écran | Source |
|---|---|---|---|---|---|
| `sb7-audit-p01` | « Dans cette vidéo, je vous présente mon rôle. Je suis auditeur. Je contrôle que chaque action faite dans l'application laisse une trace, sans rien modifier moi-même. » | 164 | T1 | Carton « Auditeur », puis « Registre Des Actions » en fond | Carton ; à tourner |
| `sb7-audit-p02` | « Dans l'application, je consulte le journal des actions de l'institution. Mon travail est de lire et de vérifier, pas de produire des documents. » | 143 | T2 | Menu de gauche de AUDIT001 | À tourner (AUDIT001) |
| `sb7-audit-p03` | « Voici ma journée type. Premièrement, j'ouvre l'application, puis je me connecte avec mon compte d'auditeur. » | 107 | T3 | Écran de connexion, identifiant AUDIT001 | À tourner |
| `sb7-audit-p04` | « Deuxièmement, j'ouvre le Registre Des Actions. Chaque ligne indique la date et l'heure, l'action, et la personne qui l'a faite. » | 127 | T3 | « Registre Des Actions » ; colonnes « Date et heure », « Action », matricule | Plan partagé A9/B7 |
| `sb7-audit-p05` | « Troisièmement, je regarde les chiffres en haut : le nombre d'actions sur les documents, et le nombre de personnes différentes qui ont agi. » | 138 | T3 | Compteurs : « Actions sur documents », acteurs | Plan partagé A9/B7 |
| `sb7-audit-p06` | « Quatrièmement, si une action me semble étrange, je lis son détail. Les actions faites par l'application elle-même sont marquées comme telles. » | 141 | T3 | Ligne détaillée ; « Action système » | Plan partagé A9/B7 |
| `sb7-audit-p07` | « Enfin, j'exporte le journal pour le joindre à mon rapport. » | 58 | T3 | Bouton d'export, aide sur l'export du journal | À tourner |
| `sb7-audit-p08` | « Ainsi, chaque décision peut être expliquée, et rien ne se fait sans laisser de trace. » | 85 | T3 | Retour au registre | Plan de p04 |
| `sb7-audit-p09` | « Demandez une présentation. » | 26 | Fin | Carton de fin commun | Carton |

**Total : 989 caractères** (budget 1500), soit ≈ 69 s de voix et ≈ 79 s de vidéo (repère : 14,4 caractères par seconde, vidéo = voix × 1,15).

### Choix d'écriture

- Les droits exacts de l'auditeur (lecture seule, étendue de l'institution) sont à confirmer par B sur `policy.csv` avant le tournage.
- Le plan du registre est partagé avec A9 (journal des actions).

## 3. Plans à tourner

- Compte AUDIT001 sur la pile de démonstration : registre, compteurs, détail d'une ligne, export.

## 4. Libellés relus dans `release/v1.0.0` (46617e38)

- « Registre Des Actions », « Date et heure », « Action », « Actions sur documents », « Action système » : `frontend/profiles/auditor/pages/AuditLogs.tsx` (l. 212 à 359)
