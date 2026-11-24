# Plan du tag v1.0.0-rc.1 (mar 24/11)

- **Exécutant** : O. **Durée** : environ 30 min, plus le temps de CI.
- **Prérequis** : #104 fusionnée (notes de version et `CHANGELOG.md`) ; recette du 20 au 23/11 close avec un run uat complet vert (Q) ; accord du PO pour taguer.
- **Shell** : Git Bash, à la racine d'un clone à jour ; `export MSYS_NO_PATHCONV=1 GODEBUG=` avant les commandes `gh`.

```bash
TAG=v1.0.0-rc.1
REPO=EagleFox31/GED237
BRANCH=release/v1.0.0   # le tag se pose sur la release, pas sur main
FPR=7776361468B5DF0CFF903723A00188980F856DF1
```

## 1. Fusion de #121 (version du frontend)

> **Remplacé par `runbook-coupe-19-11.md` : #121 va sur `release/v1.0.0`, le tag part de la tête de la release.**

- [ ] **#121 est la dernière fusion avant le tag** (décision O du 17/11) : les notes de version (#104 et la PR des notes) et toute PR de documentation sont fusionnées avant elle ; aucune fusion après elle. Seuls restent ouverts les brouillons `post-rc1` et les PR reportées après le tag : `gh pr list --state open --json number,isDraft,title`.
- [ ] `gh pr view 121 --json state,mergeStateStatus,headRefOid` : OPEN, et pas BEHIND (sinon, la file la met à jour).
- [ ] Fusionner #121 via la file.
- [ ] `git fetch -q origin $BRANCH && git show origin/$BRANCH:frontend/package.json | grep '"version"'` affiche `"version": "1.0.0-rc.1"`.

## 2. SHA de la release, vert

