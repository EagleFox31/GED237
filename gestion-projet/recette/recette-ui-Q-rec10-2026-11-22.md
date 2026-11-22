# Recette UI rec10 — Q — 22/11/2026

- **Pile** : rec10 (release `051dadfe`), http://localhost:18090/edossier/, jeu de démo 408 / 357 / 51, 10 règles.
- **Méthode** : Chromium (Playwright 1.64.1) dans l'espace réseau de `rec10-nginx-1`, connexion OTP réelle, écran 1366 × 768, fuseau Africa/Douala.
- **Garde-fous** : aucun conteneur touché, pas de reset, pas de purge ; aucune règle ni domaine créé. Comptes désignés par matricule, aucun mot de passe ici.
- **Preuves** : captures recadrées dans [`preuves-Q-2026-11-22/`](preuves-Q-2026-11-22/). Les lectures de base sont faites en lecture seule (SELECT).

## Verdicts

| Point | Verdict | Constat | Preuve |
|---|---|---|---|
| REC-03 (#544) — pas de WebSocket, cloche | ✅ | 7 comptes : 0 tentative WebSocket applicative (seul le socket Vite du serveur de dev), clic cloche → `GET notifications` 200, 0 erreur console | `p1-*.png` |
| REC-05 (#543) — filtre Domaines manager | ✅ | MGR001 sur /spaces : `classification-rules/domains` 200, filtre Domaines à 5 options | `p4-mgr-spaces.png` |
| REC-04 (#546) — arrivée du manager | non attendu | 403 sur `GET /users/` et `GET /spaces/documents` à la racine : c'est le défaut corrigé par #546, absent de rec10 | — |
| REC-11 (#551) — réimport des règles | non attendu | correctif absent de rec10 (release `051dadfe`) | — |
| REC-07 (#545) — doublon en attente | ✅ | ré-analyse du même dossier : « 0 prêt(s) • 0 à revoir • 2 ignoré(s) », motif « Un fichier identique est déjà en attente de vérification. » affiché | `rec-import-3-reanalyse.png` |
| REC-14 (#548) — libellé | ✅ | panneau « Fichier en attente de classement », 0 occurrence de « staging » | `rec14-panneau.png` |
| P1 — connexion OTP | ✅ | MINFI001, MGR001, UNIT001, MINFI002, READ001, AUDIT001, SUPER001 : chacun arrive sur son écran (tableau de bord, tâches, documents, audit, institutions) | `p1-*.png` |
| P2/P5 — liste et recherche | ✅ | MGR001 (DAF) : « facture » renvoie des cartes. READ001 (DSI) : liste de son service, « facture » → « Aucun document trouvé », conforme : 0 document « facture » à la DSI (74 documents, lecture base) | `p5-*.png` |
| P3 — dépôt | ✅ | MINFI002, « Nouveau Document » → `POST /documents/upload` 201 | `p3-depot-modale.png` |
| P4 — arbre /spaces | ✅ | MGR001 ouvre la DAF : 137 documents | `p4-mgr-spaces-daf.png` |
| P6 — import et classement | ✅ | MINFI001, import serveur : 1 prêt (règle `demo_rule_01`), 1 à revoir, import 200 | `rec-import-1-analyse.png` |
| P7 — audit | ✅ | AUDIT001 : « Registre des actions », 200 lignes, aucun bouton modifier / supprimer | `admin-AUDIT001-audit.png` |
| P8 — circuit de validation | ✅ | dépôt → circuit lancé seul → visa MGR001 → signature MINFI001 → carte « Validé » chez MINFI002 | `p8-*.png` |
| Notifications du circuit | ❌ | voir défauts N1 et N2 ci-dessous | `notif-mgr-cloche.png` |
| Administration | ✅ | MINFI001 : agents et rôles, plan de classement, structure, tableau de bord ; UNIT001 : tableau de bord ; SUPER001 : institutions, utilisateurs plateforme ; 0 erreur API | `admin-*.png` |

## Défauts

### N1 — le valideur n'est pas prévenu quand le circuit est lancé par une règle

- **Constat** : MGR001 a 3 visas « en cours » dans Tâches & Validations, mais sa cloche affiche « Aucune notification ». En base, MGR001 n'a aucune notification.
- **Cause** : `backend/app/services/gedrules_service.py` crée les étapes sans émettre `WORKFLOW_ASSIGNED`. Le lancement manuel (`workflows.py:266`) et le passage à l'étape suivante (`workflow_service.py:170`) l'émettent ; c'est pourquoi MINFI001 est bien prévenu pour la 2e étape.
- **Également sur** la release `7f0df321` (fichiers identiques).

Pour reproduire (contre-test du correctif) :

1. Se connecter en MINFI002, ouvrir « Mon Atelier » et cliquer « Nouveau Document ».
2. Déposer un fichier texte titré `<id>-visa`. La carte passe en « En Validation » sans bouton « Soumettre » : le circuit est lancé par la règle (étapes « Visa du chef de service » pour MGR001, puis « Signature finale » pour MINFI001).
3. Se connecter en MGR001, ouvrir la cloche.

- **Attendu** : « Vous avez une nouvelle tâche: valider le document '<id>-visa' (Étape: Visa du chef de service) ».
- **Obtenu** : « Aucune notification », alors que la tâche figure dans Tâches & Validations.
- **Contrôle en base** : `select count(*) from notifications n join users u on u.id = n.user_id where u.matricule = 'MGR001' and n.event_type = 'WORKFLOW_ASSIGNED';` → 0 avant le correctif, 1 attendu après.

### N2 — le déposant n'est jamais prévenu que son document est validé

- **Constat** : après la signature de MINFI001, MINFI002 ne reçoit aucune notification. En base, MINFI002 n'en a aucune.
- **Cause** : `workflow_service.py:182` émet `WORKFLOW_COMPLETED_OR_RETURNED`, alors que `notifications/listeners.py:69` écoute `WORKFLOW_COMPLETED`. L'écouteur `on_workflow_completed` n'est donc jamais appelé. Il lit en plus `owner_id`, qui est absent de l'événement émis.

Pour reproduire :

1. Faire les étapes 1 à 3 de N1.
2. En MGR001, dans Tâches, cliquer « Valider » sur la carte `<id>-visa`.
3. En MINFI001, dans Tâches, cliquer « Valider » sur la même carte.
4. En MINFI002, constater que la carte affiche « Validé », puis ouvrir la cloche.

- **Attendu** : « Le workflow pour votre document '<id>-visa' a été approuvé et terminé. »
- **Obtenu** : aucune notification.
- **Contrôle en base** : `event_type = 'WORKFLOW_COMPLETED'` pour MINFI002 → 0 avant le correctif, 1 attendu après.
- **Cas du rejet** : à décider avec le correctif (prévenir le déposant d'un document rejeté ou retourné).

## Données créées sur rec10

| Quand (22/11) | Compte | Élément |
|---|---|---|
| 15:53 | MINFI002 | document « qrec10-mwryiy0s-visa » déposé ; circuit visé par MGR001 puis signé par MINFI001 → « Validé » |
| 15:59 | MINFI001 | import serveur : document « bulletin-qrec10-mwryqgsw-pret.txt » (règle `demo_rule_01`) et fichier en attente de classement « zz-qrec10-mwryqgsw-attente.txt » |

En dehors de ces deux lignes, les passes n'ont fait que des connexions, des lectures et une analyse d'import sans validation. Ces passes ajoutent donc des connexions au journal d'audit, mais aucune autre donnée métier.

## Résumé pour le PO

1. La recette d'aujourd'hui a été faite dans un vrai navigateur sur rec10, avec les sept comptes de démonstration. Toutes les connexions avec code à usage unique fonctionnent.
2. Les correctifs du jour sont validés à l'écran : il n'y a plus de tentative WebSocket et la cloche se recharge (REC-03). Le filtre Domaines du manager est rempli (REC-05). Un fichier déjà en attente est reconnu comme doublon (REC-07). Le libellé « Fichier en attente de classement » est bien affiché (REC-14).
3. Les parcours dépôt, recherche, classement, import, audit et administration fonctionnent. Le circuit de validation va jusqu'au bout : visa du chef de service, puis signature, puis document « Validé ».
4. Un défaut bloquant pour la démonstration touche les notifications. Le valideur n'est pas averti dans la cloche quand le circuit est lancé automatiquement au dépôt. Le déposant n'est jamais averti que son document est validé. Le correctif est en préparation chez le développeur backend.
5. REC-04 (arrivée du manager dans les espaces) et REC-11 (réimport des règles) sont corrigés sur la release mais pas encore installés sur rec10. Les erreurs vues à ces endroits sont donc attendues, il ne s'agit pas de nouveaux défauts.
