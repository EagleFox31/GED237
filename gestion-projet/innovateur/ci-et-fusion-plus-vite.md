# Aller plus vite sans dérogation : la CI et la façon de fusionner

**Date :** 2026-11-23

**Origine :** demande du PO, relayée par O : « pas de dérogation, travailler plus vite, sans brider des fonctionnalités ».

**Code lu :**
- `ci.yml` et `.github/appfactory-impact.json` sur `main` ;
- `docker-compose.e2e.yml` et `playwright.config.ts` ;
- les rulesets du dépôt ;
- les journaux des CI récentes.

**Conventions :**
- L = lu dans la source ou mesuré ;
- D = déduction de ma part ;
- les coûts sont en heures de session (h-s).

## Conclusion

1. **Rendre l'E2E bloquant ne ralentit presque pas une PR.**
   - Le smoke E2E dure 6 min. Il tourne en même temps que les 4 lots du backend, qui durent 5 à 6 min (L, CI du 23/11 sur #553 et #576).
   - Sa durée se décompose en environ 3,5 min de construction de la pile, puis 1,7 min de tests avec 1 seul worker (L, journal du job).
   - Le gain se trouve donc dans le cache de construction, pas dans le découpage des tests.
2. **La perte de temps vient de la règle « à jour avant fusion ».** Elle est active sur `release/**` (`strict_required_status_checks_policy: true`, ruleset « Release branches », L).
   - Sur les 10 dernières PR fusionnées dans la release, j'ai compté **12 mises à jour depuis la base**. Chacune a relancé la CI complète et souvent le contre-test de Q (L, historique des commits de #566 à #576).
3. **La file de fusion de GitHub n'est pas disponible ici.** Le dépôt est public, mais il appartient à un **compte personnel**. La file de fusion est réservée aux dépôts d'une organisation (L, [S1]).
4. **Recommandation avant le tag du 24/11 :** deux changements qui ne baissent pas le contrôle.
   - **Q rattache son verdict au contenu de la PR, pas au SHA.**
   - **O fusionne par lots** quand plusieurs PR sont prêtes.
   - Le cache de construction de l'E2E peut venir avant ou après le tag, selon la charge d'aide-api.
   - Transférer le dépôt vers une organisation gratuite donnerait la vraie file de fusion. C'est pour **après** le tag, et c'est au PO de décider.

## Volet 1 : la CI

Ce qui est déjà en place (L, `ci.yml`) :
- **Annulation des runs dépassés** : `concurrency: ci-${{ github.ref }}` avec `cancel-in-progress`.
- **Gates par surface modifiée** : la carte d'impact. Une PR de documentation passe le « CI Gate » en quelques secondes.
- **Backend découpé en 4 lots.**
- **Réutilisation d'un arbre déjà validé** : seulement sur `push` vers `main`.

Les runners standards sont **gratuits et illimités** pour un dépôt public. `ubuntu-latest` a 4 vCPU et 16 Go [S8, S9]. Aucun moyen ci-dessous n'est payant.

| Moyen | Gain attendu | Coût | Risque | Quand |
|---|---|---|---|---|
| **a. Cache des couches Docker de l'image API** (`build-push-action`, `cache-to: type=gha,mode=max`, image chargée puis `compose up` sans `--build`) [S10, S11] | D : environ 2 à 3 min sur les 6 min de l'E2E. La construction pèse environ 3,5 min (L) ; une couche `requirements` inchangée est réutilisée | aide-api 0,5 à 1 h-s | Un cache créé dans une PR ne sert qu'à cette PR [S3] : il faut l'alimenter par un `push` sur `release/**` et `main`. Quota de 10 Go par dépôt, éviction après 7 jours [S3] | Avant ou après le tag, selon la charge d'aide-api |
| **b. Cache npm** (volume ou `setup-node` avec `cache`) | Faible : `npm ci` prend 6 s (L) | 0,2 h-s | Aucun | Après |
| **c. 2 workers Playwright au lieu de 1** | D : environ 0,5 à 0,8 min sur 1,7 min de tests | 0,3 h-s, plus un contrôle de stabilité | La doc recommande 1 worker en CI pour la stabilité [S5]. La pile Docker partage la machine | Après, avec une mesure sur 5 runs |
| **d. Découpage en lots (`--shard` et `merge-reports`)** [S4] | Faible pour 1,7 min de tests : chaque lot reconstruit toute la pile | 1 h-s | Plus de jobs ; plus de bruit sur les tests instables | **Non** tant que les tests du smoke durent moins de 5 min. À revoir pour la suite complète de nuit |
| **e. `--only-changed` / `--last-failed`** [S6] | Inutile pour un E2E boîte noire : ne voit pas les changements du backend ou du front | — | Masque des régressions | Non |
| **f. Relance des seuls jobs échoués** (`gh run rerun --failed`) [S7] | 6 min au lieu de 7 à 8 sur un échec instable | 0 (à mettre dans la consigne) | Masque une instabilité réelle si on relance sans lire. Les 2 relances de Playwright (`retries: 2`) le font déjà dans le job | Avant le tag (consigne) |
| **g. Réutiliser l'arbre validé aussi sur `release/**`** | D : 1 CI complète de moins après chaque fusion, seulement quand l'arbre est identique | 0,3 h-s, plus le test existant | Faible : le script ne saute que sur arbre identique, tout doute relance tout (L) | Après |

**Approches comparées :**
- **Construire une fois** : (a) cache des couches, ou image partagée par artefact [S13].
- **Paralléliser** : (c), (d).

Le cache de construction gagne parce que la construction pèse deux fois plus que les tests (L).

## Volet 2 : la façon de fusionner

**Le mécanisme de perte (L) :**
1. Une PR est fusionnée dans `release/v1.0.0`.
2. Avec la règle stricte, les autres PR deviennent « en retard » et doivent être mises à jour.
3. Chaque mise à jour donne un nouveau SHA, une CI complète d'environ 7 min, et souvent un nouveau contre-test de Q.

Avec 3 PR ouvertes, la dernière fusionnée est revalidée jusqu'à 3 fois. La doc GitHub le dit : « More builds may be required » [S18].

**Approches comparées :**

| Approche | Contrôle | Gain | Coût | Risque | Quand |
|---|---|---|---|---|---|
| **A. File de fusion GitHub** : lots de 1 à 100 PR, la PR fautive est retirée, les lots suivants sont reconstruits [S2, S15] | Identique : chaque lot est testé sur l'état exact de la base | Le plus fort, et automatique | Transfert vers une organisation gratuite, plus l'événement `merge_group` dans `ci.yml` [S2]. D : 1 à 2 h-s, plus une revue des secrets, rulesets et liens | Le transfert change les URL et les accès. L'authentification de l'action AppFactory (`broker-user`) est à revérifier. Non vérifié en pratique | **Après**, décision du PO |
| **B. Service tiers** (Mergify, offre gratuite pour l'open source [S21] ; Kodiak, gratuit pour les dépôts publics [S22]) | Identique | Fort | 1 h-s | Application tierce avec droit d'écriture sur le dépôt (moindre privilège). Lots sur l'offre gratuite non confirmés. bors-ng est archivé [S20] | Après, si A est refusé |
| **C. Lots manuels** (D) : O fusionne les PR vertes dans une branche d'intégration, qui ne passe qu'une seule CI, et Q contre-teste ce lot une seule fois, puis O fusionne la PR du lot | Identique : l'arbre testé est l'arbre fusionné | Moyen : une CI et un contre-test pour N PR | Environ 0,2 h-s pour O par lot | Si une PR du lot échoue, on la retire et on relance. Les PR sont fusionnées sous la PR du lot (traçabilité à garder dans sa description) | **Avant le tag** |
| **D. Supprimer la règle « à jour avant fusion »** | **Baisse** : la PR est testée sur la base telle qu'elle était à son dernier run [S19]. Deux PR vertes séparément peuvent casser ensemble ; la CI de `push` sur la release le voit environ 7 min après | Fort | 0,1 h-s (ruleset, en plan → apply) | Contredit « sans baisser le niveau de contrôle » | Non |

**Le contre-test de Q, attaché au contenu et non au SHA (D) :**
- La règle :
  1. Q relève le `git patch-id` du diff de la PR (`git diff origin/release/v1.0.0...HEAD | git patch-id --stable`) au moment où il rend son verdict.
  2. Après une mise à jour qui n'apporte que la base, la valeur est identique et le verdict tient. Seule la CI doit être verte à nouveau.
  3. Si le contenu de la PR change, Q contre-teste à nouveau.
  4. **Garde ajoutée par O le 23/11.** Si la release a reçu depuis le verdict du code qui touche les mêmes fichiers ou le même écran, Q rejoue, même avec un patch-id identique.
     - Contrôle rapide : `git diff --name-only <SHA de la base au verdict>..origin/release/v1.0.0` croisé avec `git diff --name-only origin/release/v1.0.0...HEAD`.
     - Un écran commun, sans fichier commun, se juge à la lecture.
  5. Q fait un contre-test complet **une fois sur le candidat de release**, avant le tag.
- Coût : 0,3 h-s pour Q (une commande dans sa grille).
- Risque : un effet croisé entre deux PR n'est vu que par la CI et le contre-test du candidat. C'est le partage que propose Fowler : étape rapide à chaque commit, étape lente plus rarement [S17].
- Quand : **avant le tag**.
- Je n'ai trouvé aucune source chiffrée qui compare « un contre-test par PR » et « un par candidat de release ».

## Moyen 7 : passer le dépôt dans une organisation, ce que le PO doit savoir

Demande d'O du 23/11. Sources T1 à T10 en fin de note, consultées le 23/11/2026.

**Le geste.**
1. Créer une organisation GitHub Free : gratuit [T4].
2. Y **transférer** le dépôt.
3. Ne **pas** convertir le compte personnel lui-même en organisation. C'est irréversible : on ne peut plus se connecter à ce compte, les clés SSH et les tokens sont perdus, les applications sont désinstallées, et tous les autres dépôts du compte seraient touchés [T2].

**Ce qui suit le dépôt [T1] :**
- issues, PR, historique Git, étoiles ;
- webhooks, secrets, clés de déploiement.

Nos 2 secrets, ceux de la signature GPG des releases, en font partie. Selon la doc, ils suivent ; à contrôler après le transfert.

**Ce qui change pour le PO et l'équipe :**

| Sujet | Ce qui se passe | Pour GED237 (L, relevé le 23/11) |
|---|---|---|
| Adresse du dépôt | Elle devient `<organisation>/GED237`. Le web, `clone`, `fetch` et `push` sont redirigés [T1]. La redirection disparaît pour toujours si l'on recrée un dépôt du même nom sous l'ancien compte [T1] | Chaque clone local (sessions, poste de démo) passe par `git remote set-url origin <nouvelle URL>`. `DOCS/exploitation/installation.md` cite l'ancienne URL : à corriger |
| Accès | Le propriétaire reste administrateur. Les permissions par défaut de l'organisation s'appliquent [T1] | 1 collaborateur, 0 fork |
| Secrets, variables, environnements | Les secrets suivent [T1]. Rien n'est écrit pour les variables et les environnements | 2 secrets, 0 variable, 0 environnement |
| Rulesets | Disponibles sur un dépôt public d'organisation Free [T5]. Leur transfert n'est pas documenté | 2 rulesets : « Release branches » et « AppFactory default branch governance ». **À vérifier après le transfert** |
| Actions | Le `GITHUB_TOKEN` d'une organisation récente est en lecture seule par défaut [T7]. Par défaut, toutes les actions et tous les workflows réutilisables publics sont autorisés [T8] | Aucun effet : le dépôt est déjà en lecture par défaut, et `ci.yml` déclare ses permissions. Le workflow réutilisable d'AppFactory vient d'un dépôt **public** du compte, ce qui est permis [T6]. Garder la politique d'Actions sur « toutes les actions », ou y ajouter le compte |
| Intégrations | Une application GitHub est installée sur un compte : il faut l'installer aussi sur l'organisation. Ce n'est pas documenté officiellement ; des retours d'expérience décrivent des statuts ou des déclenchements perdus [T10] | L'automatisation AppFactory (gouvernance, authentification `broker-user`) est à réinstaller ou à revérifier. 0 webhook, 0 Pages, 0 package |
| Tokens personnels fins | Un token est lié à un seul propriétaire : il faut en créer un pour l'organisation [T9] | À recenser chez chaque session qui pousse |
| Signature des releases | — | La clé publique est lue sur `https://github.com/EagleFox31.gpg`, rattachée à la personne et non au dépôt : elle reste valide |

**Ce qui peut casser, du plus probable au moins probable :**
1. **L'analyse d'impact dans la file de fusion.** Le workflow réutilisable d'AppFactory doit comprendre l'événement `merge_group`, en plus de son ajout dans `ci.yml` [T3].
   - Non vérifié dans son code.
   - Si l'événement n'est pas reconnu, le repli `fallback: all` lance tous les gates : c'est plus lent, mais pas moins sûr.
2. **Les intégrations AppFactory** : la gouvernance et l'authentification sans PAT.
3. **Les rulesets**, s'ils ne suivent pas le dépôt : la release se retrouverait sans protection. Il faut les vérifier dans l'heure qui suit le transfert.
4. **Les clones et les liens écrits en dur** : ils tiennent par redirection, mais il faut les corriger [T1].
5. **L'ancien nom.** Au-delà de 100 clones ou utilisations par Actions dans la semaine, le nom `EagleFox31/GED237` est retiré pour toujours [T1]. La redirection reste, mais on ne pourra plus recréer ce nom.

**Réversibilité :**
- On peut retransférer l'organisation vers le compte personnel [T1]. On perd alors la file de fusion, ainsi que les collaborateurs en lecture seule et les assignations d'issues des personnes extérieures.
- Je n'ai pas vérifié le retour sous l'ancien nom s'il a été retiré.

**Ma recommandation :**
- **après la livraison de la V1.0**, pas avant le tag ;
- sur une demi-journée calme, avec une liste de contrôle avant et après : rulesets, secrets, CI verte, AppFactory, `set-url` de chaque clone ;
- coût : environ 1 à 2 h-s pour l'infrastructure et Q, plus la vérification préalable du point 1.

## Ce qui n'est pas vérifié

- Le gain du cache Docker est estimé à partir d'un seul journal, pas mesuré avec le cache.
- Les gains chiffrés du découpage Playwright viennent de blogs [S16].
- Je n'ai pas vérifié le transfert du dépôt vers une organisation : redirections, secrets, intégration AppFactory, protection des branches.
- Je n'ai pas confirmé le fonctionnement par lots de Mergify sur l'offre gratuite.

## Sources

| Réf. | Source | Date |
|---|---|---|
| S1 | Disponibilité de la file de fusion, github/docs, `data/reusables/gated-features/merge-queue.md` | commit du 29/01/2025 |
| S2 | [Managing a merge queue](https://docs.github.com/en/repositories/configuring-branches-and-merges-in-your-repository/configuring-pull-request-merges/managing-a-merge-queue) | modifiée le 14/08/2026 |
| S3 | [Dependency caching](https://docs.github.com/en/actions/reference/workflows-and-actions/dependency-caching) | consultée le 23/11/2026 |
| S4 | [Playwright, test sharding](https://playwright.dev/docs/test-sharding) | modifiée le 25/10/2026 |
| S5 | [Playwright, CI](https://playwright.dev/docs/ci) | modifiée le 25/10/2026 |
| S6 | [Playwright, CLI](https://playwright.dev/docs/test-cli) | consultée le 23/11/2026 |
| S7 | GitHub CLI, `gh run rerun --failed` (source `pkg/cmd/run/rerun`) | consultée le 23/11/2026 |
| S8 | [GitHub-hosted runners](https://docs.github.com/en/actions/reference/runners/github-hosted-runners) | modifiée le 16/11/2026 |
| S9 | [GitHub Actions billing](https://docs.github.com/en/billing/concepts/product-billing/github-actions) | modifiée le 28/10/2026 |
| S10 | [Docker, GitHub Actions cache backend](https://docs.docker.com/build/cache/backends/gha/) | modifiée le 28/09/2026 |
| S11 | [Docker, cache management with GitHub Actions](https://docs.docker.com/build/ci/github-actions/cache/) | modifiée le 30/10/2026 |
| S13 | [Docker, share images between jobs](https://docs.docker.com/build/ci/github-actions/share-image-jobs/) | modifiée le 11/08/2026 |
| S15 | Présentation de la file de fusion et retrait d'une PR, github/docs | consultée le 23/11/2026 |
| S16 | Retours d'expérience sur le découpage Playwright (mindbowser.com, dev.to) | non datés |
| S17 | [M. Fowler, Continuous Integration](https://martinfowler.com/articles/continuousIntegration.html) | révisé le 18/01/2024 |
| S18 | [About protected branches](https://docs.github.com/en/repositories/configuring-branches-and-merges-in-your-repository/managing-protected-branches/about-protected-branches) | consultée le 23/11/2026 |
| S19 | [Events that trigger workflows](https://docs.github.com/en/actions/reference/workflows-and-actions/events-that-trigger-workflows) (`pull_request` teste `refs/pull/N/merge`) | consultée le 23/11/2026 |
| S20 | bors-ng, dépôt archivé | dernier push le 04/04/2024 |
| S21 | [Mergify, tarifs](https://mergify.com/pricing) | consultée le 23/11/2026 |
| S22 | [Kodiak, facturation](https://kodiakhq.com/docs/billing) | consultée le 23/11/2026 |
| T1 | [Transferring a repository](https://docs.github.com/en/repositories/creating-and-managing-repositories/transferring-a-repository) | modifiée le 29/09/2026 |
| T2 | [Personal account reference](https://docs.github.com/en/account-and-profile/reference/personal-account-reference) (conversion en organisation) | modifiée le 12/03/2026 |
| T3 | [Managing a merge queue](https://docs.github.com/en/repositories/configuring-branches-and-merges-in-your-repository/configuring-pull-request-merges/managing-a-merge-queue) (`merge_group`, « Require merge queue ») | modifiée le 14/08/2026 |
| T4 | [GitHub's plans](https://docs.github.com/en/get-started/learning-about-github/githubs-plans) | modifiée le 02/11/2026 |
| T5 | github/docs, `data/reusables/gated-features/repo-rules.md` et `merge-queue.md` | commit du 29/01/2025 |
| T6 | [Reusing workflow configurations](https://docs.github.com/en/actions/reference/workflows-and-actions/reusing-workflow-configurations) | modifiée le 10/09/2026 |
| T7 | [Changelog : GITHUB_TOKEN en lecture seule par défaut](https://github.blog/changelog/2023-02-02-github-actions-updating-the-default-github_token-permissions-to-read-only/) | 02/02/2023 |
| T8 | [Disabling or limiting GitHub Actions for your organization](https://docs.github.com/en/organizations/managing-organization-settings/disabling-or-limiting-github-actions-for-your-organization) | consultée le 23/11/2026 |
| T9 | [Managing your personal access tokens](https://docs.github.com/en/authentication/keeping-your-account-and-data-secure/managing-your-personal-access-tokens) | consultée le 23/11/2026 |
| T10 | Retours d'expérience : [AppVeyor](https://help.appveyor.com/discussions/problems/6797-github-integration-not-100-after-moving-project-to-company-org) (2017), [CircleCI](https://discuss.circleci.com/t/continuing-to-use-circleci-after-transferring-repository-to-new-github-organization/3254), [Railway](https://station.railway.com/questions/git-hub-pushes-not-triggering-deployments-c3000698) | anecdotiques, dates variables |
