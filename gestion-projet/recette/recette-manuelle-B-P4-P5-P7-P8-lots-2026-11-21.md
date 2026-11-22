# Recette manuelle P4, P5, P7, P8 et lots L1 à L5 — B, 21 et 22/11 (checklist ligne 2.8)

- **Pile** : `rec10` montée par B (`docker compose -p rec10`), port **18090**. Jeu de démo chargé par `e2e_reset.sh demo` (rc 0, 408 / 357 / 51, données P8 comprises).
- **SHA joué** : `release/v1.0.0` **bcb46e4c**, qui contient #531 et #538 (REC-01). Le frontend est servi par **Vite en mode développement** (bind mount `./frontend`), ce n'est donc pas le build de production de la démo. L'api et le worker montent `./backend/app`.
- **Navigateur** : **Chromium 156.0.8078.80** de Playwright 1.64.1 (image `mcr.microsoft.com/playwright:v1.64.1-noble`), piloté depuis le réseau de `rec10-nginx-1` (`http://localhost/edossier/`). Le navigateur est en UTC, d'où des heures à l'écran décalées d'une heure par rapport à l'heure locale. Ce n'est pas un défaut.
- **Sources des gestes** : `innovateur/deroule-demo.md` § 1 et § 1 bis ; checklist ligne 2.8. Les comportements connus (checklist § 6) ne sont pas notés KO.
- **Comptes** : désignés par leur identifiant seul (MGR001, MINFI001, MINFI002, READ001, AUDIT001, UNIT001), jamais par mot de passe.
- **Preuves** : captures dans `recette/preuves-B-2026-11-21/`.
- **Convention** : `[x]` conforme avec preuve, `[~]` écart noté, `[!]` anomalie, `[-]` sans objet (raison).
- **Interruption** : la machine a été en veille du 21/11 14:18 au 22/11 11:30. L2 à L4 ont été joués le 22/11 au matin, sur la même pile.
- **Reconstruction du 22/11 vers 14:00** : `rec10` est reconstruite sur `release/v1.0.0` **051dadfe**, qui contient #543, #544, #545 et #548, mais pas encore #546 ni #551. Le jeu de démo est rechargé : rc 0, 408 / 357 / 51, 10 règles. Les gestes ci-dessous ont été joués sur bcb46e4c. Ceux qui sont rejoués sur 051dadfe ou sur une tête plus récente le disent dans leur ligne.

## Résultats