Raccourci : `bash scripts/tag_preflight.sh $TAG $BRANCH` enchaîne (sans le second argument, le script contrôle la branche par défaut du dépôt, c'est-à-dire main, et non la release) les contrôles de ce paragraphe et celui de la présence des notes (§ 3), en lecture seule, avec une ligne `OK` ou `KO` par contrôle et un arrêt au premier `KO`. La dernière ligne `PRÊT : … peut être posé sur <SHA>` donne le SHA à noter. Les cases ci-dessous restent la référence en cas de `KO`.

- [ ] Le SHA de tête de la release est celui de la fusion de #121 : `gh pr view 121 --json mergeCommit -q .mergeCommit.oid` est égal à `git rev-parse origin/$BRANCH`. Raison : la CI ne construit le frontend que si la fusion le touche ; après une fusion de documentation seule, `Frontend / Build` et l'artefact `frontend-build` n'existent pas sur le SHA, et le garde-fou « interface sans Internet » ne peut pas être rejoué (constat du 17/11 sur 3db30d5). Si une fusion est passée après #121 : **Stop**, prévenir O.
- [ ] `SHA=$(git rev-parse origin/$BRANCH) && echo $SHA`. Noter le SHA ici : `________`.
- [ ] Aucun run en échec ni en cours sur ce SHA :
  `gh run list -c $SHA --json workflowName,status,conclusion -q '.[]|"\(.workflowName) \(.status) \(.conclusion)"'`
  Attendu : toutes les lignes en `completed success` (ou `skipped`), au minimum CI et Security.
- [ ] Relancer la recette nocturne sur le SHA final, avant les contrôles suivants : `gh workflow run e2e-uat-nightly.yml --ref $BRANCH`, puis `gh run watch $(gh run list -w e2e-uat-nightly.yml -b $BRANCH -L 1 --json databaseId -q '.[0].databaseId') --exit-status`.
- [ ] Le dernier run `E2E UAT nightly` sur la release est vert et porte ce SHA :
  `gh run list -w e2e-uat-nightly.yml -b $BRANCH -L 1 --json status,conclusion,headSha -q '.[0]|"\(.status) \(.conclusion) \(.headSha)"'` affiche `completed success $SHA`. Un run vert sur un SHA antérieur ne suffit pas pour le tag.
- [ ] Le tag n'existe pas encore : `git ls-remote --tags origin $TAG` ne renvoie rien.
- [ ] Le garde-fou « interface sans Internet » (#146) est passé sur ce SHA : le job `Frontend CI / Build` est vert. Contrôle direct, sans Docker, sur le dist de ce SHA :
  `gh run download $(gh run list -c $SHA -w ci.yml --json databaseId -q '.[0].databaseId') -n frontend-build -D /tmp/fb/dist && bash scripts/check_offline_frontend.sh /tmp/fb` (à lancer depuis un clone au SHA) affiche `OK : aucune URL externe`. Sinon : **Stop**, l'interface dépend d'Internet (salle de démonstration sans réseau).

**Stop** si une case est rouge : pas de tag sur un SHA non vert.

## 3. Notes de version et publication

- [ ] Prendre les notes de version de #104 (décision O du 16/11) :
  `git show $SHA:gestion-projet/innovateur/notes-version-v1.0.0-rc.1.md > /tmp/notes-rc1.md`
- [ ] **Bloquant** : le fichier versionné est exactement ce qui est publié, donc sans en-tête interne (décision O du 17/11). La commande suivante doit afficher `OK` :
  `head -n 5 /tmp/notes-rc1.md | grep -Eiq 'brouillon|Pour\**[[:space:]]*:' && echo "STOP: en-tête interne présent" || echo OK`
- [ ] Relire `/tmp/notes-rc1.md` : le fichier n'est pas vide et il ne reste aucun texte d'attente (« relevé O reporté ici le 19 au soir », « brouillon vivant ») ni l'en-tête interne (puces « Pour », « Format », « Périmètre » avant `---`).
- [ ] La section `## [1.0.0-rc.1]` de `CHANGELOG.md`, qui fait référence, concorde avec les notes :
  `diff -B <(git show $SHA:CHANGELOG.md | awk '/^## \[1\.0\.0-rc\.1\]/{f=1} f&&/^## \[/&&!/rc\.1/{exit} f') <(awk '/^## \[1\.0\.0-rc\.1\]/{f=1;print;next} f&&(/^## /||/^---$/){exit} f' /tmp/notes-rc1.md)` ne renvoie rien, ou seulement des écarts expliqués. L'extraction des notes s'arrête au titre `## ` suivant ou au séparateur `---` qui le précède, pour ne pas prendre « Delta du gel » ; `-B` ignore la ligne vide laissée avant ce séparateur.
- [ ] Publier (pré-version ; le tag est créé par GitHub sur le SHA vérifié) :
  `gh release create $TAG --repo $REPO --target $SHA --title "E-Dossier Cameroun $TAG" --notes-file /tmp/notes-rc1.md --prerelease`
- [ ] `git fetch -q --tags && git rev-parse $TAG^{commit}` est égal à `$SHA`.

## 4. Vérification de release-integrity (selon `DOCS/exploitation/verifier-release.md`)

La publication déclenche `release-integrity.yml` (`release: published`).

- [ ] Trouver le run : `RUN=$(gh run list -w release-integrity.yml -e release -L 1 --json databaseId,headSha -q '.[0].databaseId') && echo $RUN`
  Vérifier que son `headSha` est égal à `$SHA`.
- [ ] `gh run watch $RUN --exit-status` réussit, et `gh run view $RUN --log | grep "not configured"` ne renvoie rien (sinon, signature absente : aller au §5 cas A).
- [ ] Vérification, dans un dossier vide à la racine du clone :
  ```bash
  curl -fsSL https://github.com/EagleFox31.gpg | gpg --import
  gh run download $RUN -n release-integrity -D release-integrity && cd release-integrity
  gpg --status-fd 1 --verify manifest.sha256.asc manifest.sha256 | grep -Eq "^\[GNUPG:\] VALIDSIG .* $FPR\$" && sha256sum -c manifest.sha256; echo "exit=$?"
  ```
  Attendu : `backend-cyclonedx.json: OK`, `frontend-cyclonedx.json: OK`, `exit=0`.
- [ ] Joindre les preuves à la release (décision O du 17/11), car l'artefact du run expire après 30 jours :
  `gh release upload $TAG backend-cyclonedx.json frontend-cyclonedx.json manifest.sha256 manifest.sha256.asc`
  puis `gh release view $TAG --json assets -q '.assets[].name'` liste les 4 fichiers.
- [ ] Noter dans la passation O : le tag, le SHA, le n° du run et `exit=0`.

## 5. Retour arrière si la vérification échoue

Premier geste dans tous les cas : **retirer la release de la circulation sans toucher au tag**.
`gh release edit $TAG --draft=true`. Le tag reste et rien n'est supprimé. Ne rien diffuser au PO ni au ministère.

| Cas | Symptôme | Action |
|---|---|---|
| A | `manifest.sha256.asc` absent, avertissement `not configured` | Remettre les secrets `RELEASE_GPG_PRIVATE_KEY` et `RELEASE_GPG_PASSPHRASE` (mainteneur), puis republier avec `gh release edit $TAG --draft=false` : la publication relance le workflow. Refaire le §4 sur le **nouveau** run. |
| B | `BAD signature`, ou exit 1 sans ligne `OK` (autre clé que `$FPR`) | Le secret ne contient pas la bonne clé, ou le manifeste a été altéré. Ne pas republier. Le mainteneur vérifie l'empreinte de la clé du secret. Corriger le secret, puis faire comme en A. |
| C | `FAILED` sur une ligne de `sha256sum -c` | L'artefact est incohérent. Relancer le workflow sur le tag (`gh workflow run release-integrity.yml --ref $TAG`), refaire le §4 sur ce run, et republier (`--draft=false`) seulement si c'est OK. |
| D | Mauvais SHA tagué (§3, dernière case) | Seul cas où l'on supprime, **avec l'accord du PO** et avant toute diffusion : `gh release delete $TAG --cleanup-tag --yes`, puis reprendre au §2. |

Si le problème n'est pas résolu le 24 à 18:00, garder la release en brouillon et prévenir le PO. La démo du 30/11 ne dépend pas de la signature : les images viennent de la clé USB, construites la veille (checklist H-30).

## 6. Report de `release/v1.0.0` dans main (après le tag)

**Fait le 24/11**, en deux fusions sur main :

- #631 (`8f28aaa0`) : la release jusqu'à #621 et #627 ;
- #639 (`e7e12055`) : la release jusqu'à #637, tête `d31d8d1e`.

Contrôles du 24/11 :

- `git merge-base --is-ancestor origin/release/v1.0.0 origin/main` est vrai ;
- le `merge-tree` ci-dessous ne liste plus aucun conflit.

La suite de ce paragraphe décrit la préparation du 23/11. Elle reste la méthode pour un prochain report. Elle a resservi pour #642 : fusionnée dans la release (61a6da0e), puis reportée sur main par #646 (8512c8c6).

**Répétée le 23/11** en local, sans push, deux fois. La première avec la release à `f0268440519d5d99d4f780b10d0e50588b9cadee`, la seconde avec la release figée, à `cae4834f1ccdfc44b202bd4572cf8f2a302ee5d7` (après #580, #586, #587, #588 et #589). Main est à `526e0ef235c1c19f3aee7bb8da69a310960cf24c` les deux fois. La base commune est `a1c15f61`. La seconde répétition retrouve les mêmes 10 conflits, résolus de la même façon. `lessons-learned.md` ne diffère de la première résolution que par le texte de #587.

**Préparation du 23/11.** Les PR #580, #586, #587, #588 et #589 n'ajoutaient aucun conflit :

- #580 ne touche que `frontend/`, #586 que `backend/` (classement) et #588 que `.github/workflows/ci.yml` (une ligne). Main n'a changé aucun de ces fichiers depuis la coupure.
- #589 ne touche que `deroule-demo.md`, déjà en conflit et traité ci-dessous.
- #587 ne modifie que le texte de LESSON-2026-088, sans créer de numéro. Ce texte est dans le bloc de la release de `lessons-learned.md`, que la résolution garde en entier.
- #607 et #609 : frontend seul, contrôle du 23/11 12:30 sur `a4acba95` = 10 fichiers.
- Après `cae4834f`, ces PR sont aussi entrées sur la release : #598, #607, #609, #612, #613, #614, #617, #596, #619, #590, #621, #627 et #637. Le report du 24/11 les contient toutes.

**Risque #603 (levé).** #603 est l'original de #607 pour main. Elle a été fermée le 24/11 sans entrer dans main.

Avec la release figée (`cae4834f`), et aussi avec la tête de #596 (CHANGELOG, notes et LESSON-2026-091), le contrôle donne toujours les mêmes 10 fichiers. La commande suivante simule la fusion sans rien écrire et liste les fichiers en conflit. Elle doit afficher exactement les 10 fichiers de la table 6.1 :

```bash
git fetch -q origin && git merge-tree --write-tree --name-only --no-messages origin/main origin/release/v1.0.0 | tail -n +2
```

Ne pas comparer les listes de fichiers modifiés de chaque côté (`git diff --name-only` puis `comm -12`). Cette comparaison affiche aussi les fichiers changés à l'identique des deux côtés, comme la copie de #104 : 37 fichiers au lieu de 10, alors que ces fichiers fusionnent sans conflit.

On fusionne, sans rebase et sans cherry-pick. C'est le chemin retenu par O, à la place de la méthode par PR de #552.

```bash
git worktree add --no-track -b chore/report-release-v1.0.0 ../wt-report origin/main
cd ../wt-report && git merge --no-ff --no-commit origin/release/v1.0.0
git diff --name-only --diff-filter=U   # attendu : les 10 fichiers ci-dessous
```

### 6.1 Conflits et résolution retenue

Les 10 conflits sont tous dans la documentation. Il n'y en a aucun dans `backend/`, `frontend/`, `scripts/` ou `.github/`.

| Fichier | Version retenue | Raison |
|---|---|---|
| `CHANGELOG.md` | release (`git checkout --theirs`) | Sur main, c'est la copie de #104 ; la release l'a complétée depuis (#537). |
| `gestion-projet/innovateur/criteres-acceptation.md` | release | Main est égal à la copie de #104 ; la release l'a mise à jour depuis. |
| `gestion-projet/innovateur/deroule-demo-https.md` | release | Même cas : main est égal à la copie de #104, la release est plus récente. |
| `gestion-projet/innovateur/matrice-recette.md` | release | Même cas : main est égal à la copie de #104, la release est plus récente. |
| `gestion-projet/innovateur/notes-version-rc1.md` | release | Même cas, avec les limites connues de #537. |
| `gestion-projet/innovateur/notes-version-v1.0.0-rc.1.md` | release | Même cas, avec les limites connues de #537 et les ajouts suivants. |
| `gestion-projet/innovateur/checklist-demo.md` | release | Elle suit la révision du 22/11 (`/classement`, `/needs-review`) ; main gardait `/rules` et `/classification-reviews` (#452). |
| `gestion-projet/innovateur/deroule-demo.md` | release, avec le texte de #589 | Elle suit la révision du 22/11 de toutes les lignes P1 à P8. #589 (I) corrige la ligne P4 et l'étape 1 du § 1 ter : le manager arrive sur `/tasks` (`frontend/lib/defaultRoute.ts`) et n'a pas d'entrée « Espaces » dans son menu, donc on saisit `/spaces` dans la barre d'adresse. Si #589 est fusionnée sur la release, `--theirs` suffit. Sinon, prendre le fichier de #589 : `git show a084e8cb:gestion-projet/innovateur/deroule-demo.md`. |
| `gestion-projet/innovateur/plan-presentation.md` | main (`git checkout --ours`) | La réponse OCR de main date du 18/11 (#452) ; celle de la release est la copie de #104, plus ancienne. |
| `DOCS/engineering/lessons-learned.md` | les deux blocs | Main ajoute LESSON-2026-083, la release ajoute 084 et 086 à 090 : aucun numéro en commun, donc rien à renuméroter. Retirer les trois marqueurs et garder une ligne vide avant le titre de LESSON-2026-084. Le numéro 085 n'existe nulle part ; ce trou existe déjà sur la release. |

Un fichier vaut « égal à la copie de #104 » quand sa version sur main est identique à celle du commit `377337e9` (#535) de la release. Un `git rev-parse` de chaque côté suffit à le contrôler.

```bash
for f in CHANGELOG.md gestion-projet/innovateur/{criteres-acceptation,deroule-demo-https,matrice-recette,notes-version-rc1,notes-version-v1.0.0-rc.1,checklist-demo,deroule-demo}.md; do git checkout --theirs -- "$f"; done
git checkout --ours -- gestion-projet/innovateur/plan-presentation.md
# lessons-learned.md : supprimer à la main les lignes <<<<<<<, ======= et >>>>>>>, en gardant les deux blocs
git add -A && git grep -n -E '^(<<<<<<<|>>>>>>>) ' -- . ; git diff --name-only --diff-filter=U   # attendu : rien
```

### 6.2 Migrations

Contrôlées dans Docker, sur postgres 16.

- Il n'y a qu'une tête Alembic, `a7c8d9e0f1b2`, la même sur la release et sur l'arbre fusionné. Le report n'apporte aucune migration.
- Sur une base vide, `alembic upgrade head` réussit (rc=0).
- Sur une base amenée à la tête de la release, `upgrade head` depuis l'arbre fusionné n'a rien à faire.
- `pg_dump -s` donne le même schéma sur les deux bases. Seules diffèrent les clés aléatoires `\restrict`.

### 6.3 Suite serveur sur l'arbre fusionné

Lancée dans Docker, avec Postgres 16 en `fsync=off`, ce qui ne change que la vitesse.

- Release à `f0268440` : sur le commit local `84dcb2fb` (la fusion `e82bb2df`, plus le texte de #589), 693 tests réussis, 0 échec, 0 ignoré, 0 erreur, 19 avertissements, en 16 min 04.
- Release figée `cae4834f` : sur la fusion locale `6d7f6b1bfa234e7e3f1690080d90e773eb3ac714`, 711 tests réussis, 0 échec, 19 avertissements, en 14 min 22. Les 18 tests de plus ont été ajoutés à la release après `f0268440` : seule #586 y touche `backend/`.
- Le report n'ajoute aucun fichier serveur : `backend/` de l'arbre fusionné est identique à celui de la release, et la suite est la même.

Le 24, on relance la même suite sur le commit de report avant de pousser. Le nombre attendu est 711, plus les tests ajoutés à la release après `cae4834f` (aucun si #596 est la seule fusion qui reste avant #121).

## 7. Tournage des vidéos 2 et 3 (fait le 24/11)

Les deux vidéos ont été tournées le 24/11 sur la pile de tournage de B (port 18080). Elles n'ont pas été tournées sur une pile construite depuis main après le report.

- **Vidéo 2 (recherche) :** lot `videos`, puis l'outil `videos-first` de B. Cet outil date du 13/03/2024 les documents hors lot. Sans lui, le haut de « Mes Documents » montre des titres en désordre.
- **Vidéo 3 (validation) :** lot `demo`, et non `videos` (choix de O le 24/11). Les deux bordereaux y sont en circuit, sans étiquette E2E.
- **Relevés faits à l'écran :**
  - « transmission » donne 8 courriers pour MGR001 ;
  - le PDF s'affiche dans l'aperçu de la fiche (vidéo 2) et dans la fiche ouverte depuis la tuile (vidéo 3) ;
  - « Viser », puis « Signer » et sa confirmation fonctionnent ;
  - la cloche de l'agent reçoit la notification.
- **E2 bis** (clic sur la tuile) : accepté par le PO le 23/11, et tourné.
- **Dépendances du tournage :**
  - #607 (fiche plein écran) ;
  - #609 (tuile de format) ;
  - #637 (aperçu PDF : cadre sans sandbox).
- **Reprise de la vidéo 4 :** elle dépendait de #642, fusionnée dans la release (61a6da0e) puis reportée sur main par #646 (8512c8c6). Sans #642, les boutons de la fenêtre « Générer un rapport » sont coupés à 1152×720.

### Plan initial (23/11)

Les vidéos 2 (recherche) et 3 (validation) se tournent sur main, après ce report. Avant lui, main n'a ni la tuile de format sur /tasks (#609), ni la fiche plein écran avec l'aperçu (#607), ni les boutons « Viser » et « Signer » (`frontend/lib/workflowAction.ts`), et le lot « vidéos » de #566 n'existe que sur la release. Les vidéos 1 (rangement) et 4 (rapports) ne dépendent pas du report.

Ordre :

1. Le report est fusionné dans main (§ 6).
2. La PR de B « 8 courriers de démonstration » vise main, en brouillon. Elle ajoute les 8 courriers au lot « vidéos » (`courriers-demo.md`, #577) et ses tests du lot passent : « transmission » renvoie 8 documents pour MGR001 et 0 pour DSI, et les compteurs demo restent à 408 / 357 / 51.
3. La pile de tournage est construite depuis main, puis chargée par `e2e_reset.sh videos`. Jamais sur la pile edossier de la démo, jamais avant le 30/11 sur le poste de démo.
4. Relevés à l'écran avant de tourner :
   - vidéo 2 : la liste des 8 courriers, puis le PDF affiché dans l'aperçu de la fiche ;
   - vidéo 3 : la tuile « PDF » sur la carte du bordereau, « Viser » chez MGR001, « Signer » et sa confirmation chez MINFI001, et la cloche de l'agent.
5. L'étape E2 bis de la vidéo 3 (clic sur la tuile) n'est tournée que si le PO l'accepte.
