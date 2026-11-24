# Séries de vidéos : fonctionnalités et profils — liste, budget de voix, ordre de production

Date : 2026-11-24 — Version décrite : V1.0 (`release/v1.0.0`, 46617e38) — Statut : **proposition, à valider par le PO.** Rien n'est tourné, aucune voix n'est générée.

Demandes du PO du 24/11, transmises par O :

- une vidéo par fonctionnalité, au-delà des quatre existantes ;
- une vidéo par profil, en trois temps ;
- un ordre de production face au quota de voix.

La vidéo 0 « Présentation » est dans `video-0-presentation.md`.

## 1. Repères de calcul

- **Caractères :** texte dit, espaces compris, guillemets exclus. C'est la convention de `narration.md`, vérifiée par script sur la vidéo 1 (1 513 caractères).
- **Durée de voix :** caractères ÷ 14,4 (repère mesuré sur la première voix de la vidéo 1).
- **Durée de vidéo :** durée de voix × 1,15. Cela couvre la marge d'au moins 1 s par plan et les résultats tenus à l'écran (règle de rythme du PO du 23/11).
- **Ton :** celui des quatre vidéos validées le 24/11 :
  - phrases courtes, mots de liaison ;
  - étapes numérotées (« Premièrement… ») ;
  - connexion montrée en une réplique ;
  - fin sur « Demandez une présentation. ».
- **Les chiffres de ce document sont des estimations,** faites à partir de la structure de chaque vidéo. Les vrais comptes se font par script sur le texte écrit, après validation du PO.

## 2. Série A : vidéos par fonctionnalité

### Les quatre existantes (rappel)

| N° | Vidéo | Compte | Caractères | État |
|---|---|---|---|---|
| 1 | Rangement | MINFI001 | 1 513 | Texte validé ; à retourner après le correctif de F |
| 2 | Recherche | MGR001 | 1 172 | Texte validé ; tournée le 24/11 |
| 3 | Validation | MGR001, MINFI001, MINFI002 | 1 324 | Texte validé ; tournée |
| 4 | Rapports | MINFI001 | 1 254 | Texte validé ; pas tournée |

Total : 5 263 caractères.

### Liste de départ de O, corrigée d'après la V1.0

Relevé fait sur `release/v1.0.0` : menus (`frontend/components/Sidebar.tsx`, `frontend/profiles/tenant-admin/menuConfig.ts`), écrans (`TrashPage.tsx`, `DuplicatesPage.tsx`, `DocumentDetailModal.tsx`) et guide par profil (`DOCS/GUIDE_UTILISATEUR_PAR_PROFIL_GED237.md`).