| # | Geste | Compte | Attendu | Résultat | Preuve |
|---|---|---|---|---|---|
| P4a | `/spaces` (après la connexion, l'application ouvre `/tasks`, c'est voulu) | MGR001 | arbre DAF → Comptabilité → 2025, 4 niveaux | [!] `/spaces` ouvre MINFI-CAB, avec un bandeau 403 en anglais et un toast « lecture des utilisateurs refusée » (`getUsers` refusé au manager) : **REC-04** (F). Filtre Domaines vide pour le manager (403 sur domains et activities) : **REC-05** (aide-api, #543 fusionnée le 22/11) | p4a-spaces.png |
| P4b | ouvrir un document : métadonnées, historique des versions | MGR001 | fiche complète | [~] dans `/spaces`, « Ouvrir » ne donne que l'aperçu. L'historique des versions s'ouvre par « Mes Documents » → document → onglet « Historique des Versions ». À rejouer après la fusion de REC-04 | p4c-doc.png, p5-mgr-versions.png |
| P5a | recherche « lettre » (le fichier figé `c3-queries.txt` est absent : **REC-10**) | MINFI002, MGR001 | temps de réponse affiché, résultats DAF | [~] MGR001 : 4 résultats DAF pour « lettre », 21 pour « facture » ; réponse du serveur en 6 à 15 ms, mais le délai n'est pas affiché à l'écran (**REC-09**). MINFI002 : 0 résultat, car un collaborateur ne trouve que ses propres documents (`search.py:61-62`, **REC-08**) | p5-manager-lettre.png, p5-collab-lettre.png |
| P5b | mise en corbeille d'un document DAF, puis même recherche | MINFI001, puis MGR001 et READ001 | le document en corbeille est absent | [x] « lettre_Paul Atangana-2024 » mis en corbeille par clic droit (204), présent dans la corbeille. MGR001, même recherche : 4 → **3** résultats, le document a disparu. READ001 : 8 résultats sur son périmètre, sans lui | p5-admin-trash.png, p5-manager-after-lettre.png, p5-reader-lettre.png |
| P8a | soumission au circuit (2 documents DAF), plus une soumission manuelle | MINFI002 | choix du valideur, tâche créée | [x] dépôt routé en « En validation » ; soumission manuelle avec choix du valideur (Marie Atangana) : 201 | p8-collab-submit-dialog.png |
| P8b | visa de l'un, rejet de l'autre avec motif | MGR001 | tâches visibles ; motif obligatoire | [x] « à viser » et « à rejeter » dans les tâches ; Confirmer est désactivé tant que le motif est vide ; les deux cartes quittent la liste | p8-manager-tasks.png, p8-manager-reject-dialog.png |
| P8c | signature finale, puis retour chez le rédacteur | MINFI001, puis MINFI002 | statuts finaux et motif visibles | [x] après la 2e étape (MINFI001) : « Validé » ; le document rejeté affiche « Motif : Montant non conforme au bon de commande » et « Corriger et resoumettre » ; motif aussi présent dans l'onglet Circuit de Validation. [~] le déroulé omet l'étape MINFI001 et emploie « Visé » au lieu de « Validé » : **REC-13** (repris par innovateur, #542) | p8b-collab-statuses.png, p8b-collab-circuit.png |
| P7 | `/audit`, filtre « Effectuée par = Rosine Ngono » (MINFI002) | AUDIT001 | actions du jour dans l'ordre ; lecture seule | [x] 14 lignes du jour, de la plus récente à la plus ancienne ; aucun bouton modifier ou supprimer | p7-audit-filtered.png |
| L1 | export CSV du journal (#80) | AUDIT001 | mêmes lignes que l'écran, séparateur `;` | [x] `journal-audit-20261121-1339.csv` : séparateur `;`, BOM UTF-8, 8 colonnes, 14 lignes, comme à l'écran. Notes pour le déroulé : l'heure figure dans le nom du fichier ; le tableau ne filtre que les 200 dernières actions, alors que le CSV interroge le serveur | (fichier non versionné) |
| L2 | verrou après 3 OTP faux (#83) | UNIT001 | 1 et 2 : « code invalide » ; 3e : verrou de 15 min avec compte à rebours ; ligne dans le journal | [x] codes 1 et 2 → 401 « Code invalide » ; code 3 → 423 « Compte verrouillé. Réessayez dans 14 min 59 s », avec compte à rebours ; ligne d'audit « Compte verrouillé / Paul Mvondo / UNIT001 ». [~] la colonne objet affiche « Utilisateurs #6ff2e845 » (backlog V1.1) | l2-attempt-3.png, l2-audit-locked.png |
| L3 | tuile Doublons | MINFI001 | tuile cohérente | [x] « Doublons refusés » = 14 (« 0 dépôts · 14 imports ») | l34-l3-dashboard.png |
| L4 | export puis import des règles | MINFI001 | export, puis import idempotent | [x] `regles-classement-minfi-20261122.json`, 10 règles ; le réimport donne « 0 à créer, 0 à mettre à jour, 10 identiques, 0 rejetées. Rien à importer », avec seulement le bouton Fermer. [~] écarts de déroulé (REC-13, repris dans #542) : l'écran est `/classement` (onglet « Règles de classement ») et non `/rules` ; 10 règles et non 9 ; pas de Confirmer quand rien ne change | l34-l4-sim-1.png |
| L5 | dossier surveillé (#100) | — | PDF et images classés ; verrou `ingest_watch:lock` libéré | [ ] à jouer après l'heure du PO (décision O : aucun import de fichier nouveau sur rec10 avant REC-07) | — |

## Anomalies et écarts relevés par B

| REC | Parcours | Constat | Suite |
|---|---|---|---|
| REC-04 | P4 | `/spaces` du manager : 403 sur la liste des utilisateurs, bandeau anglais, ouverture sur MINFI-CAB | correctif F ; rejouer P4 après fusion |
| REC-05 | P4 | lecture des domaines et activités refusée au manager | #543 (aide-api), relue par B (150 passed), fusionnée le 22/11 |
| REC-07 | L5 (préalable) | un fichier en attente de classement n'était pas reconnu comme doublon lors d'un nouvel import | #545 (aide-api), relue par B (82 passed, contre-test et mutation), fusionnée le 22/11 |
| REC-11 | L4 | réimport : une liste vide et une valeur nulle étaient comptées comme une mise à jour | #551 (aide-api), relue par B (61 passed, contre-test) ; verdict de Q attendu, puis rejeu de L4 |
| REC-08 | P5 | un collaborateur ne trouve que ses propres documents | confirmé par O |
| REC-09 | P5 | délai de recherche non affiché à l'écran | confirmé par O |
| REC-10 | P5 | fichier de requêtes `c3-queries.txt` absent ; requête « lettre » retenue | confirmé par O |
| REC-13 | P8, L4 | déroulé à corriger : étape MINFI001 et « Validé » ; `/classement` ; 10 règles ; pas de Confirmer | innovateur, #542 ; seed inchangé |

## Reste à faire

1. L5 après l'heure du PO, puis rechargement du jeu de démo.
2. Rejeu de P4 après la fusion de REC-04 (#546).
3. Rejeu de L4 après la fusion de #551 : 10 identiques et 0 mise à jour attendus.
4. ~~Recompter les règles après le prochain rechargement~~ : 10 règles après le rechargement du 22/11 sur 051dadfe.

## Reconstruction de la pile `rec10`

Les commandes se lancent depuis le worktree de la pile. `<S>` est le dossier qui contient `rec10.env` et `compose.rec10.yml`. `<D>` est `frontend/e2e/data` du worktree, en chemin Windows (`C:/…`).

1. Contrôler la mémoire disponible : il faut au moins 2 Go. Faire un seul build à la fois.
2. Placer le worktree sur la tête voulue : `git checkout --detach origin/release/v1.0.0`, puis `git rev-parse HEAD` pour noter le SHA.
3. Reconstruire : `docker compose -p rec10 --env-file <S>/rec10.env -f docker-compose.yml -f <S>/compose.rec10.yml up -d --build`.
4. **Recharger nginx** : `docker exec rec10-nginx-1 nginx -s reload`. Sans ce rechargement, nginx garde l'ancienne adresse IP de l'api recréée et `/health` répond 502.
5. Copier les manifestes dans l'api : `docker cp <D>/demo-manifest.json rec10-api-1:/tmp/` et de même pour `demo-p8-manifest.json`.
6. Recharger le jeu de démo : `docker compose -p rec10 … exec -T -e E2E_MANIFEST=/tmp/demo-manifest.json api sh scripts/e2e_reset.sh demo`.
7. Contrôler :
   - le résumé affiche `408 / 357 / 51` et `rules: 10 created` ;
   - `/health` et `/edossier/` répondent 200.
