# Mise à jour annoncée, appliquée sans perte — note d'instruction

2026-11-22 · demande du PO · statut DÉCIDÉ (décisions du PO du 22/11 au § 7) · code lu sur `origin/main` (526e0ef2) et `origin/release/v1.0.0` (04451acd) · preuves : `Vérifié` (lu dans le code), `Documenté` (source externe du 22/11), `Déduit`, `Proposé`.

## 1. Le besoin

Avant une mise à jour, chaque utilisateur connecté voit une fenêtre avec un décompte ; à la fin, l'application passe sur la nouvelle version sans qu'il perde une saisie ou une opération en cours.

« S'applique » veut dire deux choses. Côté navigateur : la page se recharge sur le nouveau frontend. Côté serveur : l'API et le worker sont redéployés, avec une coupure courte ou sans coupure.

## 2. L'existant (`Vérifié`)

| Sujet | Constat | Preuve |
|---|---|---|
| Socket, cloche | V1.0 : pas de socket, la cloche relit la liste toutes les 60 s et au retour sur l'onglet. `main` : la socket s'ouvre avec le jeton dans l'adresse, mais **rien n'y est poussé** (`send_personal_message` sans appelant). Gestionnaire en mémoire. | release `frontend/hooks/useNotifications.ts:6,20-21,49-53` ; main `:62-66`, `backend/app/api/v1/endpoints/notifications.py:16-40`, `frontend/components/Header.tsx:188` |
| Service worker, PWA | Aucun. | `frontend/vite.config.ts:10` |
| Version | `/health` renvoie `version` ; le frontend porte `VITE_APP_VERSION`, de la même variable. Pas de `version.json`. | `backend/app/main.py:88-95`, `frontend/constants.tsx:4`, `docker-compose.yml:144,229,241` |
| Assets, cache | **Sur site, le frontend est le serveur de développement Vite**, pas un build. L'image statique existe, aucun compose ne l'utilise ; son nginx ne pose pas de `Cache-Control` sur `index.html`. | `docker-compose.yml:227`, `nginx/app-locations.conf:42-50`, `frontend/Dockerfile:44-51`, `frontend/nginx.conf:9-18` |
| Tâches de fond | Celery 5.3.6, un processus, file dans Redis. Ni `acks_late` ni `stop_grace_period` : Docker tue après 10 s. « En traitement » est déduit de l'absence de texte. API lancée avec `--reload`. | `docker-compose.yml:123,179`, `backend/app/workers/celery_app.py:18-30`, `backend/app/api/v1/endpoints/documents.py:1749-1760` |
| Brouillons, local | Aucun brouillon, aucun `beforeunload`. Un seul écran suit ses modifications. IndexedDB et FSA : rangement local seulement. | `frontend/profiles/tenant-admin/pages/gedrules/RulesTab.tsx:18,41`, `frontend/services/localLibrary.ts:74`, `frontend/services/localOrganizer/fsAccess.ts:36` |
| Jetons | Accès 30 min, renouvellement 7 jours, en `sessionStorage` : ils survivent au rechargement. Une erreur réseau ou 5xx au renouvellement garde la session. | `backend/app/core/config.py:48-49`, `frontend/services/http/session.ts:99-103`, `frontend/services/http/client.ts:66-77` |
| Migrations | `migrate` (`alembic upgrade head`) avant l'API à chaque `up`. L'API refuse de démarrer sur un schéma en retard. Noms de conteneurs fixes : pas deux API en parallèle. | `docker-compose.yml:57-77,110,165-166`, `backend/app/main.py:33`, `DOCS/exploitation/installation.md:103-113` |

Deux constats pèsent sur tout le reste.
1. Le client Vite recharge la page de lui-même quand son serveur redémarre (`Documenté`). Sur site, une mise à jour recharge donc tous les onglets sans prévenir (`Déduit`, à mesurer). C'est l'inverse de la demande. Écart déjà noté : `protocole-installation-site.md:103,161` (E4).
2. Une page non rechargée garde sa saisie pendant une coupure de l'API. Le danger est le rechargement, pas la coupure.

