# Élément 9 de la V1.2 — alertes de qualité et onglet « Qualité » — 2026-11-18

- **Statut** : EN COURS. Le code est extrait et commité ; les tests Docker attendent le go de Q.
- **Pour** : Q (relecture après l'étiquette V1.1), O, B.
- **Branche** : `feat/v12-9-quality`, partie de `main` ccf2cc2.
- **Origine** : décision du PO du 18/11 (question 1 = B) ; plan V1.2, élément 9.

## 1. Choix : extraire plutôt que rebaser (Adapt)

#183 compte +3 796 lignes sur 31 fichiers, mais l'essentiel ne relève pas de l'élément 9. La PR est empilée sur trois autres travaux :

- #180 : rapports officiels programmés ;
- #197 : rapport officiel en PDF, qui ajoute la dépendance `reportlab` ;
- L5b : registre des rapports officiels.

Le code des alertes ne dépend d'aucun d'eux. Deux points seulement les reliaient :

- la chaîne de migrations : `down_revision` pointait sur la migration des rapports programmés ;
- quelques fichiers partagés : config, compose, Celery, `.env.example`.

On repart donc de `main` et on ne reprend que ce qui concerne la qualité. `reports_scope.py` (règle de périmètre commune) est déjà sur `main`.

## 2. Contenu (3 commits)

| Commit | Contenu | Source |
|---|---|---|
| b76dcb9 | Indicateurs de qualité documentaire : `GET /analytics/quality` et `/analytics/quality/documents` | cherry-pick de 4395ab1 (`feat/post-rc1-l8-quality`) |
| a625ff2 | Règles d'alerte : `GET`, `POST` et `DELETE /analytics/quality/alerts`, évaluation périodique, notification in-app à l'ouverture et à la levée d'une alerte | fichiers « qualité » de #183 (b120ba1) |
| a450ea1 | Onglet « Qualité » des rapports, client `quality.api.ts`, parcours de recette `uat/quality.spec.ts` | #194 (5790e5e) |

Les adaptations faites pendant l'extraction :

- **Migration** : `c3e8a5d1f2b7` (tables `quality_alert_rules` et `quality_alert_events`) est rattachée à `a7c8d9e0f1b2`, la tête actuelle de `main`.
- **Interrupteur** : `QUALITY_ALERTS_ENABLED=false` et `QUALITY_ALERTS_INTERVAL_SECONDS=3600` sont ajoutés dans `config.py`, `.env.example` et `docker-compose.yml`, pour l'api comme pour le worker.
  - Interrupteur coupé : aucune entrée dans le planning de Celery, la tâche s'arrête tout de suite, et `POST /alerts` répond 409.
- **Test de cohérence** : `test_compose_shared_settings.py` vérifie qu'un réglage lu à la fois par l'api et par le worker leur parvient à tous les deux, avec la même valeur.
- **Mémoire d'échec** : LESSON-2026-043, déjà rédigée sur #183, est ajoutée à `main`.

## 3. Ce qui reste dans #183 et #194

- Restent à part, et hors de l'élément 9 :
  - rapports programmés (#180) ;
  - rapport officiel en PDF (#197) ;
  - registre des rapports officiels (L5b) ;
  - écran des copies officielles (#209) ;
  - dépendance `reportlab`.
- À l'ouverture de la PR de l'élément 9, un commentaire « remplacée par #N pour l'élément 9 » est ajouté sur #183 et #194. O les ferme après l'étiquette V1.1.

## 4. Vérifications

| Vérification | État |
|---|---|
| pytest `test_quality`, `test_quality_alerts`, `test_compose_shared_settings`, `test_backend_engineering_patterns` (Docker, `test_ged`) | en attente du go de Q |
| `alembic heads` = 1, puis `alembic upgrade head` rejoué sans effet | en attente du go de Q |
| Front : `tsc`, `eslint`, `npm run test:unit` (Docker) | en attente du go de Q |
| Ruff, ruff-format, bandit, recherche de secrets (pre-commit) | passés au commit |

## 5. RAIDER

- **Reusable** : les indicateurs et les alertes réutilisent la règle de périmètre commune (`reports_scope`) et le notificateur in-app existant. Aucun code propre à une institution.
- **Agnostic** : intervalle et activation se règlent par variables d'environnement, sans valeur codée en dur pour un environnement.
- **Idempotent** :
  - une alerte ouverte ne se rouvre pas au passage suivant ;
  - une règle supprimée ou refusée ferme son événement ouvert ;
  - la migration se rejoue sans effet.
- **Durable** : les tests existants restent verts, et l'interrupteur coupé par défaut ne change rien pour les installations en place. À confirmer par le passage Docker.
- **Failure memory** : LESSON-2026-043 (drapeau transmis au seul worker), avec sa prévention par test.
- **Engineering-grade** :
  - création et suppression réservées à un administrateur (testé) ;
  - le collaborateur ne voit aucun indicateur (testé) ;
  - 409 explicite quand la fonction est coupée.
- **Reuse-first** : Adapt du travail de #183 et #194, sans réécriture.
- **Retroactive** : migration additive (deux tables nouvelles), aucune donnée existante touchée.