| Proposition de O | Ce qu'il y a réellement en V1.0 | Correction |
|---|---|---|
| Déposer un document et ses versions | « Nouveau Document » (titre, catégorie, mots-clés, fichier), puis « Soumettre » au valideur. La fiche montre le numéro de version et l'onglet « Historique ». **Aucun bouton ne dépose une nouvelle version**, et restaurer ou comparer deux versions est prévu en V1.2 (`plan-v1.2.md`, élément 8). | Devient « **Déposer un document et l'envoyer en validation** ». Les versions ne sont pas promises. |
| Import en masse dans le serveur | « Import en masse », choix « Importer dans le Serveur de l'Application », puis « Juste les ranger » ou « Les ranger et lancer le circuit ». Les doublons sont refusés. Les documents que l'application ne sait pas ranger vont dans « Ma bannette ». | Gardée. Elle montre aussi « Ma bannette », la suite naturelle de l'import. |
| Corbeille et restauration | Écran « Corbeille » : « Restaurer » pour tous ; « Supprimer définitivement » et « Vider la corbeille » pour le Super Admin seul (DEC-2026-006). Page « Doublons » à côté. | Gardée. Elle devient « **Corbeille, restauration et doublons** ». |
| Mise en service par l'administrateur (utilisateurs, services, catégories) | Dans l'ordre du guide : « Structure hiérarchique » (services, bureaux), « Agents & Rôles », « Traitement des documents » (types de documents, circuits de validation, règles d'aiguillage, simulateur), « Plan de classement ». Les « catégories » s'appellent « Types de documents » à l'écran. | Gardée, avec les libellés de l'écran. |
| Journal des actions pour l'auditeur | « Registre Des Actions » : filtres, tri par date, « Exporter (CSV) » jusqu'à 50 000 lignes. | Gardée. |
| Bibliothèque locale | « Bibliothèque locale » : recherche dans les rangements passés et historique, avec téléchargement du résultat. Elle touche de près la vidéo 1. | Gardée, en dernier. |

### Les six nouvelles vidéos

| N° | Vidéo | Compte montré | Ce qu'elle prouve | Caractères (≈) | Durée (≈) |
|---|---|---|---|---|---|
| A5 | Déposer un document et l'envoyer en validation | MINFI002 (Rosine, collaboratrice) | Déposer, puis soumettre au visa, puis suivre l'état | 1 200 | 1 min 35 |
| A6 | Importer des archives dans le serveur, puis « Ma bannette » | MINFI001 (Marie, administratrice de l'institution) | Un dossier entier entre d'un coup ; les cas douteux attendent dans une bannette | 1 500 | 2 min |
| A7 | Corbeille, restauration et doublons | MINFI001 | Une erreur se rattrape ; un fichier en double est refusé | 1 100 | 1 min 30 |
| A8 | Mise en service de l'institution | MINFI001 | Services, comptes, circuits et plan de classement, réglés à l'écran | 1 700 | 2 min 15 |
| A9 | Journal des actions | AUDIT001 (auditeur) | Qui a fait quoi, et quand ; export du journal | 1 100 | 1 min 30 |
| A10 | Bibliothèque locale | MINFI001 | Retrouver et télécharger un rangement passé | 1 000 | 1 min 20 |

**Total série A (nouvelles) : ≈ 7 600 caractères.**

À relever avant l'écriture du texte :

- **A7 :** qui voit la page « Doublons » (condition `canDelete || canTrashOwn` dans `Sidebar.tsx`) ; le texte de l'écran vide de la corbeille.
- **A8 :** la mise en service modifie les données. On la tourne donc sur la pile jetable, puis on la remet à zéro (même règle que les vidéos 2 à 4, décision de O du 24/11).

## 3. Série B : vidéos par profil

### Structure demandée par le PO (24/11)

Chaque vidéo suit trois temps, dans cet ordre :

1. **Le profil :** qui il est et son rôle dans l'institution.
2. **Son institution et son périmètre :** ce qu'il voit, ce qu'il peut faire, ce qu'il ne peut pas faire (menu et « Bon à savoir » du guide).
3. **Sa journée typique :** connexion, puis ses « 3 gestes » du guide, montrés à l'écran.

Elle se termine par « Demandez une présentation. ».

### Estimation par profil

T1, T2 et T3 sont les trois temps. Les estimations partent du guide par profil : nombre d'entrées du menu, nombre de limites à dire, et trois gestes montrés pas à pas avec la connexion.

| N° | Profil | Compte de démo | T1 | T2 | T3 | Caractères (≈) | Durée (≈) |
|---|---|---|---|---|---|---|---|
| B1 | Super Admin | SUPER001 (institution MINFI choisie à la connexion) | 300 | 650 (10 entrées de menu, « ce qui se règle où ») | 750 (ouvrir une institution, « Utilisateurs », « Audit ») | 1 700 | 2 min 15 |
| B2 | Admin Institution | MINFI001 (Marie) | 300 | 900 (13 entrées de menu, mise en service en 6 étapes) | 900 (« Ma bannette », « À distribuer », « Tableau de bord ») | 2 100 | 2 min 50 |
| B3 | Admin Service | UNIT001 (Paul, administrateur d'unité de la DRH ; relevé dans `backend/scripts/seed_db.py`) | 250 | 450 (5 entrées de menu, imports confiés à l'Admin Institution) | 600 (indicateurs du service, « Mes Documents », « Tâches & Suivi ») | 1 300 | 1 min 45 |
| B4 | Responsable | MGR001 (Célestin) | 250 | 550 (6 entrées, « l'action dépend du circuit », rapports limités au service) | 800 (viser, rejeter avec motif, « Rapports ») | 1 600 | 2 min 10 |
| B5 | Collaborateur | MINFI002 (Rosine) | 250 | 450 (3 entrées, ne voit que ses documents, « déposer ne valide pas ») | 800 (déposer, soumettre, suivre) | 1 500 | 2 min |
| B6 | Lecteur | READ001 (Emmanuel, lecteur à la DSI) | 250 | 350 (3 entrées, aucun bouton d'action) | 500 (chercher, ouvrir, « Ma Bibliothèque ») | 1 100 | 1 min 30 |
| B7 | Auditeur | AUDIT001 | 250 | 450 (6 entrées, lecture seule, limites de l'export) | 800 (filtrer, reconstituer, exporter) | 1 500 | 2 min |

**Total série B : ≈ 10 800 caractères**, pour environ 14 min 20 de vidéo.

Points à vérifier avant d'écrire le texte de la série B :

- **Version du guide.** Le guide décrit la `v1.0.0-rc.1`, et la V1.0 a changé depuis. Par exemple, le guide dit que la corbeille n'a pas d'écran, alors que `release/v1.0.0` en a un. Chaque menu et chaque libellé se relèvent sur `release/v1.0.0`, avec le compte du profil, avant d'écrire.
- **Limites dites en T2.** Le T2 dit ce que le profil ne peut pas faire, sans montrer d'écran verrouillé ni de défaut. Exemple : « Ranger / Importer » affiche « Bientôt disponible » pour l'Admin Service et l'Auditeur. La voix dit « les imports passent par l'administrateur », et l'écran verrouillé n'est pas filmé.
- **Ce que chaque profil voit, en V1.0.** Relevé dans `backend/app/api/v1/endpoints/documents.py` (l. 107 à 109) sur `release/v1.0.0`, règle identique pour la recherche (`search.py`) :
  - Super Admin et Admin Institution : toute l'institution ;
  - Admin Service : son unité et les unités qui en dépendent. L'écart du guide rc.1 (« il voit toute l'institution ») est corrigé en V1.0, et B3 peut le dire ;
  - Responsable et Lecteur : leur unité seulement ;
  - Collaborateur : ses propres documents.
- **B6, recherche du lecteur.** READ001 est rattaché à la DSI : il ne voit que les documents de la DSI. Il ne trouve aucun résultat pour « transmission », mais « courrier » lui en donne 4, déjà observés par B sur le lot « vidéos » (`roles-et-donnees.md`). On tourne donc avec « courrier ». Le corpus de la DSI (`backend/scripts/demo_dataset.py`) contient aussi des dossiers « maintenance » et « incidents » ; ces mots sont à essayer lors du tournage, sans garantie à ce stade.
- **Données modifiées.** B1 (ouvrir une institution) et B2 (« À distribuer ») changent les données. On les tourne sur la pile jetable, puis on la remet à zéro.

### Recoupements entre les séries A et B

Les deux séries montrent parfois les mêmes gestes avec le même compte. Les durées et les caractères ci-dessus ne retirent rien : chaque vidéo est comptée en entier, comme le PO le demande.

| Vidéo de fonctionnalité | Vidéo de profil | Ce qui se recoupe | Économie possible, sans retirer de contenu |
|---|---|---|---|
| A5 Déposer et soumettre | B5 Collaborateur, T3 | Les trois gestes | Mêmes plans tournés une seule fois ; voix différente |
| A9 Journal des actions | B7 Auditeur, T3 | Filtrer, reconstituer, exporter | Mêmes plans ; voix différente |
| A8 Mise en service | B2 Admin Institution, T2 | La mise en service, citée en B2 et montrée en A8 | B2 la cite en une phrase et renvoie à A8 : ≈ 400 caractères de moins en B2 (à décider par le PO) |
| A6 Import et « Ma bannette » | B2 Admin Institution, T3 | « Ma bannette » | Mêmes plans |

Le tournage est donc plus court que la somme des vidéos. Le quota de voix, lui, ne baisse que si le PO accepte qu'une vidéo de profil renvoie à une vidéo de fonctionnalité.

## 4. Budget de voix et dépassement

| Lot | Caractères (≈) |
|---|---|
| Vidéo 0 | 1 827 (compté par script) |
| Série A, six nouvelles vidéos | 7 600 |
| Série B, sept profils | 10 800 |
| **Total des nouvelles vidéos** | **20 227** |
| Quota restant jusqu'au 6/12 (chiffre de O) | ≈ 19 000 |
| **Dépassement** | **≈ 1 230** |

Le total dépasse aussi le plafond de 17 000 caractères fixé dans le message précédent de O, de ≈ 3 230 caractères.

**Réponse de O (24/11) :** les voix des vidéos 1 à 4 sont déjà générées et décomptées. Les ≈ 19 000 caractères sont nets. O relit le compteur avant toute génération.

- On garde 500 caractères de marge pour une réplique à refaire : il reste donc ≈ 18 500 caractères utilisables jusqu'au 6/12.
- Le dépassement est de ≈ 1 230 caractères face au quota, et de ≈ 1 730 face à la part utilisable.

Rien n'est raboté pour tenir le quota. L'ordre ci-dessous dit ce qui sort avant le 30/11, avant le 6/12, puis après.

## 5. Ordre de production proposé

Principe : avant la démo du 30/11, on produit la vidéo d'ensemble et les profils joués pendant la démo (administratrice, chef de service, agent). Ensuite, on produit ce qui sert le plus au déploiement chez le client : l'import, la mise en service, l'auditeur.

### Ordre retenu par O (24/11) : les voix des vidéos 1 à 4 sont déjà décomptées

La vague 1 est une hypothèse, à faire valider par le PO. Avec 18 127 caractères à la fin de la vague 2, il reste ≈ 870 caractères avant le quota, dont les 500 de marge.

| Vague | Vidéos | Caractères | Cumul |
|---|---|---|---|
| 1, avant le 30/11 | Vidéo 0 ; B2 Admin Institution ; B4 Responsable ; B5 Collaborateur | 7 027 | 7 027 |
| 2, du 30/11 au 6/12 | A6 Import et bannette ; A8 Mise en service ; A5 Déposer ; B7 Auditeur ; B1 Super Admin ; B3 Admin Service ; B6 Lecteur ; A7 Corbeille | 11 100 | 18 127 |
| 3, après le 6/12 (nouveau quota) | A9 Journal des actions ; A10 Bibliothèque locale | 2 100 | — |

### Ordre écarté (pour mémoire) : les voix des vidéos 1 à 4 restaient à générer

Ce cas ne s'applique pas : O a confirmé le 24/11 que ces voix sont déjà générées.

| Vague | Vidéos | Caractères | Cumul |
|---|---|---|---|
| 1, avant le 30/11 | Vidéos 1 à 4 ; vidéo 0 ; B2 ; B4 ; B5 | 12 290 | 12 290 |
| 2, du 30/11 au 6/12 | A6 ; A8 ; B7 ; A5 | 5 900 | 18 190 |
| 3, après le 6/12 | B1 ; B3 ; B6 ; A7 ; A9 ; A10 | 7 300 | — |

Dans l'ordre retenu :

- **A9 passe après B7**, parce qu'elle en reprend les plans.
- **A10 passe en dernier**, parce qu'elle est la plus proche de la vidéo 1.
- **Le tournage n'attend pas le quota.** Les plans de la vague 3 peuvent se tourner dès la vague 2, sur la même pile. Seule la voix attend le 6/12.

### Charge de tournage, hors voix

- Il faut les mêmes piles et les mêmes remises à zéro que pour les vidéos 2 à 4.
- Les comptes et le mot de recherche sont relevés (section 3) : SUPER001 pour B1, UNIT001 pour B3, « courrier » pour B6.

## 6. Questions pour le PO (via O)

1. **Listes.** Validez-vous la série A corrigée (six vidéos), et la série B en trois temps pour les sept profils ?
2. **Renvois entre séries.** Acceptez-vous que la vidéo de l'Admin Institution (B2) cite la mise en service en une phrase, puis renvoie à la vidéo A8 ? Cela économise ≈ 400 caractères, sans retirer la mise en service de la série.
3. **Ordre.** Validez-vous la vague 1 avant le 30/11 : vidéo 0, Admin Institution, Responsable et Collaborateur ?
