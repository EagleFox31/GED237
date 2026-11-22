# Ordonnancement V1.1 — mise à jour annoncée et WebSocket

2026-11-22 · suite des décisions du PO du 22/11 (`maj-annoncee-sans-perte.md`, § 7) · état des PR relevé sur GitHub le 22/11 au soir · chiffrage en heures de session (h-s).

## 1. Ce qui conditionne l'ordre

- **Les lots L0 à L4 n'ont pas besoin de la WebSocket.** L'annonce est lue par interrogation périodique (60 s), comme la cloche. Seul L5 dépend de #530 et de la PR WebSocket de B. La WebSocket n'est donc pas sur le chemin critique.
- **E4 passe en premier** (décision 6 du PO). Sans le build statique, le serveur de développement recharge les pages et L3 ne tient pas sa promesse.
- **Les trois PR WebSocket se fusionnent dans une même fenêtre** (`Vérifié` dans le code de #556) :
  - #556 (B, serveur) refuse toute connexion qui porte encore `?token=` (`token_from_subprotocols`) ;
  - fusionnée seule, elle couperait la socket des écrans actuels de `main` ;
  - #554 (F, client) est empilée sur #530.
  - Ordre : #530, puis #554 re-ciblée sur `main` avant la fusion, puis #556 juste après.
  - Toutes sont en brouillon et `MERGEABLE` (#530 : `UNKNOWN` au relevé).
- **Une seule API sur site** : uvicorn tourne en un seul processus (`docker-compose.yml:123`). Le gestionnaire de connexions en mémoire suffit donc pour diffuser l'annonce en L5. Avec plusieurs workers, il faudrait un relais Redis, hors périmètre.

## 2. Ordonnancement

Créneaux : une charge à la fois par session (F, B, Q).

| Vague | F | B | Q | Condition d'entrée |
|---|---|---|---|---|
| 0 — après le tag du 24/11 | E4 : build statique sur site (≈ 3) | L2 : API d'annonce (2) | L0 : mesure de l'existant (1) | Tag posé |
| 1 | L1 : registre d'activité, `beforeunload` (5) | L4 côté B : arrêt propre, `ops/update.sh`, sans `--reload` sur site (3) | Relecture de E4 et de L2 | E4 fusionné pour F ; L2 fusionné pour B |
| 2 | L3 : fenêtre, décompte, rechargement différé (4) | Fusion WebSocket : #530 → #554 → #556 (aucune charge nouvelle) | L4 côté Q : essai à blanc, rejeu de L0 sur le build statique (1) | L1 et L2 pour L3 ; E4 et L4-B pour Q |
| 3 | L5 côté F (0,5) | L5 : diffusion de l'annonce sur la socket (1) | Contrôle final : rejeu de L0 avec la socket | L3 et les trois PR WebSocket fusionnés |

- **Chemin critique : F**, avec E4 + L1 + L3 + L5 = 12,5 h-s. B (6 h-s) et Q (2 h-s, plus les relectures) ont de la marge.
- **Fenêtre de fusion WebSocket** : en vague 2, ce qui laisse une vague de recul avant L5.
- **Condition de fusion de la fenêtre (décision de O, 22/11)** : un essai de Q sur la pile complète (navigateur → nginx → API), avec #530, #554 et #556 assemblées. L'essai doit montrer trois choses : la poignée de main renvoie `ged.bearer`, une notification arrive par la socket, et le journal nginx ne contient aucun `token=`. O le confie à Q après le tag. Détail dans le commentaire de relecture de #556.

## 3. Points pour O

1. **#331 et #471** sont toujours ouvertes en brouillon :
   - elles portent l'approche du ticket WebSocket à usage unique, que la décision du PO (sous-protocole `ged.bearer`) remplace ;
   - #331 touche aussi `useNotifications.ts`, comme #530, ce qui risque un conflit ;
   - elle touche `workflow_service.py`, en conflit avec le correctif de B déjà signalé dans le report.
   Je propose de les fermer, en gardant de #331 les seules notifications de bureau, à reprendre en PR séparée après la vague 3. Est-ce que tu valides ?
2. **#169** (passe post-rc1 L6) ne contient pas seulement un test e2e de la socket. Elle ajoute aussi un service temps réel (`services/notifications/realtime.py`) et modifie `notifications.py`, comme #556. Je propose qu'elle passe après la vague 3, rebasée sur le sous-protocole, ou qu'elle soit fermée si L5 couvre son besoin. Q et B confirment lequel.
3. **Point à rouvrir** : l'administrateur de l'organisme ne peut pas poser l'annonce (décision 3). Ce point est à rouvrir si un client le demande. Aucun lot ne le prévoit.

## 4. Ce que la fermeture de #331 et #471 ferait perdre

Relevé dans les diffs du 22/11 au soir. **Aucun de ces éléments n'est sur `main`** : un `git grep` sur `WORKFLOW_STEP_ACCEPTED`, `desktopNotify` et `CLASSIFICATION_REVIEWS_PENDING` ne trouve rien. L'orchestrateur décide le 24/11, après l'avis de B.

| PR | Perdu si fermée | À reprendre où |
|---|---|---|
| #331 | **Notifications de bureau** : `lib/desktopNotify.ts`, `Header.tsx`, `e2e/specs/desktop-notify.spec.ts`. Textes « Un document attend votre visa. » et « Un de vos documents a reçu un visa. » ; un clic ouvre `/documents?open=<id>`. | PR frontend séparée, après la vague 3 |
| #331 | **`WORKFLOW_STEP_ACCEPTED`** : le déposant est prévenu de chaque visa, avec un écouteur et `test_workflow_notifications.py`. **`document_id` dans `WORKFLOW_ASSIGNED`** : la notification sait ouvrir le document. | Report de #559 dans `main` (B le fonde déjà sur #331) : à vérifier qu'il les contient |
| #331 | **`CLASSIFICATION_REVIEWS_PENDING`** : une seule notice par import à revoir (`imports.py`, écouteur, `test_imports.py`). | PR backend séparée, ou le report de #559 |
| #331, #471 | **Reconnexion** : nouvel essai après 2 s, puis le double à chaque fois jusqu'à 60 s ; arrêt définitif sur 1008. #554 ne se reconnecte jamais. | L5 : sans elle, la socket coupée par la mise à jour ne revient pas. Ajouter environ 0,5 h-s à F. |
| #471 | **Fermeture à la déconnexion** : la socket revérifiait la révocation toutes les 15 s et se fermait en 1008. Avec #556, une socket ouverte reste ouverte après la déconnexion, comme sur `main` aujourd'hui. | #556 ou PR de suite, **avant L5** : une diffusion ne doit pas atteindre une session fermée |
| #471 | Route `POST /auth/ws-ticket`, ticket Redis à usage unique, limite de 30 demandes par minute, ticket masqué dans les journaux. | Rien à reprendre : le sous-protocole remplace le ticket (décision du PO) |

## 5. Relecture des tests de #556 et #554 (lecture seule, 22/11)

Ces tests suffisent pour chaque côté pris seul :
- **#556** : la poignée de main passe par la vraie application ASGI. Le cas accepté renvoie `ged.bearer` sans le jeton. Six offres sont refusées en 1008, dont `?token=`. Les jetons de rafraîchissement et les jetons révoqués sont refusés. L'Origin est testé dans les deux sens.
- **#554** : l'adresse ne porte pas de jeton, les sous-protocoles sont bien passés au constructeur, et un serveur qui ne renvoie pas `ged.bearer` provoque la fermeture. Résultats : 114 tests unitaires passés et 2 visuels passés.

Il manque trois choses pour une fusion dans la même fenêtre que #530 :
1. **Aucun test ne joint le client et le serveur.** Chaque côté est testé contre une maquette, et le nom `ged.bearer` est écrit deux fois. Je propose un essai de Q sur la pile complète (navigateur → nginx → API) avec les trois branches assemblées : cloche connectée, aucun `token=` dans le journal nginx.
2. **Origin sur site.** L'installation sur site est servie sur l'adresse du réseau local, et cette adresse n'est pas dans `ALLOWED_ORIGINS` par défaut. La socket serait alors refusée en silence, et la cloche retomberait sur l'interrogation périodique. De plus, `DOCS/exploitation/installation.md:60` dit encore que `ALLOWED_ORIGINS` est écrit en dur, ce que #556 change. Je propose que #556 mette à jour le guide et le protocole d'installation (où renseigner l'adresse du site).
3. **Résultat chiffré** : le corps de #556 liste ses tests sans donner le résultat de la passe (nombre de tests passés).

Point mineur : le cas d'un jeton vide (`["ged.bearer", ""]`) est traité dans le code mais n'est pas testé.

## 6. Non vérifié

- Je n'ai exécuté aucun test : la relecture ci-dessus porte sur les diffs.
- Le chiffrage de E4 (≈ 3 h-s) n'est pas détaillé. Il comprend la cible `production` du `frontend/Dockerfile`, le compose sur site, `Cache-Control` sur `index.html` et la mise à jour du guide d'installation.
