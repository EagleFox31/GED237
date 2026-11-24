# Ordre de sortie des brouillons V1.1, par vagues (24/11/2026)

Demandé par O le 24/11. Ce document ne change l'état d'aucune PR : il propose un ordre, et O décide de chaque fusion.

## Règles appliquées (fixées par O)

- Une vague regroupe des PR qui n'ont **aucun fichier en commun**. Leur ordre à l'intérieur de la vague est donc libre.
- Une PR empilée sur une autre passe dans une vague **après** sa base. Elle est **reciblée sur main avant la fusion de sa base**.
- Fusion par merge commit, après le verdict de Q, sur une CI verte avec main à jour.
- #603 est à fermer ; #121 passe en dernier.
- Restent hors vagues :
  - les PR qui attendent une décision du PO : #331, #471, #169 et #469 ;
  - les PR non brouillon : mises à jour automatiques et PR déjà prêtes.

## Données

- **Instantané :** 24/11 au matin. 241 PR ouvertes, et non environ 80. Depuis, #623 et #624 sont fusionnées. Mise à jour à 11:30 :
  - #505 et #400 sont fermées et retirées du calcul ;
  - #628 (ce document) et #632 (miniatures, B) sont ajoutées dans les vagues ;
  - #631 (report de la release) est ajoutée hors vagues ;
  - #633 (renumérotation de la leçon 084 en 096) est ajoutée en vague 1.