## 3. Reuse-first

| Approche | Précédent | Verdict | En V1.0, sans socket |
|---|---|---|---|
| **A1** : le client compare sa version à celle de `/health` | Déjà dans le dépôt | **Adopt** | Oui |
| **A2** : `version.json` interrogé | `plugin-web-update-notification` (662 étoiles, MIT, actif) | **Learn** : marche sur un build seulement ; A1 suffit | Non sur site |
| **A3** : `vite-plugin-pwa`, `registerType: 'prompt'` | 4 313 étoiles, MIT ; même motif chez Google (Workbox) | **Learn** : un service worker exige HTTPS, le site est en HTTP local | Non |
| **B** : annonce posée sur le serveur, avec heure de début | Moodle (`--enablelater=MINUTES`, décompte) ; GitLab (messages diffusés, début et fin) | **Adapt** le motif, **Build** petit | Oui par sondage à 60 s ; poussée en V1.1 |
| **C** : B pour annoncer, A1 pour recharger | — | **Recommandé** | Oui |
| Zéro coupure | `docker-rollout` (3 386 étoiles, MIT) | **Learn** : interdit `container_name`, veut un autre proxy | — |
| Envoi repris | Protocole tus 1.0.0 | **Learn** : hors de proportion | — |

**Recommandation.** Retenir C. L'annonce est une ressource lue par sondage : le même contrat sert en V1.0 et en V1.1, où la socket ne fait qu'accélérer l'affichage. Accepter une coupure courte et annoncée. Pas de service worker.

## 4. Ce que « sans toucher ses activités en cours » exige

| Activité | Risque | Parade | Garanti ? |
|---|---|---|---|
| Formulaire non enregistré | Perdu au rechargement | Jamais de rechargement automatique tant qu'une saisie est déclarée ; `beforeunload` | Oui, sauf navigateur fermé |
| Téléversement | Une requête, coupée si l'API s'arrête | Pas de nouvel envoi la dernière minute ; l'API attend les envois ; fichier gardé, « Renvoyer » | **Non** : pas de reprise au milieu |
| Import en masse | Analyse : tous les fichiers en une requête. Validation : une transaction. | Même garde ; un lot coupé reste « analysé » et se rejoue | Oui en base (`Déduit`) ; fichiers orphelins possibles |
| Rangement local (FSA, ZIP) | Tout est dans le navigateur : seul le rechargement le casse | Rechargement repoussé à la fin de l'écriture | Oui, sauf navigateur fermé |
| Tâche OCR | Tuée après 10 s, elle est perdue (LESSON-2026-054) | Délai d'arrêt au-dessus du délai OCR (60 s) ; `relancer-ocr.md` | Oui si elle finit dans le délai |
| Session, jetons | Déconnexion | Rien à faire : jetons et clé de signature inchangés | Oui ; un code de connexion en attente est à redemander |
| Migrations | Sans coupure, l'ancienne API tourne sur le nouveau schéma | Sauvegarde avant ; « élargir puis resserrer » seulement pour le zéro coupure | Oui avec coupure |
| Onglets multiples | Un onglet oublié reste sur l'ancienne version | Chaque onglet sonde et décide seul, contrôle au retour | Oui |
| Utilisateur absent | Il revient après la mise à jour | « Nouvelle version installée, recharger » ; saisie intacte | Oui si l'API accepte encore l'ancien écran |

**Impossible à garantir** : un envoi HTTP coupé par le redémarrage ; un navigateur fermé ou un poste en veille ; un ancien écran face à une API dont le contrat a changé. D'où une règle : l'API tolère l'écran de la version précédente.

## 5. Lots et chiffrage (heures de session)

