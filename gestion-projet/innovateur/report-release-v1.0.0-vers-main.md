# Report de `release/v1.0.0` vers `main`, après le tag

*Note du 22/11/2026, à la demande de O. Le report se fait après le tag de la v1.0.0, prévu le 24/11.*

## Méthode

La méthode est celle de DEC-2026-005 et du runbook de la coupe (`runbook-coupe-19-11.md`, § 6.4) :
- `cherry-pick -x` du commit de fusion de chaque PR, sur une branche partie de `origin/main`, puis une PR vers `main` qui porte le titre « (recopie de #n) » ;
- `-m 1` quand la PR a été fusionnée par un commit de fusion et non en squash ;
- un correctif qui n'a de sens que sur la release n'est pas recopié (exception du § 6.4).

Le 22/11, chaque report a été simulé avec `git merge-tree` sur `origin/main` 526e0ef2, sans rien écrire. Les PR pas encore fusionnées ont été simulées sur leur tête du moment ; il faudra relancer la simulation sur leur commit de fusion.

Depuis la coupe a1c15f61 (19/11), `main` n'a modifié ni `useNotifications.ts`, ni `lib/`, ni l'API des notifications. Le commit 20d50a46 (documentation du handshake WebSocket en HTTPS) est antérieur à la coupe : il figure déjà dans les deux branches.

## Décision par PR

| PR | Sujet | Décision | Commande ou raison |
|---|---|---|---|
| #531 | Adresse absolue de la WebSocket | **Ne pas recopier : fusionner #530** | #530 vise déjà `main` et porte le même patch (patch-id identique, d54436c9). Elle est en brouillon V1.1 : O la sort à partir du 24/11. |
| #535 | Notes rc.1 et relevé de coupure | **Ne pas reporter** | 29 des 32 fichiers sont identiques sur `main`. Sur les 3 autres, `main` a une version plus récente (OCR du 18/11, import par `/imports`, leçons ajoutées depuis). |
| #537 | Limites connues de la rc.1 | **Reporter** | `cherry-pick -x 2b9957c8`, sans conflit. |
| #538 | REC-01 (libellés du rapport, SC-ADM-08) | **Reporter** | `cherry-pick -x bcb46e4c`, sans conflit. |
| #539 | REC-02 (10 identiques au réimport) | **Reporter** | `cherry-pick -x 38e96f0f`, sans conflit. |
| #543 | REC-05 (lecture des domaines et activités) | **Reporter** | `cherry-pick -x -m 1 040bfaf7` (commit de fusion), sans conflit. Avis de B ci-dessous. |
| #544 | REC-03 (cloche sans WebSocket en 1.0) | **Ne pas reporter** | Correctif propre à la 1.0 (exception du § 6.4). Les notes de version annoncent le retour du temps réel en V1.1, et #544 retirerait de `main` l'abonnement dont la V1.1 aura besoin. Il n'y a rien à perdre : le rafraîchissement toutes les 60 s et au retour sur l'onglet existe déjà sur `main`. Seule, la PR entre de plus en conflit (modify/delete sur `notifications-hook.spec.ts`). |
| #545 | REC-07 (doublons en revue) | **Reporter** | `cherry-pick -x -m 1 9b53fa32` (commit de fusion), sans conflit sur la tête ddef6688. Avis de B ci-dessous. |
| #550 | Cloche sans socket dans `https-local.md` | **Ne pas reporter** | Elle décrit le comportement de la 1.0. Sur `main`, la cloche reste connectée tant que le PO n'a pas tranché la question ci-dessous. |
| #546 | REC-04 (Manager sur son service) | **Adapter** | Un seul conflit, en fin de `DOCS/engineering/lessons-learned.md` : garder les deux blocs. `main` s'arrête à LESSON-2026-083 et la leçon de F porte le 084. Avant de résoudre, lancer `git grep -c "LESSON-2026-084" origin/main` : si le résultat n'est pas vide, renuméroter la leçon. |
| #548 | REC-14 (libellé du fichier en attente) | **Reporter après fusion** | Sans conflit sur la tête a5325e71. |
| #549 | Recette manuelle de B | **Reporter après fusion** | Sans conflit. |
| #551 | REC-11 (`[]` et `null` à l'import des règles) | **Reporter après fusion** | Sans conflit sur sa tête. Avis de B ci-dessous. |
| #557 | Titre et description de la page (`index.html`), ajout validé par le PO | **Reporter après fusion** | Simuler sur le commit de fusion. |
| Correctif de B | Notifications du circuit de validation : premier valideur prévenu au lancement par règle, déposant prévenu à la validation, au rejet et au renvoi | **Adapter** | Il reprend une partie de #331, ouverte sur `main`. Un conflit est attendu sur `workflow_service.py` au report : le résoudre avec B, et décider alors si #331 garde le reste ou se ferme. |
| #542 | Déroulé de démo corrigé | **Reporter en dernier** | Le report n'est sans conflit qu'après #537 et #539 (simulation en chaîne). Seule, la PR entre en conflit sur `deroule-demo.md`, `checklist-demo.md` et les notes de version. |

## Ordre

1. #530 sur `main` (fusion par O, après sa sortie du brouillon).
2. Les correctifs, dans l'ordre de leur fusion dans la release : #538, #543, #545, #546, #551, #548, #557, puis le correctif de B sur les notifications du circuit.
3. La documentation : #537, #539, #549, puis #542 en dernier.

Ordre de fusion dans la release annoncé par O le 22/11, après #546 (5ff70247) : #557, #549, le correctif de B, puis #542.

Après chaque recopie, `git log origin/main --oneline --grep "cherry picked from commit <sha>"` doit renvoyer une ligne et une seule.

## Côté serveur (B)

Avis de B (22/11) : #543, #545 et #551 se reportent sans adaptation.
- Le backend de `main` n'a pas bougé depuis la coupe (`git diff --stat a1c15f61 origin/main -- backend` est vide).
- Le dernier commit de migration (4548493c) est le même dans les deux branches, et aucune des trois PR n'en ajoute.
- `policy.csv` (Casbin) n'est pas modifié, et le contrat d'import est le même.
- Après le report, lancer sur `main` : `test_classification_taxonomy_read`, `test_imports` et `test_classification_rules_transfer`.
- B est d'accord pour ne pas reporter #544.

## Temps réel des notifications en V1.1

Sur `main`, la WebSocket est encore branchée :
- le frontend enregistre le jeton d'accès dans `sessionStorage` sous `token` (`session.ts:102`), et `useNotifications.ts` le lit pour s'abonner ;
- le serveur l'attend dans l'adresse, `?token=` (`notifications.py:44`) ;
- le proxy de la pile transmet `Upgrade` et `Connection` (`nginx/app-locations.conf`) ;
- #530 rend l'adresse absolue, ce qui est nécessaire pour les navigateurs plus anciens (LMV-1).

Le point faible est le jeton dans l'adresse : il finit dans les journaux d'accès. #525 (sur `main`, pas encore fusionnée) le masque dans les journaux de nginx, mais pas ailleurs.

B recommande un ticket court :
- `POST /notifications/ws-ticket`, protégé par le Bearer, renvoie un ticket opaque valable 30 s et à usage unique (Redis, lecture par `GETDEL`) ;
- le client se connecte avec `?ticket=`, et le serveur contrôle l'en-tête `Origin`.

Effort estimé, en heures de session :
- B : environ 1,5 h ;
- F : de 0,5 à 1 h ;
- au total, de 2 à 2,5 h.

Le proxy n'est pas en cause (vérification de B sur rec10, 22/11) : le bloc `/api/` de `nginx/app-locations.conf` transmet la poignée de main, et l'endpoint répond 403 à un faux jeton. Le blocage est à chercher côté client, dans l'adresse construite à partir d'un `VITE_API_URL` relatif, ce que corrige #530.

Ce travail ne fait partie d'aucun lot V1.1 à ce jour : c'est la question posée au PO ci-dessous.

## Question pour le PO

En V1.0, la cloche se met à jour toutes les minutes, sans connexion permanente (votre décision REC-03). Les notes de version annoncent le retour du temps réel en V1.1.
Le code de `main` peut le rétablir tel qu'il est, mais il transmet alors le jeton de connexion dans l'adresse. Ce jeton finit dans les journaux du serveur, et le masquage prévu ne couvre que nginx.
L'équipe propose de remplacer ce jeton par un ticket à usage unique valable 30 secondes, pour environ 2 heures et demie de travail, en V1.1.
Acceptez-vous d'inscrire ce ticket au périmètre de la V1.1, comme condition du retour du temps réel ? Sinon, préférez-vous garder la mise à jour toutes les minutes en V1.1 et retirer l'annonce du temps réel des notes de version ?

**Décision du PO (22/11) :** en V1.1, la WebSocket s'authentifie par l'en-tête `Sec-WebSocket-Protocol` (option ci-dessous), à la place du ticket court. B prend le serveur (`feat/ws-auth-subprotocol`, brouillon vers `main`) et F la ligne du client (PR empilée sur #530). Les notes de version de la V1.0 gardent l'annonce du temps réel en V1.1.

## Option à 30 minutes : le jeton dans l'en-tête de la WebSocket

*Ajout du 22/11. Le PO demande une solution faisable en 30 minutes au plus. O propose celle-ci ; elle a été instruite sur `origin/main`.*

Principe :
- le client ouvre `new WebSocket(url, ['ged.bearer', jeton])` ;
- le navigateur envoie le jeton dans l'en-tête `Sec-WebSocket-Protocol`, et non plus dans l'adresse ;
- le serveur lit cet en-tête, vérifie le jeton avec `get_current_user_ws` (le même contrôle que les routes HTTP : jeton d'accès, non révoqué), puis répond `accept(subprotocol='ged.bearer')` ;
- l'apiserver Kubernetes procède de la même façon pour ses clients navigateur, avec le sous-protocole `base64url.bearer.authorization.k8s.io.<jeton>`.

Ce qui pourrait la faire échouer chez nous :

| Risque | Constat sur `main` | Verdict |
|---|---|---|
| Jeton trop long pour l'en-tête | JWT HS256 de quelques claims (`sub`, `exp`, `type`), soit quelques centaines de caractères. La limite par défaut de nginx est de 8 Ko par ligne d'en-tête. Le JWT ne contient que des caractères autorisés dans un sous-protocole (base64url et `.`). | Pas d'obstacle |
| En-tête journalisé | Aucun `log_format` ni `access_log` dans nos configurations nginx, donc le format `combined` s'applique, et il ne journalise pas cet en-tête. Le journal d'accès d'uvicorn écrit le chemin et la chaîne de requête, pas les en-têtes. Le middleware de `main.py` ne lit que `X-Request-ID`. | Pas d'obstacle, et le jeton sort même des journaux |
| Proxy | Le bloc `/api/` de `nginx/app-locations.conf` transmet la poignée de main (B, rec10), y compris les en-têtes du client. | Pas d'obstacle |
| Adresse du client | `useNotifications.ts:65` remplace `http` par `ws` dans `VITE_API_URL`. Une adresse relative n'est pas acceptée par `new WebSocket` sur Chrome 107 à 109 ni sur Firefox 115. | **#530 est un préalable**, que l'on change l'authentification ou non |
| Écho du sous-protocole | `manager.connect` appelle `websocket.accept()` sans argument. Si le serveur ne renvoie pas `ged.bearer`, le navigateur ferme la connexion. | Changement obligatoire : passer le sous-protocole à `accept` |
| Paramètre obligatoire | `websocket_endpoint(websocket, token: str)` rend `?token=` obligatoire : sans lui, FastAPI refuse la poignée de main avant le code. | Changement obligatoire : retirer le paramètre et refuser explicitement `?token=` |
| Contrôle de l'`Origin` | Le jeton n'est envoyé ni par cookie ni automatiquement : une page tierce ne peut pas ouvrir la socket au nom de l'utilisateur. Le contrôle serait une défense de plus, avec `settings.ALLOWED_ORIGINS`. Cette liste doit alors contenir l'adresse publique réelle, sinon la cloche ne se connecte plus. | Hors des 30 minutes ; à faire ensuite, avec un test |
| Tests existants | `test_auth.py:156` teste `get_current_user_ws` directement, ce qui est inchangé. La maquette visuelle (`api-mock.ts:125`) intercepte `**/notifications/ws**`, ce qui est aussi inchangé. | Ajouter un test de l'endpoint : TestClient `websocket_connect(..., subprotocols=['ged.bearer', jeton])` accepté, et `?token=` refusé |

Limites assumées :
- c'est le jeton d'accès normal, pas un ticket jetable ;
- comme aujourd'hui, la socket reste ouverte après l'expiration du jeton, car il n'est vérifié qu'à la poignée de main.

Chiffrage, en temps de session :
- environ 30 minutes, à condition que #530 soit fusionnée et que le contrôle de l'`Origin` ne soit pas inclus ;
- serveur : une dizaine de lignes et un test ;
- client : une ligne ;
- le contrôle de l'`Origin` et sa configuration ajoutent environ 15 minutes.

## Remarque pour l'adoption de Release Please (après le 30/11)

Le commit du tag `v1.0.0` ne sera pas un ancêtre de `main`, puisque le report se fait par recopie. Lors de l'adoption, il faudra fixer le point de départ de l'historique dans la configuration (option `bootstrap-sha` ou `last-release-sha`, à vérifier à ce moment-là). Sinon, le premier CHANGELOG de la V1.1 reprendra tout l'historique de `main`.