- **Recalcul après la vague 1 :** main eee2e904 (#622 fusionnée), 242 PR ouvertes. #622, #623, #624 et #625 sont fusionnées. #629 et #634 (Q) et #635 (I) sont ajoutées. Les vagues sont numérotées à partir de 2.
- **Sources :**
  - la liste des fichiers de chaque PR, lue sur GitHub ;
  - les branches distantes ;
  - `git cherry`, pour repérer les PR dont le contenu est déjà sur main ;
  - le relevé des conflits avec main fait par aide-api le 24/11 (62 PR en conflit).
- **Session :** déduite des passations. C'est la session qui cite le plus la PR, hors O, qui cite toutes les PR qu'il répartit. C'est une indication, à confirmer avant de confier un correctif : la colonne « Session » n'est pas une attribution.
- **Recalcul :** le script `ordre-sortie-v11.py` (ce dossier) refait le calcul à partir des mêmes entrées. Les commandes qui les produisent sont en tête du script.

## Résultat en bref

- **242 PR : 225 réparties dans les vagues 2 à 41 ; 17 retenues hors vagues.** La vague 1 est fusionnée.
- **#632** (miniatures) touche `docker-compose.yml` et `.env.example`. Elle passe seule en vague 35, et aucune autre PR qui modifie ces fichiers n'est dans sa vague.
- **#631** (report de la release) passe hors vagues, juste après #622 (décision de O).
- Il y a autant de vagues parce que quelques fichiers sont touchés par beaucoup de PR :

| Fichier | PR qui le touchent |
|---|---|
| `backend/app/api/v1/endpoints/documents.py` | 39 |
| `docker-compose.yml` | 36 |
| `DOCS/engineering/lessons-learned.md` | 31 |
| `backend/app/core/config.py` | 31 |
| `frontend/services/index.ts` | 28 |
| `.env.example` | 28 |
| `backend/app/api/v1/endpoints/audit.py` | 26 |

- **Trois leviers proposés, tranchés par O le 24/11 :**
  1. **Le registre des leçons : retenu.** 31 PR ajoutent leur leçon à la fin de `lessons-learned.md`, et chacun de ces ajouts entre en conflit avec les autres. La règle est ci-dessous ; elle retire ce fichier des collisions.
  2. **Les fichiers à ajout seul (`.env.example`) : refusé.** La règle « aucun fichier commun dans une vague » reste entière, sans exception résolue à la main.
  3. **Le tri des anciennes PR : retenu, confié à aide-api.** 70 PR datent du 17/11 ou d'avant. Leur retard médian sur main est de 236 commits, et 9 PR ont plus de 600 commits de retard. Trois classes :
     - contenu déjà sur main : à fermer, avec la preuve ;
     - remplacée par une PR plus récente : à fermer, en citant laquelle ;
     - encore utile : à recaler sur main.
     Une PR dont le contenu ne se trouve nulle part ailleurs n'est fermée que sur décision du PO.

### Règle des leçons (décision de O, 24/11)

1. Une nouvelle leçon est un fichier `DOCS/engineering/lessons/LESSON-AAAA-NNN.md`, au format de LESSON-2026-096 (ex-084, renumérotée par #633) : un titre `# LESSON-AAAA-NNN — <résumé>`, puis Date, Catégorie, Statut et Liens, puis les rubriques de Contexte à Évolution de standard. `lessons-learned.md` n'est plus modifié en fin de fichier.
2. Le numéro est pris au moment de la mise à jour sur main : c'est le plus grand numéro présent dans `lessons-learned.md` et dans `lessons/`, plus un. Une PR ouverte qui ajoutait sa leçon au registre la déplace dans `lessons/` à cette mise à jour, et change de numéro si le sien est déjà pris.
3. Contrôle avant le push : `grep -rl "LESSON-AAAA-NNN —" DOCS/engineering/` ne renvoie que le nouveau fichier.

Un double numéro existe déjà sur main : LESSON-2026-084 désigne à la fois `lessons/LESSON-2026-084.md` (le contrôle suivi de « ; ») et une entrée du registre (« Rôle × page : /spaces… », ligne 986). #633 (brouillon) renumérote ce fichier en LESSON-2026-096 ; il devient alors le modèle de la règle 1. #633 ajoute aussi `scripts/check-lesson-ids.sh`, qui refuse un numéro défini deux fois. Q a vérifié que #633 et #629 (LESSON-2026-095) fusionnées ensemble passent ce contrôle, sans conflit. Règle diffusée par I à F, B, Q, aide-api et 6a le 24/11.
- **62 PR sont en conflit avec main** : 60 dans les vagues et 2 hors vagues (colonne « Conflit avec main »). Pour la vague 2, le relevé a été refait sur main eee2e904 ; pour les vagues suivantes, c'est encore le relevé d'aide-api. Dans chaque vague, fusionner d'abord les PR sans conflit ; les autres attendent que leur auteur ait résolu.

## Vague 2 : en cours (calcul sur main eee2e904)

- 66 PR, sans aucun fichier commun entre elles.
- **Premières à passer (accord de O le 24/11) :** #633, #629, puis #634. Chacune passe sur le verdict de son relecteur (Q pour #633, I pour #629, B pour #634), avec une CI verte sur main à jour. #635 (branchement du contrôle des leçons) contient #633 et passe après elle ; elle est en vague 5.
- **Le reste de la vague 2 attend la fin du tournage des vidéos.** Ces PR ont 245 commits de retard ou plus ; chaque mise à jour relance une CI, et F et B sont pris par les vidéos.
- **14 PR en conflit avec main**, relevé `git merge-tree` sur eee2e904 :

| PR | Recale | Retard | Fichiers en conflit |
|---|---|---|---|
| #189 | I | 650 | `DOCS/engineering/lessons-learned.md` : sa leçon passe en fichier sous `lessons/` à la mise à jour, avec le prochain numéro libre (règle des leçons) |
| #234 | F | 371 | `frontend/App.tsx` |
| #243 | Q | 626 | `frontend/e2e/fixtures/uat.fixture.ts` |
| #253 | Q | 257 | `.github/workflows/ci.yml` |
| #290 | F | 371 | `frontend/components/DocumentDetailModal.tsx`, `frontend/services/index.ts`, `frontend/services/resources/documents.api.ts` |
| #305 | F | 558 | `frontend/.eslintrc.json` |
| #351 | F | 257 | `frontend/components/Documents.tsx` |
| #359 | Q, décision de O le 24/11 (PR ouverte par le contre-testeur, relue par Q) | 495 | `frontend/components/LoginPage.tsx`, `frontend/playwright.unit.config.ts` |
| #439 | B | 380 | `frontend/components/Header.tsx` |
| #466 | aide-api | 252 | `frontend/components/WorkflowTasks.tsx` |
| #506 | aide-api | 257 | `frontend/e2e/specs/uat/auth-2fa.spec.ts` |
| #530 | F | 248 | `frontend/e2e/unit/notifications-hook.spec.ts`, `frontend/e2e/visual/notifications-socket.visual.ts`, `frontend/hooks/useNotifications.ts` |
| #555 | Q | 245 | `gestion-projet/recette/recette-manuelle-B-P4-P5-P7-P8-lots-2026-11-21.md` |
| #562 | B | 245 | `backend/app/services/notifications/listeners.py` |

« Recale » reprend la session déduite des passations, à confirmer avant de confier un recalage. #359 : O a confié son recalage à Q, après le tournage.

**Correctif V1.0 de l'aperçu PDF (F, sur `release/v1.0.0`, annoncé le 24/11) :** il touche `preview/strategies/PdfStrategy.tsx` et `workflow/DocumentThumbnail.tsx`. Aucune PR de la file V1.1 ne touche ces deux fichiers. Une seule touche le dossier `frontend/components/preview/` : #459 (F, vague 3, aperçu XLSX), sur `DocumentPreview.tsx`, `previewLimits.ts`, `XlsxStrategy.tsx`, `usePreviewBlob.ts` et `xlsxReader.ts`. Si le correctif modifie aussi `DocumentPreview.tsx` ou `usePreviewBlob.ts`, son report sur main entre en conflit avec #459. #632 (miniatures côté serveur) ne touche pas `DocumentThumbnail.tsx`.

## Vague 1 : fusionnée le 24/11 (main eee2e904)

- Ordre suivi : #623, #624, #625, puis #622 en dernier. Aucun fichier commun entre ces quatre PR.
- #622 passe en dernier parce qu'elle modifie `ci.yml` et `appfactory-impact.json`, donc les contrôles de toutes les PR suivantes. Fusionnée avant les trois autres, elle les forcerait à repasser leur CI sous les nouveaux contrôles.
- #622 ajoute aussi LESSON-2026-093 dans `lessons-learned.md`. C'est cohérent avec main, qui va jusqu'à 092. À sa mise à jour, elle suit la règle des leçons ci-dessus.
- Cinq PR sont déjà en conflit avec main sur `ci.yml` : 500, 496, 467, 389 et 253. #622 ne change pas leur cas.

## Empilements et doublons

- **PR empilées :** 54 (53 dans les vagues, plus #471 retenue). Elles sont listées dans la colonne « Dépend de ». Chacune est à recibler sur main avant la fusion de sa base. Aucune n'a une base disparue.
- **Paires signalées par O :**
  - #505 et #528 : même correctif. Les en-têtes portés par l'exception (`WWW-Authenticate` sur une 401, `Allow` sur une 405) sont gardés dans la réponse d'erreur. Le changement de `handlers.py` est le même dans les deux PR ; main ne l'a pas encore.
    - **Recommandation : garder #528, fermer #505 en citant #528.** Suivie par O le 24/11 : #505 est fermée, sa branche est conservée.
    - #528 prouve le correctif à travers l'application réelle : une 401 sur `/users/me`, une 405 sur `/health`. #505 ne teste que la fonction du gestionnaire.
    - #528 couvre aussi `Retry-After` sur une 429. Elle est plus récente (227 commits de retard au lieu de 236), et sa description est en français.
    - Aucune des deux n'est en conflit avec main.
  - #530 et #554 : #554 est empilée sur #530. Ce n'est pas un doublon : #530 passe d'abord, #554 ensuite.
  - #466 et #508 : #508 est empilée sur #466. Même cas : #466 passe d'abord, #508 ensuite.
- **Doublons repérés en plus :**
  - #240 et #400 : même ticket #167, mêmes deux fichiers (`SpacesPage.tsx` et `spaces-keyboard.spec.ts`). Le ticket propose deux pistes ; chaque PR en suit une.
    - **Recommandation : garder #240, fermer #400 en citant #240.** Suivie par O le 24/11 : #400 est fermée, sa branche est conservée.
    - #240 retire l'`aria-label` de la ligne : au focus, le lecteur d'écran annonce toutes les cellules. C'est exactement le constat du ticket. #400 nomme la ligne par son seul titre (`aria-labelledby`) : au focus, les colonnes restent tues.
    - #240 masque aussi les noms d'icônes des boutons de vue (`aria-hidden`). Son test vérifie que le nom de la ligne contient le titre, la taille et la date.
    - Réserve : #240 a 605 commits de retard. Elle n'est pas en conflit avec main, mais sa CI est à refaire après mise à jour.
  - #370 et #404 : **ce n'est pas un doublon.**
    - #404 contient #370 et #372 : leurs branches sont fusionnées dans la sienne, sa description le dit. Son apport propre tient en 4 fichiers : la route `POST /documents/{id}/ocr/retry`, le champ `can_update` et leurs tests.
    - **Recommandation : garder les trois, dans l'ordre #372, #370, #404.** Validée par O le 24/11. C'est déjà l'ordre des vagues : 13, 21 et 24.
    - Après la fusion de #370, #404 est mise à jour depuis main, et son diff se réduit à ses 4 fichiers.
    - #404 est la seule des trois en conflit avec main, sur `documents.py`.
- **Contenu déjà sur main :** #603, ce qui confirme qu'elle est à fermer.

## Décisions attendues du PO

- **#331, #469, #169** : hors vagues jusqu'à la décision du PO.
- **#471** : hors vagues jusqu'à la décision du PO. Si elle est retenue, elle passe après sa base #155, qui est en vague 5.

## Vagues

Colonnes : session probable ; base de la PR ; PR dont elle dépend ; recibler sur main avant la fusion de la base ; fichiers en conflit avec main (vague 2 : relevé sur eee2e904 ; suivantes : relevé d'aide-api) ; état.

### Vague 2 (66 PR)

| PR | Session | Base | Dépend de | Recibler | Conflit avec main | État | Titre |
|---|---|---|---|---|---|---|---|
| #147 | B | main | - | non | - | - | feat(health): post-rc1-L1 sonde de disponibilité /health/ready |
| #162 | F | main | - | non | - | - | post-rc1-L8 qualité documentaire (indicateurs et listes) |
| #166 | I | main | - | non | - | - | docs(innovateur): carnet de la suite, protocole de charge 100k et lot L11+ |
| #168 | Q | main | - | non | - | - | test(e2e): passe post-rc1 L2 — cycle de vie de la corbeille |
| #179 | B | main | - | non | - | - | feat(documents): annuler un déplacement par le même PATCH, reclassement audité |
| #189 | I | main | - | non | `lessons-learned.md` | ajoute au registre lessons-learned.md ; sa leçon passe en fichier sous lessons/ à la mise à jour (règle de O du 24/11) | docs(lessons): LESSON-2026-038, attribut ORM lu après un rollback (MissingGreenlet) |
| #234 | F | main | - | non | `App.tsx` | - | feat(ui): read feature switches from GET /config/features |
| #235 | B | main | - | non | - | - | feat(authz): additive, idempotent CSV to SQL policy sync |
| #237 | B | main | - | non | - | - | fix(users): answer 422, not 500, to a null or unknown role on update |
| #240 | F/Q | main | - | non | - | - | fix(spaces): screen readers read every cell of the details view rows |
| #243 | Q | main | - | non | `uat.fixture.ts` | - | test(e2e): drop the unused workflowSteps helper from the UAT fixture |
| #245 | Q | main | - | non | - | - | feat(frontend): configure the hosts accepted by the Vite server |
| #248 | B | main | - | non | - | - | feat(deploy): docker-compose.vps.yml, pile réduite pour le VPS, accès VPN seulement |
| #253 | Q | main | - | non | `ci.yml` | - | ci(scripts): run the tag_preflight.sh test and bash -n in CI |
| #282 | B | main | - | non | - | - | fix(analytics): volumes de stockage envoyés en nombres JSON |
| #290 | F | main | - | non | `DocumentDetailModal.tsx`, `index.ts`, `documents.api.ts` | - | feat(front): recognized text in the document detail |
| #305 | F | main | - | non | `.eslintrc.json` | - | build(frontend): étape ESLint 9 vers 10 — config flat avec eslint-config-airbnb-extended (#30) |
| #309 | F | main | - | non | - | - | fix(front): libellés FR du reclassement et de la modification dans la frise de revue |
| #312 | B | main | - | non | - | - | chore(scripts): garde d'espace disque avant une charge lourde |
| #329 | B | main | - | non | - | - | feat(analytics): GET /analytics/trends (item 10, V1.2) |
| #342 | F | main | - | non | - | - | Brouillon V1.1 : hors file de fusion avant le tag v1.0.0 — Échap et confirmation (liste des agents) |
| #347 | O | main | - | non | - | - | feat(ui): cartes du tableau de bord cliquables et lien de l'audit vers la fiche |
| #351 | F | main | - | non | `Documents.tsx` | - | feat(documents): conserver le filtre de catégorie dans l'URL |
| #353 | F | main | - | non | - | - | test(documents): propriétaire distinct de l'assigné, assertion de corbeille rétablie |
| #359 | Q | main | - | non | `LoginPage.tsx`, `playwright.unit.config.ts` | - | feat(auth): reconnexion plus rapide avec mémorisation institution/matricule et focus mot de passe |
| #366 | F | main | - | non | - | - | fix(rules): afficher les erreurs de chargement du simulateur via le bus global |
| #367 | I | main | - | non | - | - | feat(rules): garder l'onglet actif dans l'URL (/rules?tab=) |
| #373 | F | main | - | non | - | - | fix(ingestion): messages d'erreur lisibles avec infobulle technique |
| #377 | B/Q | main | - | non | - | - | feat(classification): simuler une règle inactive avant son activation |
| #384 | B | main | - | non | - | - | fix(ocr): moteur réellement utilisé enregistré pour les PDF |
| #385 | Q | main | - | non | - | - | chore(ocr): bancs de mesure OCR (V1.1, hors file) |
| #395 | Q | main | - | non | - | - | feat(workflow): add quick reject reason chips to RejectReasonDialog |
| #417 | F | main | - | non | - | - | fix(upload): un seul message d'erreur au dépôt sans réseau |
| #419 | B | main | - | non | - | - | feat(ops): idempotent command creating the first platform administrator |
| #431 | Q | main | - | non | - | - | feat(ux): collapse the simulator file format chips by default |
| #439 | B | main | - | non | `Header.tsx` | - | fix(header): search all documents from a page-local filter (L14-2) |
| #443 | F | main | - | non | - | - | chore(frontend): remove the unused NeedsReviewInbox page |
| #451 | aide-api | main | - | non | - | - | perf(tests): build the test schema once per session, truncate between tests |
| #466 | aide-api | main | - | non | `WorkflowTasks.tsx` | - | feat(tasks): show who sent each task and when (L12-3) |
| #478 | aide-api | main | - | non | - | - | chore(deps): move to starlette 1.10 with fastapi 0.165 and pydantic 2.9 |
| #488 | B | main | - | non | - | - | feat(seed): third DAF agent in the demo data, added once to seeded databases |
| #501 | I | main | - | non | - | - | feat(ops): read-only diagnostic of why a compose stack stopped |
| #506 | aide-api | main | - | non | `auth-2fa.spec.ts` | - | test(e2e): demo passwords come from the auth fixture |
| #510 | I | main | - | non | - | - | docs(lessons): LESSON-2026-080, two test chains on one fixed subnet without a lock |
| #511 | F/Q | main | - | non | - | - | fix(ui): ConfirmationModal takes, keeps and returns keyboard focus |
| #518 | aide-api | main | - | non | - | - | test(audit): find written audit actions with an AST scan |
| #522 | I | main | - | non | - | - | docs(innovateur): multi-version lab instruction (Windows 7 to 11) |
| #528 | B | main | - | non | - | - | fix(errors): keep HTTPException headers in Problem Details responses |
| #530 | F | main | - | non | `notifications-hook.spec.ts`, `notifications-socket.visual.ts`, `useNotifications.ts` | - | fix(notifications): absolute WebSocket URL when the API base is relative |
| #533 | I | main | - | non | - | - | docs(innovateur): instruction de l'allègement des images backend |
| #555 | Q | main | - | non | `recette-manuelle-B-P4-P5-P7-P8-lots-2026-11-21.md` | - | docs(recette): manual acceptance reports and evidence, 20-21 November |
| #560 | I | main | - | non | - | - | docs(innovateur): announced update with countdown, without losing work in progress |
| #562 | B | main | - | non | `listeners.py` | - | fix(notifications): say the document is validated, without "workflow" |
| #573 | I | main | - | non | - | - | docs(innovateur): reports « en cours » figure and a separate « À ranger » |
| #577 | I | main | - | non | - | - | docs(demo): homepage video scenarios and PO decisions of 23/11 |
| #582 | I | main | - | non | - | - | docs(innovateur): faster CI and merges without the e2e waiver |
| #584 | B | main | - | non | - | - | fix(workflow): close unassigned steps when a circuit is returned or rejected |
| #592 | F | main | - | non | - | - | fix(a11y): infobulle lue avec son bouton, « Générer un rapport » en fenêtre nommée (V1.1) |
| #593 | B | main | - | non | - | - | docs(release): plan de report de release/v1.0.0 dans main |
| #601 | B | main | - | non | - | - | feat(reports): open reviews counter for the auditor |
| #604 | B | main | - | non | - | - | fix(reviews): a reopened review leaves out a deactivated domain or activity |
| #611 | B | main | - | non | - | - | fix(workflows): leave trashed documents out of /workflows/stats |
| #628 | I | main | - | non | - | - | docs(innovateur): ordre de sortie des brouillons V1.1 par vagues |
| #629 | Q | main | - | non | - | - | docs(lessons): LESSON-2026-095, defect claimed from code older than the measured stack |
| #633 | I | main | - | non | - | - | docs(lessons): renuméroter la leçon 084 du dossier en 096 et refuser un numéro défini deux fois |
| #634 | Q | main | - | non | - | - | fix(scripts): measure_counters counts toReview as open reviews without a document |

### Vague 3 (26 PR)

| PR | Session | Base | Dépend de | Recibler | Conflit avec main | État | Titre |
|---|---|---|---|---|---|---|---|
| #153 | B/Q | main | - | non | `workflows.py` | - | post-rc1-L3 : file de validation unifiée (GET /workflows/inbox) |
| #182 | Q | main | - | non | - | - | test(e2e): passe post-rc1 L4 — annuler une suppression ou un déplacement (#151) |
| #224 | Q | main | - | non | - | - | feat(config): GET /config/features, the switches the client reads (#214) |
| #266 | B | main | - | non | - | ajoute au registre lessons-learned.md | fix(org-units): climb the unit tree on parent_id, not on org_unit_closure (#201) |
| #267 | B | `feat/post-rc1-vps-compose` | #248 | oui | - | - | fix(deploy): en-têtes de sécurité sur le proxy du VPS (#252) |
| #285 | B | main | - | non | - | - | feat(users): my team, own chain and direct reports (#277) |
| #297 | F | main | - | non | `users.api.ts`, `authStore.ts` | - | feat(users): reporting chain, my team page and profile refresh (#277) |
| #306 | F | `chore/30-eslint-10` | #305 | oui | - | - | build(frontend): TypeScript 6.0, étape vers 7 (#29) |
| #318 | F | main | - | non | `index.html` | - | feat(frontend): application installable (V1.2, élément 21) |
| #338 | Q | main | - | non | `DocumentDetailModal.tsx` | - | feat(ui): aperçu intégré dans la fiche document |
| #354 | F | main | - | non | `UploadDocumentModal.tsx` | - | feat(upload): remember last category/mode and add 'Déposer un autre' action |
| #386 | B | `feat/v11-381-pdf-engine` | #384 | oui | - | - | fix(ocr): pages scannées d'un PDF mixte lues |
| #398 | Q | main | - | non | - | - | feat(rules): add include_inactive option and inactive rule badge to simulator |
| #416 | F | main | - | non | `WorkflowTasks.tsx`, `validation-cycle.spec.ts` | - | feat(tasks): libellés d'attente sur Valider et Rejeter pendant l'envoi |
| #424 | Q | main | - | non | - | - | feat(audit): paginate the activity log |
| #459 | F | main | - | non | - | - | feat(preview): lighter Excel preview and download progress for large files (Lot 11, points 4-5) |
| #467 | I | main | - | non | `ci.yml` | - | ci(lessons): refuse new lessons in the frozen lessons-learned register |
| #473 | aide-api | main | - | non | - | - | feat(load): volume test harness for item 8 (100 000 text PDF) |
| #481 | aide-api | main | - | non | - | - | chore(deps): move the backend to Python 3.13 |
| #504 | I | `feat/v12-analytics-trends` | #329 | oui | - | - | feat(analytics): weekly series of the visas I gave on colleagues' documents |
| #532 | B | main | - | non | - | - | fix(api): expose Content-Disposition to cross-origin clients |
| #534 | B | main | - | non | - | - | chore(docker): label test and e2e resources with their purpose |
| #540 | Q | main | - | non | - | - | test(e2e): legacy engine harness for LMV-1 (Chromium 109/107, Firefox 115) |
| #541 | F | main | - | non | - | - | feat(frontend): institutional landing page at the site root |
| #554 | I | `fix/ws-absolute-url` | #530 | oui | - | - | feat(notifications): jeton du WebSocket en sous-protocole, hors de l'adresse (V1.1) |
| #606 | F | `feat/reports-open-reviews-counter` | #601 | oui | - | - | feat(reports): pending decisions badge reads signals.open_reviews (#602) |

### Vague 4 (14 PR)

| PR | Session | Base | Dépend de | Recibler | Conflit avec main | État | Titre |
|---|---|---|---|---|---|---|---|
| #154 | B | main | - | non | - | - | post-rc1-L4 : canal d'envoi du code de vérification (port + e-mail) et renvoi du code |
| #241 | B | main | - | non | `lessons-learned.md`, `workflow_service.py` | ajoute au registre lessons-learned.md | fix(authz): bound unit_admin reviews and workflows to its unit tree |
| #298 | F | main | - | non | `ValidationHub.tsx` | - | feat(manager): service tiles on the manager home and read-only template detail (#278) |
| #301 | F | main | - | non | - | - | feat(explorer): Suppr moves the focused document to the trash (#151) |
| #333 | F | `feat/277-my-team` | #297 | oui | - | - | feat(team): Mon équipe au-delà des N-1, niveaux dépliables (V1.2, élément 11) |
| #371 | F/I | main | - | non | `Documents.tsx` | - | feat(documents): message liste vide contextualisé au périmètre |
| #387 | B | `feat/v11-380-pdf-mixed` | #386 | oui | - | - | fix(ocr): pages d'un PDF rendues une à une |
| #391 | Q | main | - | non | `DocumentDetailModal.tsx`, `document-detail.page.ts` | - | feat(preview): embed DocumentPreview in DocumentDetailModal info tab |
| #428 | F/Q | main | - | non | - | - | feat(build): hide login demo profiles by default in the production frontend image |
| #437 | B | main | - | non | `App.tsx` | - | feat(ui): guard the /audit route like the API does (L13-5) |
| #493 | F | main | - | non | `trash-rules.spec.ts`, `trashRules.ts` | - | feat(trash): warn when a restored document has an active identical twin |
| #495 | B | main | - | non | - | - | test: TRUNCATE between tests instead of drop/create (V1.1, after UAT) |
| #500 | I | main | - | non | `ci.yml` | - | feat(lab): Windows regional-office workstation (W2) with KVM prerequisite and degradable link |
| #512 | F | main | - | non | `WorkflowTasks.tsx` | - | feat(tasks): approve several tasks at once from Tâches & Suivi |

### Vague 5 (10 PR)

| PR | Session | Base | Dépend de | Recibler | Conflit avec main | État | Titre |
|---|---|---|---|---|---|---|---|
| #155 | B | main | - | non | - | - | post-rc1-L6 : notifications en temps réel sur plusieurs instances |
| #184 | Q | main | - | non | - | - | feat(explorer): undo last trash or move from the explorer (#151) |
| #296 | F | main | - | non | `Documents.tsx`, `documents.api.ts` | ajoute au registre lessons-learned.md | fix(front): clear message when a document link is missing or out of scope (#263 follow-up) |
| #343 | I | `feat/post-rc1-277-my-team` | #285 | oui | - | - | feat(users, org-units): hierarchy tree and org chart staff (V1.2, items 11 and 12) |
| #357 | F | main | - | non | `DraftWorkspace.tsx` | - | feat(dashboards): tendances sur 12 semaines (item 10) |
| #399 | B | main | - | non | - | - | feat(analytics): pending and completed step counts on the manager dashboard |
| #508 | F | `feat/v11-l12-3-task-submitter` | #466 | oui | - | - | feat(ux): show who sent each task on the manager validation hub |
| #585 | B/Q | main | - | non | - | - | fix(workflow): a step without assignee waits for assignment, never current |
| #605 | F | main | - | non | - | - | fix(authz): guard /classification-reviews by permission (#599) |
| #635 | I | main | - | non | - | contient #633 : passe après | ci: run the lesson number check in pre-commit and CI (after #633) |

### Vague 6 (6 PR)

| PR | Session | Base | Dépend de | Recibler | Conflit avec main | État | Titre |
|---|---|---|---|---|---|---|---|
| #165 | B | main | - | non | `documents.py` | ajoute au registre lessons-learned.md | post-rc1-L7 favoris, récents, partagés (/me) |
| #227 | B | main | - | non | - | - | feat(users): audit every PATCH /users change as user_updated |
| #302 | F | `feat/151-explorer-delete-key` | #301 | oui | - | - | feat(explorer): F2 renames the focused document (#151) |
| #362 | I | main | - | non | `DocumentDetailModal.tsx`, `WorkflowTasks.tsx`, `ViewDocumentButton.tsx`, `DraftWorkspace.tsx`, `ValidationHub.tsx` | - | feat(ux): réduire les tâches répétitives du quotidien (Lot 4) |
| #396 | Q | main | - | non | `Documents.tsx`, `document-detail.page.ts` | - | feat(documents): add quick download on cards and reset filters button |
| #595 | Q | `fix/workflow-cancel-unassigned-steps` | #584 | oui | - | - | fix(workflows): une étape en attente d'affectation garde le circuit actif |

### Vague 7 (7 PR)

| PR | Session | Base | Dépend de | Recibler | Conflit avec main | État | Titre |
|---|---|---|---|---|---|---|---|
| #170 | Q | main | - | non | `workflows.py` | - | test(e2e): passe post-rc1 L3 — file de validation, réglage activé et désactivé |
| #186 | Q | main | - | non | - | - | post-rc1-L14 : reprise d'un import de dossier interrompu |
| #205 | Q | `feat/post-rc1-l7-my-documents` | #165 | oui | - | ajoute au registre lessons-learned.md | post-rc1 #165 UI : favoris, récents, partagés |
| #294 | F | main | - | non | - | - | feat(authz): grille des droits en lecture pour l'admin d'organisation, audit des changements (#280) |
| #304 | F | main | - | non | - | - | feat(explorer): drop a document on a folder to open Classer with that service (#299) |
| #392 | Q | main | - | non | `UploadDocumentModal.tsx` | - | feat(upload): add Envoyer et deposer un autre series workflow |
| #494 | F | main | - | non | `trashRules.ts` | - | feat(trash): platform admin can purge an institution's trash |

### Vague 8 (5 PR)

| PR | Session | Base | Dépend de | Recibler | Conflit avec main | État | Titre |
|---|---|---|---|---|---|---|---|
| #172 | B/Q | main | - | non | - | - | test(e2e): passe post-rc1 L4 — renvoi du code et délai d'attente |
| #281 | B | main | - | non | - | - | feat(api): déprécier GET /documents/tree au profit de /spaces/tree |
| #320 | F | `feat/299-drag-to-classify` | #304 | oui | - | - | feat(explorer): fichiers glissés depuis Windows sur un dossier (V1.2, élément 20) |
| #335 | I | main | - | non | `lessons-learned.md` | ajoute au registre lessons-learned.md | fix(scripts): générateur d'export de test sans faux fichiers silencieux |
| #453 | F | main | - | non | `App.tsx`, `Sidebar.tsx`, `WorkflowTasks.tsx` | - | feat(delegations): absence replacement screen, on-behalf badges in tasks and audit log (L4) |

### Vague 9 (4 PR)

| PR | Session | Base | Dépend de | Recibler | Conflit avec main | État | Titre |
|---|---|---|---|---|---|---|---|
| #180 | B | main | - | non | - | ajoute au registre lessons-learned.md | feat(reports): rapports officiels programmés (L9, tranche 1) |
| #283 | B | main | - | non | `document.py` | - | feat(documents): lock and trash fields in DocumentRead (#274, #181) |
| #355 | F | main | - | non | `DocumentDetailModal.tsx`, `playwright.unit.config.ts`, `client.ts`, `index.ts`, `documents.api.ts` | - | feat(front): statut « Lecture en échec » et relance de la lecture (brouillon) |
| #507 | F | main | - | non | `WorkflowTasks.tsx`, `DraftWorkspace.tsx`, `ValidationHub.tsx` | - | feat(ux): green confirmation after upload, submission and workflow decision |

### Vague 10 (5 PR)

| PR | Session | Base | Dépend de | Recibler | Conflit avec main | État | Titre |
|---|---|---|---|---|---|---|---|
| #183 | B | main | - | non | - | ajoute au registre lessons-learned.md | feat(analytics): alertes sur les indicateurs de qualité (L9 tranche 2, post-rc1) |
| #209 | F | `feat/post-rc1-l9-scheduled-reports` | #180 | oui | - | - | feat(front): official report copy screen (issue, register, reprint, schedules) |
| #330 | I | main | - | non | `playwright.unit.config.ts`, `SpacesPage.tsx` | - | feat(explorer): sortable details view with server-side whitelist sort |
| #440 | F | main | - | non | `Documents.tsx` | - | feat(documents): "to fix" status filter for rejected and returned documents (L12-2) |
| #509 | F | `feat/v11-success-notices` | #507 | oui | - | - | feat(upload): drop several files at once |

### Vague 11 (6 PR)

| PR | Session | Base | Dépend de | Recibler | Conflit avec main | État | Titre |
|---|---|---|---|---|---|---|---|
| #190 | F | main | - | non | `workflows.py`, `WorkflowTasks.tsx`, `ValidationHub.tsx`, `workflows.api.ts` | - | feat(front): file de validation unifiée à onglets (#153) |
| #197 | B | main | - | non | - | - | feat(reports): official report as PDF (L5) |
| #284 | B | main | - | non | - | - | feat(ocr): failed state and low_confidence on GET /documents/{id}/ocr (#276) |
| #407 | B | main | - | non | `DocumentDetailModal.tsx` | - | feat(spaces): archiver depuis l'aperçu de l'explorateur (écart 9) |
| #433 | I | main | - | non | `lessons-learned.md` | ajoute au registre lessons-learned.md | chore(tooling): pilot scripts, passation append script, forbidden-words hook |
| #513 | F | `feat/v11-success-notices` | #507 | oui | - | - | feat(ux): submit a draft from Mes Documents, last validator preselected |

### Vague 12 (8 PR)

| PR | Session | Base | Dépend de | Recibler | Conflit avec main | État | Titre |
|---|---|---|---|---|---|---|---|
| #192 | B | main | - | non | `backend.yml` | ajoute au registre lessons-learned.md | feat(backup): sauvegarde planifiée nocturne, rétention et alerte (lot 13) |
| #194 | F | `feat/post-rc1-l9-quality-alerts` | #183 | oui | - | - | feat(front): onglet Qualité des rapports et alertes de qualité (#162) |
| #311 | B | `feat/post-rc1-276-ocr-failed` | #284 | oui | - | - | test(e2e): seed one failed and one low-confidence OCR reading (#284) |
| #332 | Q | main | - | non | - | - | feat(documents): deprecate GET /documents/tree in favour of /spaces/tree |
| #344 | B | main | - | non | - | - | Brouillon V1.1 : hors file de fusion avant le tag v1.0.0 |
| #475 | I | `docs/outils-pilotage` | #433 | oui | - | - | chore(pre-commit): run the hooks in a container |
| #484 | I | main | - | non | - | - | fix(a11y): readable text and status badges on documents and validation (lot 8, point 4) |
| #523 | F | main | - | non | `SpacesPage.tsx` | - | feat(frontend): support older browsers (Windows 7 machines) |

### Vague 13 (5 PR)

| PR | Session | Base | Dépend de | Recibler | Conflit avec main | État | Titre |
|---|---|---|---|---|---|---|---|
| #193 | B | main | - | non | - | - | feat(auth): application d'authentification (TOTP), obligatoire pour les administrateurs, DEC-2026-004 (d) (L4) |
| #293 | F | `feat/post-rc1-274-lock-fields` | #283 | oui | - | - | feat(front): document reservation in the detail header (#274) |
| #372 | B | main | - | non | - | contenue dans #404 : passe avant | feat(documents): état OCR exposé en lecture seule (liste et fiche) |
| #520 | I | main | - | non | - | ajoute au registre lessons-learned.md | docs(lessons): one file per lesson, freeze the shared register (DEC-2026-009) |
| #524 | F | `feat/v11-legacy-browsers` | #523 | oui | - | - | feat(frontend): fail lint on APIs newer than the browser floor |

### Vague 14 (3 PR)

| PR | Session | Base | Dépend de | Recibler | Conflit avec main | État | Titre |
|---|---|---|---|---|---|---|---|
| #212 | B | main | - | non | - | ajoute au registre lessons-learned.md | feat(config): production refuses to start on a public key or without a login-code channel |
| #219 | F | `feat/post-rc1-l4-totp` | #193 | oui | - | - | feat(front): authenticator app screens for administrators (#193) |
| #388 | B | main | - | non | `documents.py` | - | feat(documents): filtre par catégorie sur la liste |

### Vague 15 (3 PR)

| PR | Session | Base | Dépend de | Recibler | Conflit avec main | État | Titre |
|---|---|---|---|---|---|---|---|
| #222 | B | main | - | non | - | - | fix(users,usage): close the three B6 findings (#216) |
| #262 | B | `feat/post-rc1-l4-undo` | #179 | oui | - | ajoute au registre lessons-learned.md | fix(audit): audit PATCH /documents changes as document_updated (#250) |
| #295 | F | `feat/274-lock-screen` | #293 | oui | - | - | feat(front): new file version from the document history (#275) |

### Vague 16 (5 PR)

| PR | Session | Base | Dépend de | Recibler | Conflit avec main | État | Titre |
|---|---|---|---|---|---|---|---|
| #238 | B | `feat/v11-232-authz-sql-sync` | #235 | oui | - | ajoute au registre lessons-learned.md | fix(authz): write policy rules row by row, never rewrite the table |
| #310 | aide-api | `fix/post-rc1-250-patch-audit` | #262 | oui | - | - | test(e2e): libellés FR du renommage et du reclassement au journal (#262, #179) |
| #313 | F | `feat/275-new-version` | #295 | oui | - | - | feat(documents): comparer deux versions (V1.2, élément 8) |
| #394 | Q | main | - | non | - | - | feat(users): admin unlock of a locked account (#135) |
| #426 | aide-api | main | - | non | - | - | feat(search): GET /documents?q= also matches the OCR text |

### Vague 17 (2 PR)

| PR | Session | Base | Dépend de | Recibler | Conflit avec main | État | Titre |
|---|---|---|---|---|---|---|---|
| #268 | B | `feat/post-rc1-vps-compose` | #248 | oui | - | ajoute au registre lessons-learned.md | ci: gate compose config et nginx -t pour la surcouche VPS (#251) |
| #503 | I | `feat/v11-236-authz-unit-writes` | #238 | oui | - | - | ci(e2e): run the E2E stack on the SQL rights store, like docker-compose.yml |

### Vague 18 (1 PR)

| PR | Session | Base | Dépend de | Recibler | Conflit avec main | État | Titre |
|---|---|---|---|---|---|---|---|
| #303 | F | `feat/post-rc1-280-rights-grid` | #294 | oui | - | ajoute au registre lessons-learned.md | feat(authz): rights grid by role and action (#280, lot 8b front) |

### Vague 19 (1 PR)

| PR | Session | Base | Dépend de | Recibler | Conflit avec main | État | Titre |
|---|---|---|---|---|---|---|---|
| #322 | F | `feat/278-manager-dashboard` | #298 | oui | - | ajoute au registre lessons-learned.md | feat(dashboard): composant de tendance réutilisable (V1.2, élément 10, socle) |

### Vague 20 (3 PR)

| PR | Session | Base | Dépend de | Recibler | Conflit avec main | État | Titre |
|---|---|---|---|---|---|---|---|
| #352 | F | `feat/280-rights-grid-ui` | #303 | oui | - | - | feat(front): périmètre réglable par rôle (brouillon) |
| #361 | F | main | - | non | `documents.api.ts` | ajoute au registre lessons-learned.md | Brouillon V1.1 : périmètre unit_admin côté interface (404 attendus, boutons masqués) |
| #383 | B/Q | main | - | non | - | - | feat(audit): plafond configurable de l'export CSV du journal |

### Vague 21 (4 PR)

| PR | Session | Base | Dépend de | Recibler | Conflit avec main | État | Titre |
|---|---|---|---|---|---|---|---|
| #370 | B | main | - | non | - | ajoute au registre lessons-learned.md ; contenue dans #404 : passe avant | feat(ocr): tâche OCR acquittée après coup, nouvelle tentative bornée, balayage des documents sans texte |
| #405 | F | `feat/v11-135-unlock-account` | #394 | oui | - | - | feat(users): bouton Débloquer dans la fiche agent |
| #435 | aide-api | main | - | non | - | - | feat(audit): export accepts several actors |
| #444 | B | main | - | non | - | - | feat(workflow): show who holds a document under review and at which step (L12-7) |

### Vague 22 (5 PR)

| PR | Session | Base | Dépend de | Recibler | Conflit avec main | État | Titre |
|---|---|---|---|---|---|---|---|
| #389 | I | main | - | non | `ci.yml` | - | ci(config): parité réglages / compose / .env.example (leçon 065) |
| #436 | aide-api/I | main | - | non | `lessons-learned.md` | ajoute au registre lessons-learned.md | feat(search): recherche insensible aux accents (french_unaccent) |
| #447 | I | main | - | non | - | - | fix(config): refuse placeholder or short SECRET_KEY in production |
| #449 | B | `feat/v11-audit-export-actors` | #435 | oui | - | - | feat(audit): let every user list their own recent actions |
| #514 | F | main | - | non | `Documents.tsx`, `LocalLibraryPage.tsx` | - | fix(ui): replace technical jargon with plain French in user-facing texts |

### Vague 23 (4 PR)

| PR | Session | Base | Dépend de | Recibler | Conflit avec main | État | Titre |
|---|---|---|---|---|---|---|---|
| #403 | F | `ci/v11-parite-config` | #389 | oui | - | - | fix(ux): suites du lot 5 (droits, plafonds, erreurs) |
| #434 | B | main | - | non | - | - | fix(auth): refresh checks blacklist, account state and current role (#414) |
| #458 | aide-api | main | - | non | `import_execution_service.py` | - | feat(ocr): read the text of Word and Excel files at upload |
| #526 | B | main | - | non | - | - | feat(ingestion): sources de collecte par tenant (F-NEXT-01) |

### Vague 24 (3 PR)

| PR | Session | Base | Dépend de | Recibler | Conflit avec main | État | Titre |
|---|---|---|---|---|---|---|---|
| #404 | I | main | - | non | `documents.py` | ajoute au registre lessons-learned.md ; contient #370 et #372 : à mettre à jour depuis main après leur fusion | feat(documents): retry a failed text reading (#355 backend) |
| #455 | B | main | - | non | - | - | feat(home): documents to fix banner and own visa tile (L13-2) |
| #468 | aide-api | `feat/v11-audit-export-actors` | #435 | oui | - | - | feat(audit): official journal PDF with SHA-256 fingerprints (L7-2) |

### Vague 25 (3 PR)

| PR | Session | Base | Dépend de | Recibler | Conflit avec main | État | Titre |
|---|---|---|---|---|---|---|---|
| #445 | B | main | - | non | `lessons-learned.md`, `listeners.py` | ajoute au registre lessons-learned.md | feat(delegations): délégation pendant une absence — serveur (L4, DEC-2026-007) |
| #486 | Q | main | - | non | - | - | fix(nginx): re-résoudre api et frontend après un changement d'adresse (V1.1) |
| #529 | F | `feat/v11-ingestion-sources` | #526 | oui | - | - | feat(ingestion): admin screen for collection sources |

### Vague 26 (2 PR)

| PR | Session | Base | Dépend de | Recibler | Conflit avec main | État | Titre |
|---|---|---|---|---|---|---|---|
| #446 | I | `feat/v11-task-busy-labels` | #416 | oui | - | ajoute au registre lessons-learned.md | feat(a11y): visible keyboard focus and announced errors on login and tasks (lot 8, point 4) |
| #457 | B | `feat/v11-api-delegation` | #445 | oui | - | - | perf(search): trigram indexes for « contains » search on documents |

### Vague 27 (2 PR)

| PR | Session | Base | Dépend de | Recibler | Conflit avec main | État | Titre |
|---|---|---|---|---|---|---|---|
| #448 | F | `feat/v11-audit-route-guard` | #437 | oui | - | ajoute au registre lessons-learned.md | feat(guard): restrict /reports to profiles that have reports |
| #463 | aide-api | `feat/v11-api-trigram` | #457 | oui | - | - | fix(search): stable offset pages when results tie on the sort key |

### Vague 28 (1 PR)

| PR | Session | Base | Dépend de | Recibler | Conflit avec main | État | Titre |
|---|---|---|---|---|---|---|---|
| #454 | F/I | `feat/v11-reports-route-guard` | #448 | oui | - | ajoute au registre lessons-learned.md | feat(menu): show Reports in the menu for every profile allowed on /reports |

### Vague 29 (3 PR)

| PR | Session | Base | Dépend de | Recibler | Conflit avec main | État | Titre |
|---|---|---|---|---|---|---|---|
| #456 | I | `feat/v11-api-delegation` | #445 | oui | - | ajoute au registre lessons-learned.md | feat(workflows): L12-5 réassigner une étape en cours |
| #476 | aide-api | main | - | non | - | - | feat(documents): show the total and load the next page in the document list |
| #516 | F | main | - | non | - | - | feat(frontend): extra dev-server host names from FRONTEND_ALLOWED_HOSTS |

### Vague 30 (1 PR)

| PR | Session | Base | Dépend de | Recibler | Conflit avec main | État | Titre |
|---|---|---|---|---|---|---|---|
| #462 | F | `feat/post-rc1-undo-ui` | #184 | oui | - | ajoute au registre lessons-learned.md | feat(front): multi-select in the explorer with grouped trash and undo |

### Vague 31 (2 PR)

| PR | Session | Base | Dépend de | Recibler | Conflit avec main | État | Titre |
|---|---|---|---|---|---|---|---|
| #465 | Q/aide-api | main | - | non | `documents.py` | - | feat(documents): filter the list by creation day and by author (L7-3) |
| #553 | I | main | - | non | - | - | feat(public): demo request form and landing page (V1.1, draft) |

### Vague 32 (2 PR)

| PR | Session | Base | Dépend de | Recibler | Conflit avec main | État | Titre |
|---|---|---|---|---|---|---|---|
| #487 | B | main | - | non | - | - | feat(trash): restore names an identical active document without refusing |
| #556 | B | main | - | non | - | - | feat(notifications): WebSocket authenticated by the ged.bearer subprotocol, Origin checked (V1.1) |

### Vague 33 (1 PR)

| PR | Session | Base | Dépend de | Recibler | Conflit avec main | État | Titre |
|---|---|---|---|---|---|---|---|
| #525 | B | main | - | non | - | - | feat(documents): lien « Ouvrir » court (request-access + stream) |

### Vague 34 (3 PR)

| PR | Session | Base | Dépend de | Recibler | Conflit avec main | État | Titre |
|---|---|---|---|---|---|---|---|
| #527 | F | `feat/v11-document-signed-url` | #525 | oui | - | - | feat(documents): "Open" button through a short-lived signed link (F-NEXT-02) |
| #558 | F | main | - | non | `index.html` | - | feat(frontend): image d'aperçu de lien et réglage VITE_PUBLIC_URL (V1.1) |
| #608 | B | main | - | non | `documents.py` | - | feat(classification): stable error codes on classification refusals |

### Vague 35 (1 PR)

| PR | Session | Base | Dépend de | Recibler | Conflit avec main | État | Titre |
|---|---|---|---|---|---|---|---|
| #632 | B | main | - | non | - | - | feat(documents): thumbnail route for the task cards |

### Vague 36 (1 PR)

| PR | Session | Base | Dépend de | Recibler | Conflit avec main | État | Titre |
|---|---|---|---|---|---|---|---|
| #213 | B | `fix/v11-215-unit-admin-review-scope` | #241 | oui | - | - | fix(scope): unit_admin opens and changes documents only in its unit tree (#202) |

### Vague 37 (2 PR)

| PR | Session | Base | Dépend de | Recibler | Conflit avec main | État | Titre |
|---|---|---|---|---|---|---|---|
| #221 | Q | `fix/post-rc1-202-unit-admin-by-id` | #213 | oui | - | ajoute au registre lessons-learned.md | feat(front): service dashboard for the unit tree (#213) |
| #261 | B | `fix/post-rc1-202-unit-admin-by-id` | #213 | oui | - | - | fix(documents): resolve-review target must be an active unit of the caller's tenant (#242) |

### Vague 38 (1 PR)

| PR | Session | Base | Dépend de | Recibler | Conflit avec main | État | Titre |
|---|---|---|---|---|---|---|---|
| #263 | B | `fix/post-rc1-202-unit-admin-by-id` | #213 | oui | - | ajoute au registre lessons-learned.md | fix(authz): 404 outside the caller's perimeter on every by-id document route (#247) |

### Vague 39 (2 PR)

| PR | Session | Base | Dépend de | Recibler | Conflit avec main | État | Titre |
|---|---|---|---|---|---|---|---|
| #308 | F | `fix/post-rc1-247-document-perimeter-404` | #263 | oui | - | - | test(e2e): 404 sur toute route de document hors périmètre (#263) |
| #315 | B | `fix/post-rc1-247-document-perimeter-404` | #263 | oui | - | - | feat(documents): V1.2 old-version content and restore routes |

### Vague 40 (1 PR)

| PR | Session | Base | Dépend de | Recibler | Conflit avec main | État | Titre |
|---|---|---|---|---|---|---|---|
| #401 | Q | `feat/v11-explorer-archive` | #407 | oui | - | ajoute au registre lessons-learned.md | feat(spaces): add multi-selection (Ctrl/Shift/Ctrl+A) and bulk actions (#150) |

### Vague 41 (1 PR)

| PR | Session | Base | Dépend de | Recibler | Conflit avec main | État | Titre |
|---|---|---|---|---|---|---|---|
| #121 | B | main | - | non | - | - | chore(release): 1.0.0-rc.1 (version du frontend) |

### PR retenues hors vagues

| PR | Session | Raison | État | Titre |
|---|---|---|---|---|
| #29 | dependabot | hors brouillons (PR prête ou dépendance automatique) | retenue : hors brouillons (PR prête ou dépendance automatique) | chore(deps-dev): bump typescript from 5.8.3 to 7.0.2 in /frontend |
| #30 | dependabot | hors brouillons (PR prête ou dépendance automatique) | retenue : hors brouillons (PR prête ou dépendance automatique) | chore(deps-dev): bump eslint from 8.57.1 to 10.15.0 in /frontend |
| #110 | dependabot | hors brouillons (PR prête ou dépendance automatique) | retenue : hors brouillons (PR prête ou dépendance automatique) | chore(deps): bump python from 3.11-slim to 3.15-slim in /backend |
| #112 | dependabot | hors brouillons (PR prête ou dépendance automatique) | retenue : hors brouillons (PR prête ou dépendance automatique) | build(deps): bump pytest from 8.0.2 to 9.2.0 in /backend |
| #113 | dependabot | hors brouillons (PR prête ou dépendance automatique) | retenue : hors brouillons (PR prête ou dépendance automatique) | build(deps): bump starlette from 0.48.0 to 1.10.0 in /backend |
| #169 | I | décision du PO | retenue : décision du PO | test(e2e): passe post-rc1 L6 — authentification du WebSocket des notifications |
| #331 | I | décision du PO | retenue : décision du PO | feat(notifications): desktop notifications and single-use websocket ticket client |
| #469 | I | décision du PO | retenue : décision du PO | fix(tls): prove_tls under Windows curl and a real foreign-authority check |
| #470 | Q | hors brouillons (PR prête ou dépendance automatique) | retenue : hors brouillons (PR prête ou dépendance automatique) | docs(install): accept a tag or a main SHA as the delivered version |
| #471 | aide-api | décision du PO | retenue : décision du PO ; ajoute au registre lessons-learned.md | feat(notifications): WebSocket opened with a single-use ticket (L13-4) |
| #491 | dependabot | hors brouillons (PR prête ou dépendance automatique) | retenue : hors brouillons (PR prête ou dépendance automatique) | build(deps): bump the python group across 1 directory with 28 updates |
| #496 | B | hors brouillons (PR prête ou dépendance automatique) | retenue : hors brouillons (PR prête ou dépendance automatique) | ci: make the e2e smoke job blocking in CI Gate |
| #497 | I | hors brouillons (PR prête ou dépendance automatique) | retenue : hors brouillons (PR prête ou dépendance automatique) | feat(ops): réglage de capacité V1.0 (8 cœurs, 12 Go) |
| #603 | F | à fermer (décision de O) | retenue : à fermer (décision de O) ; contenu déjà sur main | fix(documents): full-screen document sheet with file preview |
| #615 | dependabot | hors brouillons (PR prête ou dépendance automatique) | retenue : hors brouillons (PR prête ou dépendance automatique) | chore(deps): bump actions/download-artifact from 7 to 8 in the actions group across 1 directory |
| #616 | dependabot | hors brouillons (PR prête ou dépendance automatique) | retenue : hors brouillons (PR prête ou dépendance automatique) | build(deps): bump the npm group across 1 directory with 7 updates |
| #631 | I | hors vagues, juste après #622 (report de la release, décision de O) | retenue : hors vagues, juste après #622 (report de la release, décision de O) | chore(release): report de release/v1.0.0 sur main (#621, #627) |