| Lot | Contenu | Session | Dépend de | Tests | h-s |
|---|---|---|---|---|---|
| L0 | Mesurer l'existant : rejouer le § 6 du guide avec une saisie, un envoi et un OCR en cours | Q | — | Relevé daté dans `recette/` | 1 |
| L1 | Registre « activité en cours » et `beforeunload` ; branché sur envoi, import, rangement local, règles, puis les autres formulaires | F | — | Vitest, 1 Playwright | 5 |
| L2 | Annonce : lecture (début, message, heure du serveur), pose et annulation par le super-administrateur, clé Redis à expiration, trace d'audit | B | — | pytest : droits, expiration, double pose | 2 |
| L3 | Fenêtre, décompte, pastille d'en-tête ; état « mise à jour en cours » sans rafale d'erreurs ; rechargement différé tant que L1 dit « occupé » | F | L1, L2 | Vitest (horloge simulée), Playwright | 4 |
| L4 | Arrêt propre du worker et de l'API, sans `--reload` sur site ; script `ops/update.sh` (annonce, attente, sauvegarde, `up -d`, contrôle de `/health`, fin d'annonce) ; guide § 6 | B, Q | L2 | Essai à blanc, rejeu de L0 | 3 + 1 |
| L5 | V1.1 : diffusion immédiate sur la socket ; le sondage reste le repli | B, F | #530, PR de B `feat/ws-auth-subprotocol` | pytest socket, Playwright | 1 + 0,5 |

**Total : 17,5 h-s** (F 9,5 · B 6 · Q 2). Coût avant le 30/11 : nul si tout reste en V1.1.
**Prérequis hors total** : frontend en build statique sur site (E4, environ 3 h-s, `Proposé`). Sans lui, L3 ne tient pas sa promesse.
**Option non recommandée** : zéro coupure, environ 8 h-s de plus, puis une contrainte sur chaque migration.
**RAIDER** : aucune dérogation. Script rejouable (I), même contrat avec ou sans socket (A), sites installés servis sans migration (R).

## 6. Version minimale pour la V1.0

Non, il n'y en a pas d'utile. Le seul petit morceau serait l'avis « nouvelle version, recharger » (A1, environ 1,5 h-s F). Sur site il ne sert à rien tant que le serveur de développement recharge les pages lui-même, et il toucherait l'en-tête à deux jours du tag du 24/11.

Sans toucher la release : L0, une mesure de Q. Si elle confirme le rechargement, une phrase d'exploitation suffit pour la V1.0 : prévenir les utilisateurs et mettre à jour hors des heures de service. C'est du texte, à décider par O.

## 7. Questions pour le PO et décisions

### Décisions du PO du 22/11

Le PO a répondu « oui à tout » aux six propositions ci-dessous. L'orchestrateur a transmis la réponse.

1. **Décompte** : 10 minutes, réglables, avec un rappel à 1 minute.
2. **Report** : un utilisateur ne retarde pas la mise à jour du serveur. Il peut seulement repousser le rechargement de sa propre page, jusqu'à la fin de son activité.
3. **Qui annonce** : l'annonce part du script de mise à jour. Un super-administrateur peut la poser ou l'annuler dans l'application. L'administrateur de l'organisme n'a **pas** ce droit : la note ne le proposait pas. **Point à rouvrir** si un client le demande.
4. **Envois** : les nouveaux envois sont bloqués pendant la dernière minute. Le serveur attend 60 secondes. Le fichier est gardé, avec un bouton « Renvoyer ». Un très gros envoi lancé juste avant la fin devra être renvoyé.
5. **Coupure** : elle est courte et annoncée, et l'écran garde la saisie. Pas de mise à jour sans coupure.
6. **Ordre** : en V1.1, l'installation sur site quitte d'abord le serveur de développement (écart E4), puis viennent les lots.

**Calendrier** : rien en V1.0. L0 (mesure par Q) se fait après le tag du 24/11. L'ordonnancement V1.1 est dans `ordonnancement-v11-maj-annoncee.md`.

### Questions posées

