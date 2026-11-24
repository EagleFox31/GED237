# Tri des PR ouvertes créées jusqu'au 17/11 — 24/11/2026

## Contexte

Liste de départ : les 70 PR ouvertes créées le 17/11 ou avant, toutes bases confondues (54 visent `main`, 16 sont empilées sur une autre PR). Source : `gestion-projet/innovateur/ordre-sortie-v11-2026-11-24.md` (#628).

Classes :

- **A** : contenu déjà sur `main`, la PR peut être fermée.
- **B** : remplacée par une PR plus récente, la PR peut être fermée au profit de celle-ci.
- **C** : encore utile, à recaler sur `main`.

Aucune PR n'a été fermée, modifiée ni mise à jour pour ce tri.

## Totaux

| Classe | Nombre | PR |
|---|---|---|
| A | 0 | |
| B | 4 | #29, #30, #110, #113 (fermées le 24/11) |
| C | 66 | toutes les autres, dont #245 et #281, gardées face à leur doublon |

Au premier rendu, #245 et #281 étaient classées B, en doublon de #516 et #332. Les décisions ci-dessous les gardent et les font passer en C.

## Décisions de l'orchestration (24/11)

- **Fermées sur preuve** : #29 (remplacée par #306), #30 (#305), #110 (#481), #113 (#478), et #516, doublon de #245, qui a en plus le module `vite.allowedHosts.ts` et son test.
- **#281 gardée, #332 en attente** : #281 garde son en-tête `Deprecation` au format RFC 9745. Elle reprend de #332 l'en-tête `Sunset` au 31/03/2027 et la ligne de journal, avec un test pour chacun. La demande est faite à la session backend, qui possède #281. #332 sera fermée une fois cette reprise faite.
- **#121** : gardée pour la fin, la question est portée au PO.
- **#189** : sa leçon 038 passera dans un fichier sous `DOCS/engineering/lessons/` à la mise à jour, avec le numéro libre sur `main` à ce moment-là.
- Les 4 fermetures de classe B reposent sur #305, #306, #481 et #478, encore en brouillon. Si l'une d'elles est abandonnée, la montée de version correspondante est à refaire.

## État de la CI des PR de classe C

Relevé du 24/11 sur la tête actuelle de chaque PR (une requête GraphQL, `statusCheckRollup` du dernier commit). Une CI verte date de la dernière poussée et ne garantit pas le résultat après mise à jour sur `main`.

| État | Nombre |
|---|---|
| Verte | 47 |
| Rouge | 3 |
| Jamais lancée | 16 |

### CI rouges

| PR | Tête | Contrôle en échec | Cause |
|---|---|---|---|
| #112 | `7cfa3e97` | Backend (tests, migrations, couverture), Trivy | `pytest==9.2.0` est incompatible avec `pytest-asyncio==0.23.5` (`requirements.txt` ligne 51) : pip renvoie `ResolutionImpossible`, aucun test ne démarre. PR Dependabot : il faut monter `pytest-asyncio` en même temps. |
| #168 | `dd9ad9f4` | E2E smoke (Playwright) | `trash-lifecycle.spec.ts:54` : la purge d'un document actif attend 409 et reçoit 403. Le contrôle de droit passe avant le contrôle d'état, côté serveur ou côté spec. |
| #192 | `9c14c851` | Backend / Tests (part 3/4) | `test_backup_restores_with_the_same_counts_and_files` : le runner a `pg_dump` 18 face à PostgreSQL 15, la sauvegarde refuse à juste titre (garde-fou de la PR). Il faut un `pg_dump` 15 dans l'environnement de test, ou régler `SCHEDULED_BACKUP_PG_DUMP`. |

#### #168 : le test a tort, pas le produit

- **Produit**, `origin/main` à `ea7eb25e`, `backend/app/api/v1/endpoints/documents.py` lignes 1934 à 1955 : `purge_document` appelle `authorize_or_403(current_user, "documents", "purge")` (ligne 1945) avant de tester l'état du document (409 `document_not_in_trash`, lignes 1949 à 1956).
- **Droits**, `backend/app/core/authz/policy.csv` lignes 52 à 62 : `tenant_admin` a `documents delete` mais pas `documents purge` (« la suppression définitive est réservée au super_admin », décision PO V1.1). Changement introduit par `987f08d5` (18/11, « reserve permanent deletion to the platform administrator »).
- **Contrat écrit** : `gestion-projet/decisions/DEC-2026-006 - Corbeille et purge reservee au super_admin.md`, et `DOCS/exploitation/corbeille-purge.md` ligne 3 : « Un administrateur d'institution (`tenant_admin`) met à la corbeille et restaure, mais une purge lui répond 403 ».
- **Compte du test** : la fixture `adminToken` (`frontend/e2e/fixtures/uat.fixture.ts` ligne 294, tête `dd9ad9f4`) se connecte en `tenant_admin`. La spec, écrite avant la décision, suppose encore que l'administrateur d'institution peut purger (commentaire d'en-tête « policy.csv: tenant_admin »).
- **Release** : `release/v1.0.0` à `bbfe1f36` a la même règle (`policy.csv` ligne 58, même ordre des contrôles). Ce n'est pas un défaut, donc pas un sujet V1.0.
- **Couverture déjà sur `main`** : `backend/tests/api/test_trash_purge.py` couvre le 409 hors corbeille (`test_purge_refuses_a_document_that_is_not_in_the_trash`), le 403 du `tenant_admin` (`test_tenant_admin_trashes_but_cannot_purge_and_the_refusal_is_logged`) et la purge par le `super_admin` avec `?tenant_id=` (`test_platform_admin_purges_an_institution_named_by_tenant_id`). `frontend/e2e/specs/uat/trash.spec.ts` (ligne 45) couvre le refus côté écran.
- **Correctif proposé (Q)** : garder le premier test (corbeille, idempotence, restauration), et réécrire le second avec le compte `super_admin` et `?tenant_id=<institution du document>` pour le parcours 409, 200 puis 404 ; `tenant_admin` et `unit_admin` attendent 403, sur document actif comme à la corbeille. Mettre à jour le commentaire d'en-tête. Sinon, retirer ce second test, déjà couvert par `test_trash_purge.py`.

#### #112 : pytest 9 demande pytest-asyncio 1.3.0 au moins

- **Conflit** : `pytest-asyncio==0.23.5` exige `pytest>=7,<9`. Jusqu'à 1.2.0, la borne reste `pytest<9`. La première version qui accepte pytest 9 est **1.3.0** (10/11/2025, `pytest>=8.2,<10`). La dernière, 1.5.0, demande `pytest>=8.4`. Source : métadonnées PyPI de chaque version.
- **Effet sur nos tests** (`origin/main` à `ea7eb25e`) :
  - `backend/pytest.ini` est en `asyncio_mode = auto`, qui reste valable en 1.x.
  - Aucun test ni conftest ne redéfinit la fixture `event_loop` (supprimée en 1.0) et aucune fixture `pytest_asyncio.fixture` ne prend de `scope` : tout reste dans une boucle par test, comme aujourd'hui.
  - À ajouter : `asyncio_default_fixture_loop_scope = function` dans `pytest.ini`. Sans cette option, 0.24 et suivantes émettent un avertissement à chaque session ; la valeur `function` garde le comportement actuel.
- **PR existantes** : aucune PR ouverte ne monte pytest-asyncio. #451 et #495 changent la création du schéma de test : #495 crée une boucle asyncio privée pour sa fixture de session, sans toucher à pytest-asyncio. À recaler l'une sur l'autre si #112 passe.
- **Décision (24/11)** : une nouvelle PR remplace #112 (pytest 9.2.0, pytest-asyncio 1.3.0, option de portée dans `pytest.ini`), poussée après la suite backend en conteneur, à la fin du tournage. #495 devra être recalée après sa fusion.
- **Correctif proposé** : dans #112, monter ensemble `pytest==9.2.0` et `pytest-asyncio==1.3.0` (ou plus récent), et ajouter l'option ci-dessus. Les autres greffons ne bloquent pas l'installation (seul pytest-asyncio est cité par pip), mais la suite complète doit repasser.

#### #192 : client PostgreSQL de la bonne version absent du job de tests

- **Cause** : `.github/workflows/backend.yml` (tête `9c14c851`) installe l'enveloppe « PostgreSQL client of the service's major » (lignes 91 à 107, `pg_dump` et `pg_restore` lancés dans `postgres:15-alpine`) dans le job `migrations` seulement. Le job `tests` (ligne 144) utilise le `pg_dump` 18 du runner face au service `postgres:15-alpine` (ligne 156). `test_backup_restores_with_the_same_counts_and_files`, placé par pytest-split dans la partie 3, tombe sur le garde-fou de la PR, qui refuse à juste titre une sauvegarde non restaurable.
- **Correctif proposé (B), en une ligne** : copier l'étape « PostgreSQL client of the service's major (restore test) » du job `migrations` dans le job `tests`, avant le lancement de pytest, pour que `pg_dump` et `pg_restore` aient la version majeure du service.

### Jamais lancées

Les 16 sont des PR empilées sur une autre branche. `ci.yml` ne se déclenche que pour une PR vers `main`, `develop` ou `release/**` : leur CI tournera au recalage sur `main` ou à la fusion de leur base.

Relevé du 24/11 : les 16 bases sont des PR **ouvertes**, aucune n'est fusionnée ni fermée, et toutes font partie des 70 PR de ce tri (classe C). Aucune PR empilée n'est donc à re-cibler maintenant. Chacune se re-cible vers `main` juste avant la fusion de sa base, pour ne pas être fermée avec la branche supprimée. Deux chaînes ont trois étages : #221, #261 et #263 reposent sur #213, elle-même sur #241 ; #295 repose sur #293, elle-même sur #283. #302 repose sur #301, hors du périmètre de cette session.

| PR | Branche de base | PR de base | État de la base | Chaîne jusqu'à `main` |
|---|---|---|---|---|
| #194 | `feat/post-rc1-l9-quality-alerts` | #183 | ouverte | #183 → `main` |
| #205 | `feat/post-rc1-l7-my-documents` | #165 | ouverte | #165 → `main` |
| #209 | `feat/post-rc1-l9-scheduled-reports` | #180 | ouverte | #180 → `main` |
| #213 | `fix/v11-215-unit-admin-review-scope` | #241 | ouverte | #241 → `main` |
| #219 | `feat/post-rc1-l4-totp` | #193 | ouverte | #193 → `main` |
| #221 | `fix/post-rc1-202-unit-admin-by-id` | #213 | ouverte | #213 → #241 → `main` |
| #238 | `feat/v11-232-authz-sql-sync` | #235 | ouverte | #235 → `main` |
| #261 | `fix/post-rc1-202-unit-admin-by-id` | #213 | ouverte | #213 → #241 → `main` |
| #262 | `feat/post-rc1-l4-undo` | #179 | ouverte | #179 → `main` |
| #263 | `fix/post-rc1-202-unit-admin-by-id` | #213 | ouverte | #213 → #241 → `main` |
| #267 | `feat/post-rc1-vps-compose` | #248 | ouverte | #248 → `main` |
| #268 | `feat/post-rc1-vps-compose` | #248 | ouverte | #248 → `main` |
| #293 | `feat/post-rc1-274-lock-fields` | #283 | ouverte | #283 → `main` |
| #295 | `feat/274-lock-screen` | #293 | ouverte | #293 → #283 → `main` |
| #302 | `feat/151-explorer-delete-key` | #301 | ouverte | #301 → `main` |
| #303 | `feat/post-rc1-280-rights-grid` | #294 | ouverte | #294 → `main` |

## Méthode

Lecture seule, sans Docker ni build. Mesures refaites sur `main` à `eee2e904`.

1. **Fusion à blanc** : `git merge-tree --write-tree --name-only --no-messages origin/main <tête de la PR>`. Pour une PR sans conflit, si l'arbre fusionné est égal à celui de `main`, la PR est en A. Aucune PR n'est dans ce cas. Pour une PR en conflit, l'arbre ne se compare pas : c'est le point 3 qui tranche.
2. **Commits déjà repris** : `git cherry origin/main <tête>`.
3. **Fichiers déjà repris** : patch inverse de chaque fichier appliqué sur un index temporaire chargé avec `main` (`git apply --cached -R --check`). Seul #243 ressort, et c'est un faux positif : le helper `workflowSteps` est sur `main` mais n'y est jamais appelé.
4. **Lignes déjà reprises** : part des lignes ajoutées (20 caractères ou plus) déjà présentes dans le même fichier sur `main`. La plupart des PR sont entre 0 et 7 %. Les taux plus élevés (#237 43 %, #30 24 %, #240 25 %, #227 20 %, #29 20 %) viennent surtout de lignes de test génériques.
5. **Nouveaux fichiers** : aucun fichier créé par ces PR n'existe sur `main`.
6. **Remplacement** : PR plus récentes qui citent `#N` dans leur corps, puis recouvrement de fichiers avec les PR ouvertes plus récentes, vérifié à la main.
7. **Session propriétaire** : nombre de citations de la PR dans les `PASSATION-*.md`. C'est une indication, pas une preuve.

## Limites

- Les mesures valent pour `main` à `eee2e904` ; chaque fusion peut déplacer une PR de C vers A.
- Les points 3 et 4 ne détectent que du texte identique : une fonctionnalité réécrite autrement sur `main` reste en C.
- Le recouvrement de fichiers est gonflé par les PR empilées : seules les citations explicites et les doublons vérifiés à la main ont donné un B.
- Une PR en C n'est pas forcément à garder : C dit seulement que son contenu n'est ni sur `main` ni dans une PR plus récente.

## Tableau

| PR | Titre | Base | Classe | Preuve |
|---|---|---|---|---|
| #29 | chore(deps-dev): bump typescript from 5.8.3 to 7.0.2 in /frontend *(ready)* | main | B | **Fermée le 24/11.** Remplacée par #306 (TypeScript 6, étape vers 7, empilée sur #305). TypeScript 7 seul ne passe pas : typescript-eslint 8.73 exige `typescript <6.1`. #306 s'arrête donc à la version 6. |
| #30 | chore(deps-dev): bump eslint from 8.57.1 to 10.15.0 in /frontend *(ready)* | main | B | **Fermée le 24/11.** Remplacée par #305 (ESLint 9, config flat). ESLint 10 seul ne passe pas : eslint-plugin-react, jsx-a11y et import s'arrêtent à ESLint 9. #305 s'arrête donc à la version 9. |
| #110 | chore(deps): bump python from 3.11-slim to 3.15-slim in /backend *(ready)* | main | B | **Fermée le 24/11.** Remplacée par #481, qui le dit dans son corps (« Replaces #110 »). #481 passe le backend et sa CI à Python 3.13, au lieu de l'image 3.15-slim seule. |
| #112 | build(deps): bump pytest from 8.0.2 to 9.2.0 in /backend *(ready)* | main | C | retard 280 commits sur main ; sans conflit ; lignes ajoutées trop courtes pour la mesure ; session : B/Q (1). PR Dependabot. Aucune PR ne la remplace ; elle est à recréer sur main (ou à laisser Dependabot la refaire). |
| #113 | build(deps): bump starlette from 0.48.0 to 1.10.0 in /backend *(ready)* | main | B | **Fermée le 24/11.** Remplacée par #478, qui le dit dans son corps (« Replaces #113 »). #113 ne s'installe pas seule : fastapi 0.117.1 exige `starlette<0.49`. #478 monte starlette 1.10, fastapi 0.165 et pydantic 2.9 ensemble. |
| #121 | chore(release): 1.0.0-rc.1 (version du frontend) *(ready)* | main | C | **Douteux, à soumettre au PO.** Elle devait passer en dernier avant le tag rc.1 (#160), mais le tag a été posé sans elle : `frontend/package.json` vaut `0.0.0` au tag, sur la release et sur main. Aucune PR plus récente ne la remplace. Elle est à fermer, ou à refaire pour la version 1.0.0. |
| #147 | feat(health): post-rc1-L1 sonde de disponibilité /health/ready | main | C | retard 717 commits sur main ; sans conflit ; 0 % de ses lignes ajoutées déjà sur main ; session : B (14). |
| #153 | post-rc1-L3 : file de validation unifiée (GET /workflows/inbox) | main | C | retard 257 commits sur main ; en conflit sur `backend/app/api/v1/endpoints/workflows.py` ; 3 % de ses lignes ajoutées déjà sur main ; session : B/Q (12). #190 (écran) et #170 (e2e) s'appuient dessus. |
| #154 | post-rc1-L4 : canal d'envoi du code de vérification (port + e-mail) et renvoi du code | main | C | retard 257 commits sur main ; sans conflit ; 4 % de ses lignes ajoutées déjà sur main ; session : B/Q (48). |
| #155 | post-rc1-L6 : notifications en temps réel sur plusieurs instances | main | C | retard 257 commits sur main ; sans conflit ; 1 % de ses lignes ajoutées déjà sur main ; session : B (47). Base de #471 (ticket WebSocket), qui en garde la règle « jeton d'accès seulement ». #471 est à recibler sur main avant la fusion de #155. |
| #162 | post-rc1-L8 qualité documentaire (indicateurs et listes) | main | C | retard 257 commits sur main ; sans conflit ; 0 % de ses lignes ajoutées déjà sur main ; session : F (13). |
| #165 | post-rc1-L7 favoris, récents, partagés (/me) | main | C | retard 257 commits sur main ; en conflit sur `backend/app/api/v1/endpoints/documents.py` ; 0 % de ses lignes ajoutées déjà sur main ; session : B/Q (37). |
| #166 | docs(innovateur): carnet de la suite, protocole de charge 100k et lot L11+ | main | C | retard 666 commits sur main ; sans conflit ; 0 % de ses lignes ajoutées déjà sur main ; session : I (17). |
| #168 | test(e2e): passe post-rc1 L2 — cycle de vie de la corbeille | main | C | retard 257 commits sur main ; sans conflit ; 0 % de ses lignes ajoutées déjà sur main ; session : Q (16). |
| #169 | test(e2e): passe post-rc1 L6 — authentification du WebSocket des notifications | main | C | retard 257 commits sur main ; sans conflit ; 1 % de ses lignes ajoutées déjà sur main ; session : I (12). |
| #170 | test(e2e): passe post-rc1 L3 — file de validation, réglage activé et désactivé | main | C | retard 257 commits sur main ; en conflit sur `backend/app/api/v1/endpoints/workflows.py` ; 2 % de ses lignes ajoutées déjà sur main ; session : Q (17). |
| #172 | test(e2e): passe post-rc1 L4 — renvoi du code et délai d'attente | main | C | retard 257 commits sur main ; sans conflit ; 4 % de ses lignes ajoutées déjà sur main ; session : B/Q (9). |
| #179 | feat(documents): annuler un déplacement par le même PATCH, reclassement audité | main | C | retard 257 commits sur main ; sans conflit ; 7 % de ses lignes ajoutées déjà sur main ; session : B (44). |
| #180 | feat(reports): rapports officiels programmés (L9, tranche 1) | main | C | retard 248 commits sur main ; sans conflit ; 2 % de ses lignes ajoutées déjà sur main ; session : B (78). |
| #182 | test(e2e): passe post-rc1 L4 — annuler une suppression ou un déplacement (#151) | main | C | retard 250 commits sur main ; sans conflit ; 2 % de ses lignes ajoutées déjà sur main ; session : Q (57). |
| #183 | feat(analytics): alertes sur les indicateurs de qualité (L9 tranche 2, post-rc1) | main | C | retard 248 commits sur main ; sans conflit ; 2 % de ses lignes ajoutées déjà sur main ; session : B (54). |
| #184 | feat(explorer): undo last trash or move from the explorer (#151) | main | C | retard 249 commits sur main ; sans conflit ; 3 % de ses lignes ajoutées déjà sur main ; session : Q/F (57). |
| #186 | post-rc1-L14 : reprise d'un import de dossier interrompu | main | C | retard 257 commits sur main ; sans conflit ; 6 % de ses lignes ajoutées déjà sur main ; session : Q/B (16). |
| #189 | docs(lessons): LESSON-2026-038, attribut ORM lu après un rollback (MissingGreenlet) | main | C | retard 650 commits sur main ; en conflit sur `DOCS/engineering/lessons-learned.md` ; 7 % de ses lignes ajoutées déjà sur main ; session : I (2). La leçon 038 n'est pas sur main. Selon la règle du 24/11, elle doit passer dans `DOCS/engineering/lessons/` sous un nouveau numéro, au moins 098 (097 est pris par #637). |
| #190 | feat(front): file de validation unifiée à onglets (#153) | main | C | retard 257 commits sur main ; en conflit sur `backend/app/api/v1/endpoints/workflows.py`, `frontend/components/WorkflowTasks.tsx`, `frontend/profiles/manager/pages/ValidationHub.tsx`, `frontend/services/resources/workflows.api.ts` ; 3 % de ses lignes ajoutées déjà sur main ; session : F (19). |
| #192 | feat(backup): sauvegarde planifiée nocturne, rétention et alerte (lot 13) | main | C | retard 257 commits sur main ; en conflit sur `.github/workflows/backend.yml` ; 1 % de ses lignes ajoutées déjà sur main ; session : B (31). |
| #193 | feat(auth): application d'authentification (TOTP), obligatoire pour les administrateurs, DEC-2026-004 (d) (L4) | main | C | retard 249 commits sur main ; sans conflit ; 4 % de ses lignes ajoutées déjà sur main ; session : B (89). #518 reprend son scanner de libellés d'audit (le test seul) ; le reste de la PR (TOTP) n'est porté nulle part. |
| #194 | feat(front): onglet Qualité des rapports et alertes de qualité (#162) | #183 | C | retard 248 commits sur main ; en conflit sur `frontend/profiles/tenant-admin/pages/ReportsPage.tsx` ; 1 % de ses lignes ajoutées déjà sur main ; session : F (57). |
| #197 | feat(reports): official report as PDF (L5) | main | C | retard 249 commits sur main ; sans conflit ; 2 % de ses lignes ajoutées déjà sur main ; session : B (69). |
| #205 | post-rc1 #165 UI : favoris, récents, partagés | #165 | C | retard 257 commits sur main ; en conflit sur `backend/app/api/v1/endpoints/documents.py`, `frontend/App.tsx` ; 0 % de ses lignes ajoutées déjà sur main ; session : Q (38). |
| #209 | feat(front): official report copy screen (issue, register, reprint, schedules) | #180 | C | retard 248 commits sur main ; sans conflit ; 2 % de ses lignes ajoutées déjà sur main ; session : F (83). |
| #212 | feat(config): production refuses to start on a public key or without a login-code channel | main | C | retard 257 commits sur main ; sans conflit ; 4 % de ses lignes ajoutées déjà sur main ; session : B (21). |
| #213 | fix(scope): unit_admin opens and changes documents only in its unit tree (#202) | #241 | C | retard 257 commits sur main ; en conflit sur `DOCS/engineering/lessons-learned.md`, `backend/app/services/workflow_service.py` ; 5 % de ses lignes ajoutées déjà sur main ; session : B (78). #221, #261 et #263 sont empilées dessus. |
| #219 | feat(front): authenticator app screens for administrators (#193) | #193 | C | retard 250 commits sur main ; sans conflit ; 4 % de ses lignes ajoutées déjà sur main ; session : F (18). |
| #221 | feat(front): service dashboard for the unit tree (#213) | #213 | C | retard 257 commits sur main ; en conflit sur `DOCS/engineering/lessons-learned.md`, `backend/app/services/workflow_service.py` ; 6 % de ses lignes ajoutées déjà sur main ; session : Q/F (19). |
| #222 | fix(users,usage): close the three B6 findings (#216) | main | C | retard 629 commits sur main ; sans conflit ; 16 % de ses lignes ajoutées déjà sur main ; session : B (42). |
| #224 | feat(config): GET /config/features, the switches the client reads (#214) | main | C | retard 631 commits sur main ; sans conflit ; 0 % de ses lignes ajoutées déjà sur main ; session : Q (10). #234 en dépend. |
| #227 | feat(users): audit every PATCH /users change as user_updated | main | C | retard 257 commits sur main ; sans conflit ; 20 % de ses lignes ajoutées déjà sur main ; session : B (31). |
| #234 | feat(ui): read feature switches from GET /config/features | main | C | retard 371 commits sur main ; en conflit sur `frontend/App.tsx` ; 1 % de ses lignes ajoutées déjà sur main ; session : F (16). |
| #235 | feat(authz): additive, idempotent CSV to SQL policy sync | main | C | retard 257 commits sur main ; sans conflit ; 4 % de ses lignes ajoutées déjà sur main ; session : B (21). #238 est empilée dessus. |
| #237 | fix(users): answer 422, not 500, to a null or unknown role on update | main | C | retard 626 commits sur main ; sans conflit ; 43 % de ses lignes ajoutées déjà sur main ; session : B (8). |
| #238 | fix(authz): write policy rules row by row, never rewrite the table | #235 | C | retard 257 commits sur main ; sans conflit ; 4 % de ses lignes ajoutées déjà sur main ; session : B (25). |
| #240 | fix(spaces): screen readers read every cell of the details view rows | main | C | retard 626 commits sur main ; sans conflit ; 25 % de ses lignes ajoutées déjà sur main ; session : F/Q (2). |
| #241 | fix(authz): bound unit_admin reviews and workflows to its unit tree | main | C | retard 257 commits sur main ; en conflit sur `DOCS/engineering/lessons-learned.md`, `backend/app/services/workflow_service.py` ; 2 % de ses lignes ajoutées déjà sur main ; session : B (28). |
| #243 | test(e2e): drop the unused workflowSteps helper from the UAT fixture | main | C | retard 626 commits sur main ; en conflit sur `frontend/e2e/fixtures/uat.fixture.ts` ; lignes ajoutées trop courtes pour la mesure ; session : Q (3). Le helper `workflowSteps` n'est toujours appelé nulle part sur main. Le conflit vient du fichier, réécrit à côté par 2e71022f. |
| #245 | feat(frontend): configure the hosts accepted by the Vite server | main | C | **Gardée, #516 fermée le 24/11.** Même réglage que #516 (`FRONTEND_ALLOWED_HOSTS` dans vite.config.ts, docker-compose.yml et .env.example). Ce qui diffère : #245 sépare l'analyse dans `vite.allowedHosts.ts`, avec un test unitaire ; #516 la garde dans vite.config.ts, sans test. |
| #248 | feat(deploy): docker-compose.vps.yml, pile réduite pour le VPS, accès VPN seulement | main | C | retard 257 commits sur main ; sans conflit ; 0 % de ses lignes ajoutées déjà sur main ; session : B (21). #267 et #268 sont empilées dessus. |
| #253 | ci(scripts): run the tag_preflight.sh test and bash -n in CI | main | C | retard 257 commits sur main ; en conflit sur `.github/workflows/ci.yml` ; 0 % de ses lignes ajoutées déjà sur main ; session : Q (10). |
| #261 | fix(documents): resolve-review target must be an active unit of the caller's tenant (#242) | #213 | C | retard 257 commits sur main ; en conflit sur `DOCS/engineering/lessons-learned.md`, `backend/app/services/workflow_service.py` ; 6 % de ses lignes ajoutées déjà sur main ; session : B (25). |
| #262 | fix(audit): audit PATCH /documents changes as document_updated (#250) | #179 | C | retard 257 commits sur main ; sans conflit ; 6 % de ses lignes ajoutées déjà sur main ; session : B (30). |
| #263 | fix(authz): 404 outside the caller's perimeter on every by-id document route (#247) | #213 | C | retard 257 commits sur main ; en conflit sur `DOCS/engineering/lessons-learned.md` ; 6 % de ses lignes ajoutées déjà sur main ; session : B (59). |
| #266 | fix(org-units): climb the unit tree on parent_id, not on org_unit_closure (#201) | main | C | retard 257 commits sur main ; sans conflit ; 0 % de ses lignes ajoutées déjà sur main ; session : B (9). |
| #267 | fix(deploy): en-têtes de sécurité sur le proxy du VPS (#252) | #248 | C | retard 257 commits sur main ; sans conflit ; 0 % de ses lignes ajoutées déjà sur main ; session : B (7). |
| #268 | ci: gate compose config et nginx -t pour la surcouche VPS (#251) | #248 | C | retard 257 commits sur main ; en conflit sur `.github/workflows/ci.yml` ; 2 % de ses lignes ajoutées déjà sur main ; session : B (7). |
| #281 | feat(api): déprécier GET /documents/tree au profit de /spaces/tree | main | C | **Gardée, reprend Sunset et le journal de #332.** Même dépréciation de `GET /documents/tree` au profit de `/spaces/tree` que #332. Ce qui diffère : #281 envoie `Deprecation: @1794873600` (RFC 9745) et a son propre fichier de test ; #332 envoie `Deprecation: true`, un `Sunset` au 31/03/2027 (validé par O et le PO) et un log. |
| #282 | fix(analytics): volumes de stockage envoyés en nombres JSON | main | C | retard 257 commits sur main ; sans conflit ; 12 % de ses lignes ajoutées déjà sur main ; session : B/Q (5). |
| #283 | feat(documents): lock and trash fields in DocumentRead (#274, #181) | main | C | retard 257 commits sur main ; en conflit sur `backend/app/schemas/document.py` ; 0 % de ses lignes ajoutées déjà sur main ; session : B (14). #293 en dépend. |
| #284 | feat(ocr): failed state and low_confidence on GET /documents/{id}/ocr (#276) | main | C | retard 257 commits sur main ; sans conflit ; 7 % de ses lignes ajoutées déjà sur main ; session : B (21). |
| #285 | feat(users): my team, own chain and direct reports (#277) | main | C | retard 257 commits sur main ; sans conflit ; 1 % de ses lignes ajoutées déjà sur main ; session : B (11). |
| #290 | feat(front): recognized text in the document detail | main | C | retard 371 commits sur main ; en conflit sur `frontend/components/DocumentDetailModal.tsx`, `frontend/services/index.ts`, `frontend/services/resources/documents.api.ts` ; 6 % de ses lignes ajoutées déjà sur main ; session : F (21). |
| #293 | feat(front): document reservation in the detail header (#274) | #283 | C | retard 255 commits sur main ; en conflit sur `backend/app/schemas/document.py`, `frontend/components/DocumentDetailModal.tsx` ; 1 % de ses lignes ajoutées déjà sur main ; session : F (30). |
| #294 | feat(authz): grille des droits en lecture pour l'admin d'organisation, audit des changements (#280) | main | C | retard 257 commits sur main ; sans conflit ; 4 % de ses lignes ajoutées déjà sur main ; session : F (7). #303 en dépend. |
| #295 | feat(front): new file version from the document history (#275) | #293 | C | retard 257 commits sur main ; en conflit sur `backend/app/schemas/document.py`, `frontend/components/DocumentDetailModal.tsx`, `frontend/services/resources/documents.api.ts` ; 1 % de ses lignes ajoutées déjà sur main ; session : F (26). |
| #296 | fix(front): clear message when a document link is missing or out of scope (#263 follow-up) | main | C | retard 371 commits sur main ; en conflit sur `frontend/components/Documents.tsx`, `frontend/services/resources/documents.api.ts` ; 10 % de ses lignes ajoutées déjà sur main ; session : F (24). |
| #297 | feat(users): reporting chain, my team page and profile refresh (#277) | main | C | retard 371 commits sur main ; en conflit sur `frontend/services/resources/users.api.ts`, `frontend/stores/authStore.ts` ; 2 % de ses lignes ajoutées déjà sur main ; session : F (23). |
| #298 | feat(manager): service tiles on the manager home and read-only template detail (#278) | main | C | retard 257 commits sur main ; en conflit sur `frontend/profiles/manager/pages/ValidationHub.tsx` ; 0 % de ses lignes ajoutées déjà sur main ; session : F (18). |
| #301 | feat(explorer): Suppr moves the focused document to the trash (#151) | main | C | retard 257 commits sur main ; sans conflit ; 8 % de ses lignes ajoutées déjà sur main ; session : F (16). |
| #302 | feat(explorer): F2 renames the focused document (#151) | #301 | C | retard 257 commits sur main ; sans conflit ; 5 % de ses lignes ajoutées déjà sur main ; session : F (16). |
| #303 | feat(authz): rights grid by role and action (#280, lot 8b front) | #294 | C | retard 257 commits sur main ; sans conflit ; 2 % de ses lignes ajoutées déjà sur main ; session : F (23). |
| #304 | feat(explorer): drop a document on a folder to open Classer with that service (#299) | main | C | retard 257 commits sur main ; sans conflit ; 4 % de ses lignes ajoutées déjà sur main ; session : F (15). |