1. Aujourd'hui rien n'annonce une mise à jour. Un décompte trop court ne laisse pas le temps d'enregistrer ; trop long, il fait attendre l'installateur. Je propose 10 minutes, réglables, avec un rappel à 1 minute. Cette durée te convient-elle ?
2. Le serveur redémarre pour tout le monde à la même heure : un utilisateur seul ne peut pas retarder la mise à jour. Je propose qu'il puisse seulement repousser le rechargement de sa propre page, jusqu'à la fin de son activité. Est-ce suffisant ?
3. Chez le client, la mise à jour est lancée par la personne qui a la main sur le serveur, pas depuis un écran. Je propose que l'annonce parte du script de mise à jour, et qu'un super-administrateur puisse la poser ou l'annuler dans l'application. L'administrateur de l'organisme doit-il pouvoir le faire aussi ?
4. Un téléversement coupé par le redémarrage est perdu : on ne sait pas le reprendre au milieu. Je propose de bloquer les nouveaux envois la dernière minute, de laisser le serveur attendre 60 secondes, et de garder le fichier avec un bouton « Renvoyer ». Acceptes-tu qu'un très gros envoi lancé juste avant la fin doive être renvoyé ?
5. La mise à jour arrête l'application un moment, sans doute une à deux minutes, à mesurer. Supprimer toute coupure coûte environ 8 heures de session et une contrainte permanente. Je propose une coupure courte et annoncée, pendant laquelle l'écran garde la saisie. Est-elle acceptable chez le client ?
6. Sur site, les pages se rechargent seules à chaque mise à jour, à cause du serveur de développement. La saisie en cours est alors perdue, quoi qu'on construise. Je propose de traiter ce point en premier dans la V1.1. Es-tu d'accord pour cet ordre ?

## 8. Non vérifié

- Rien n'a été exécuté : le rechargement par Vite, la durée de coupure, la perte d'une tâche OCR et la reprise de nginx après recréation de l'API sont à mesurer en L0.
- L'option d'attente d'uvicorn (`--timeout-graceful-shutdown`) n'est pas vérifiée pour la version installée (0.27.1).
- `feat/ws-auth-subprotocol` n'était pas sur `origin` à la rédaction ; #530 n'a pas été relue. Mise à jour du 22/11 au soir : la branche est publiée (#556), voir l'ordonnancement.
- Les formulaires à brancher en L1 ne sont pas inventoriés : 2 des 5 h-s sont une estimation.
- La page publique de `vite-plugin-pwa` ne répondait pas ; sa source a été lue dans le dépôt de la documentation.

## Sources (consultées le 2026-11-22)

- Vite, client et build : https://raw.githubusercontent.com/vitejs/vite/main/packages/vite/src/client/client.ts · https://vite.dev/guide/build
- vite-plugin-pwa, « Prompt for update » : https://raw.githubusercontent.com/vite-pwa/docs/main/guide/prompt-for-update.md
- Workbox : https://developer.chrome.com/docs/workbox/handling-service-worker-updates
- MDN, service worker et `beforeunload` : https://developer.mozilla.org/en-US/docs/Web/API/Service_Worker_API · https://developer.mozilla.org/en-US/docs/Web/API/Window/beforeunload_event
- React Router, `useBlocker` (absent du mode utilisé ici, `frontend/index.tsx:17`) : https://reactrouter.com/api/hooks/useBlocker
- plugin-web-update-notification : https://github.com/GreatAuk/plugin-web-update-notification
- Moodle et GitLab : https://docs.moodle.org/en/Administration_via_command_line · https://docs.gitlab.com/administration/broadcast_messages/
- Celery, Docker, Uvicorn : https://docs.celeryq.dev/en/stable/userguide/workers.html · https://docs.docker.com/reference/cli/docker/container/stop/ · https://uvicorn.dev/settings/
- docker-rollout, tus, Fowler : https://github.com/wowu/docker-rollout · https://tus.io/protocols/resumable-upload · https://martinfowler.com/bliki/ParallelChange.html
