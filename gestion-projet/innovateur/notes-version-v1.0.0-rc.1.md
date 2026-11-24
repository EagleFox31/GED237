# Notes de version — v1.0.0-rc.1

Les numéros entre parenthèses renvoient au suivi de l'équipe technique : on peut les ignorer.

## [1.0.0-rc.1] - 2026-11-24

Première version candidate d'E-Dossier Cameroun (GED237) pour la démonstration du 30/11 : connexion à deux facteurs, import et classement automatique, espaces par service, recherche limitée aux documents que chacun a le droit de voir, revue manuelle, cycle de validation, journal d'audit, sauvegarde et restauration.

### Fonctionnalités

- Connexion en deux temps (mot de passe puis code à usage unique) avec limitation des tentatives par compte et par adresse (#44, #73).
- Import d'un répertoire entier avec détection des doublons et classement automatique par règles (type, origine, nom de fichier, format) ; chemins d'import limités aux racines autorisées par l'administrateur (#2, #53).
- Règles de classement : création, simulation avant activation, lecture de l'année dans les noms de fichiers (#2, #76 30e63ec).
- Espaces par service : arborescence service → domaine → activité → année, filtres et pagination côté serveur (#38 ; écran #78 75f3fb6).
- Recherche plein texte limitée au périmètre de lecture de l'utilisateur ; la corbeille est exclue des résultats (#42).
- Revue manuelle des documents que les règles ne savent pas classer (#2).
- Cycle de validation : soumission à un valideur, visa ou rejet motivé, suivi des tâches en attente (#51, #66).
- Journal d'audit en lecture seule pour le profil auditeur (#2).
- Rôles et accès : collaborateur limité à son service, lecteur, manager, auditeur, administrateur ; écrans d'administration réservés aux profils autorisés (#46, #47, #50).
- Plafond de taille à l'envoi appliqué sur tous les chemins de dépôt (#52).
- Sauvegarde et restauration de la base et du stockage par scripts d'exploitation, avec attente de la santé des services (#54, #62).
- Le numéro de version est visible dans l'application (#58).
- Données de démonstration rechargeables à l'identique avant chaque séance (#70).
- Tableau de bord : tuile « Doublons refusés » (#77 ac77271, #81 3f10054).
- Règles de classement : export et import en un fichier, rejouable sans doublon (#79 96ea1fc, #84 a137d8d) ; critères sur le texte OCR et sur l'année du document (#92 aa1ff60, #95 fa26e17) ; année avec `_` dans les noms de fichiers (#76) ; espaces : filtres et pagination (#78).
- Journal d'audit : export CSV plafonné à 50 000 lignes (#80 dc4daae, #87 c6724ea) ; traçage des connexions, dépôts et imports (#98 351c82c).
- Verrou du compte pendant 15 minutes après trois codes OTP erronés, avec compte à rebours à l'écran (#83 64ade05, #88 6669f2c).
- Retour à la page quittée après une reconnexion (#97 42397a3) ; version de l'application dans la barre latérale (#94 7bea1c0) ; barre latérale repliée sous 768 px (#93 6516d29).
- Dossiers surveillés importés automatiquement par le worker (#101 3cc6e15) ; écran d'état de la surveillance (#100 187b7f7).
- Manuel d'installation (#105 b6e0004, corrigé par #107 7fa1ab8) ; mesure automatique de la disponibilité (#106 ca9953b) ; accès HTTPS local (#109 e1480c8).
- Explorateur des espaces : raccourcis clavier et clic droit étendu (#164, #173).
- Archivage : bouton « Archiver » sur un document validé ou signé, pour l'administrateur de l'institution, qui traite aussi la revue de classement (#231, #246).
- Menu « Rapports » du Manager limité à son service (#175).
- Fonctionnement sans Internet : polices, styles et avatars servis par l'application (#116, #122, #126) ; installation complète sans connexion Internet, à partir de fichiers copiés (#144).
- Jeu de démonstration : un circuit de validation et deux bordereaux de la DAF (#127).

### Corrections

- Profil de démonstration : l'institution est retrouvée par le code du ministère (#41).
- Moteur OCR et démarrage Docker durcis ; l'application refuse de démarrer si sa base de données n'est pas à jour (#1, #5, #60).
- Codes de rôle en minuscules, jeu de référence convergent entre le seed et le service de démonstration (#50).
- Import : la réponse ne reste plus bloquée quand un service interne ne répond pas (#75).
- Interface : contraste, libellés de l'Atelier, message clair en cas de trop nombreuses tentatives de connexion, accessibilité des modales et du lecteur (#45, #73).
- Rapports : les compteurs d'imports à revoir et de rangement local ne montrent que le périmètre de la personne connectée (#188).
- Les compteurs de documents et de circuits ne comptent que les documents que la personne peut voir (#176, #177).
- Tableau de bord de l'institution : les documents en corbeille ne sont plus comptés (#260).
- Reprise de la page quittée après reconnexion, liée au compte et non au profil (#123, #140).
- Recherche : aucune touche perdue dans la barre d'en-tête (#174) ; ses résultats s'ouvrent, et « Mes documents » cherche sur le serveur (#258).
- Libellés en français accentué : interface, messages du serveur, jeu de démonstration, journal d'audit, motifs de revue (#233, #257, #260, #269, #287).
- Écrans des droits et de la revue de classement : plus de texte brut du serveur ni de code technique à l'écran (#286).
- Menus : l'entrée d'administration qui ouvrait une page introuvable est retirée ; le bouton des permissions répond ; l'auditeur a son entrée « Audit » (#198, #233).
- Exploitation : l'interface redémarre après un redémarrage du serveur (#200) ; `/health` et la documentation de l'API derrière un proxy (#120) ; installation du moteur OCR relancée en cas d'échec réseau (#129).
- Rapports : « Documents en cours », « À ranger » et « Taux de traitement » sont calculés par le serveur. L'administrateur de service, le manager et l'auditeur ont l'entrée « Rapports » dans leur menu. La page de l'auditeur s'affiche sans le compteur des documents à revoir, car l'auditeur n'a pas accès à la revue. Un collaborateur ou un lecteur qui ouvre l'adresse des rapports revient à son accueil (#580).
- Tâches & Validations : le bouton dit ce qu'il fait, « Viser » pour un visa, « Signer » avec confirmation pour la signature finale (#580).
- Rapports : « En attente de… » ne compte que les étapes à traiter maintenant. Par exemple, un document qui attend encore le visa n'est plus compté « En attente de signature » (décision du PO du 23/11, #581).
- Plan de classement : un domaine désactivé n'est plus une destination. Il disparaît des filtres, les règles ne rangent plus de fichiers vers lui, et le classement manuel le refuse. Un fichier importé qui avait été analysé avant la désactivation passe en revue au lieu d'y être rangé (#586).
- La fiche « Voir le document » s'ouvre en plein écran, avec l'aperçu du fichier (#607).
- Chaque carte de « Tâches & Validations » affiche une tuile du format du document (PDF, image…). L'affichage de la carte ne lit pas le document (#609).
- Le bouton « Mettre à la corbeille » n'est plus affiché à une personne qui n'a pas le droit de supprimer le document (#612).
- Espaces : changer de filtre avant la fin du chargement n'affiche plus « Une erreur inattendue est survenue. » ni de message d'erreur (#614).
- Rangement d'un dossier sur le poste : une seule arborescence de dossiers par thème. Les fichiers de finances ne sont plus répartis entre deux dossiers (décision du PO du 24/11, #617).

### Sécurité

- Un administrateur ne peut plus attribuer un rôle plus élevé que le sien (#223).

### Droits retirés

- Les rapports de l'Admin Service ne couvrent plus que son service et ses sous-services ; les Collaborateurs n'ont plus accès aux rapports (#188, #187).
- L'Admin Service ne voit plus que son service et ses sous-services, partout : listes de documents, corbeille, recherche, statistiques, lots d'import, circuits de validation, file de classement, espaces et règles. Un document d'un autre service, ouvert par son lien, répond « introuvable ». Les règles de l'institution lui restent visibles en lecture seule (#196, #203, #358).

### Recette et CI

Cette partie s'adresse à l'équipe technique.

- Suite de fumée Playwright et parcours UAT P1–P8 joués contre la pile Docker complète (#39, #48, #55, #59, #63, #69).
- Scripts de mesure du taux de classement (C2), du temps de recherche (C3) et des compteurs de démonstration (#64, #65).
- CI proportionnée aux fichiers modifiés (impact-aware), lint et analyse de sécurité bloquants, vérification de l'intégrité des releases (#4, #17, #19, #20, #22).
- Exercice de restauration n° 1 consigné (#61).
- Scénarios préparés pour les cinq lots réouverts (#67, #71).
- Recette UAT nocturne sur un workflow Playwright réutilisable (#130) ; verrou OTP et lots V1.1 joués pour de vrai (#208) ; specs alignés sur l'interface actuelle, données du circuit isolées des compteurs de démonstration (#89, #91, #102, #108, #289, #291).
- Contrôles de CI : aucune URL externe chargée par le navigateur (#146), specs purs exécutés (#143), branches `release/**` couvertes (#206), contrôles en lecture seule avant le tag (`tag_preflight.sh`, #156).
- Capture visuelle versionnée avec garde d'écran (#249) ; substitut Redis unique pour les tests (#118) ; pile allégée et synthèse par demi-journée pour la sonde de disponibilité (#117, #142).

### Documentation

- Guide de test fonctionnel, exploitation (sauvegarde, données de démonstration), passations par rôle, dossiers de décision et fiches de lots (#3, #15, #24, #34, #36, #40, #43, #49, #57, #68, #72).
- Guides utilisateur et d'installation alignés sur la rc.1 (#292) ; installation : navigateur sans Internet, lien vers l'accès HTTPS local (#114, #115, #139) ; clé publique et vérification de la signature (#124).
- Plan et contrôles du tag rc.1 (#131, #158, #160, #226) ; recette : plan et checklists du 20 au 23/11, fiche UAT du 23/11, essai d'installation sans Internet prévu le 25/11, checklist de démonstration (#90, #96, #119, #128, #217, #244).
- Mémoire d'échecs du projet (#103, #125, #132, #178).

### Dépendances et outillage

- Node 24, mises à jour de sécurité Python et npm, portabilité des fichiers suivis (#7–#33, #37, #26, #16).

### Limites connues

Défauts relevés par les tests automatiques le 10/11 : tous sont corrigés dans cette version.

| Test | Ce que voit l'utilisateur | Statut |
|---|---|---|
| SC-AUTH-02 E1 (`auth-2fa`) | Après une session expirée, la reconnexion ramène au tableau de bord et non à la page demandée : il faut y retourner soi-même. | **corrigé** (#97 42397a3) |
| SC-AUTH-01 E3 (`auth-2fa`) | Trois codes OTP erronés verrouillent le compte 15 minutes, avec un compte à rebours à l'écran ; le déblocage anticipé passe par l'administrateur (procédure d'exploitation), écran de déblocage en V1.1. | **corrigé** (#83 64ade05 + #88 6669f2c) |
| D3 (`audit-trail`) | Le journal d'audit ne trace ni les connexions, ni les dépôts, ni les imports : seuls la revue manuelle, les consultations, les doublons refusés, la corbeille et les versions y figurent. | **corrigé** (#98 351c82c) |
| SC-V11-01 (`v11-lots`) | Tuile « Doublons refusés » du tableau de bord. | **corrigé** (#77 ac77271 + #81 3f10054) |
| SC-V11-02 (`v11-lots`) | Export puis import des règles de classement, rejouable sans doublon. | **corrigé** (#79 96ea1fc + #84 a137d8d) |
| SC-V11-03 (`v11-lots`) | Export CSV du journal d'audit, plafonné à 50 000 lignes (au-delà, affiner la période ou les filtres) ; verrou après 3 codes erronés. | **corrigé** (#80 dc4daae + #87 c6724ea ; #83 64ade05) |
| SC-V11-04 (`v11-lots`) | Les règles ne lisent ni le texte OCR ni la date du document : classement par nom de fichier et dossier seulement. | **corrigé** (#92 aa1ff60 + #95 fa26e17). Limites de #92 (restent en V1.0) : un fichier passé par la file de revue d'import que rien ne classe à l'analyse ne crée pas de document, donc il n'est pas reclassé après OCR (seuls l'ingestion de dossier et le dépôt le sont) ; à l'ingestion, les règles sont évaluées avec la portée « service » : une règle à portée « utilisateur » ne s'applique jamais à un document ingéré ; les documents classés avant cette version ne sont pas reclassés. |
| SC-V11-05 (`v11-lots`) | Aucun dossier n'est surveillé en continu : l'import se lance à la main depuis l'écran Ingestion. | **corrigé** (#101 3cc6e15 + #100 187b7f7) |

Limites hors `fixme` :

- Cycle de vie manuel : corbeille, restauration et purge par l'administrateur ; pas de durée de conservation automatique.
- Cloisonnement par profil : un collaborateur n'importe pas en masse et ne cherche que dans ses propres documents. L'import en masse, l'explorateur documentaire et la bannette de classement sont réservés à l'administrateur. C'est voulu : l'administrateur prépare, chacun ne voit que ce qui le concerne.
- Les documents mis à la corbeille ne sont plus comptés au tableau de bord de l'institution (#260), mais le compteur des circuits de validation les compte encore. Correction prévue en V1.1 (#536).
- Rangement d'un dossier sur le poste : un fichier dont le nom mêle deux thèmes (par exemple « devis climatisation salle réunion ») peut être proposé dans le mauvais dossier. Il porte alors la mention « à vérifier » : il suffit de le déplacer à la main (#617).
- Renommer ou reclasser un document ne laisse pas encore de trace dans le journal d'audit. Correction prévue en V1.1 (#250).
- Un administrateur peut désigner comme dossier de classement, à la résolution d'une revue, un dossier qui n'est pas vérifié comme appartenant à son institution. Correction prévue en V1.1 (#242).
- Pour un manager ou un lecteur, un document hors de son service répond « accès refusé » au lieu de « introuvable » : la réponse confirme que le document existe. Correction prévue en V1.1 (#247).
- Le simulateur du « Plan de classement » n'examine que les règles déjà actives (décision du PO du 22/11, SC-ADM-06 réduit en V1.0). Pour essayer une nouvelle règle : l'activer, simuler, puis la désactiver si besoin. Simuler une règle avant de l'activer est prévu en V1.1 (#547).
- Un document déjà classé et renvoyé en revue après la désactivation de son domaine ou de son activité se voit encore proposer son ancien classement. L'accepter est refusé : il faut choisir une autre destination. Correction en V1.1 (#591).
- Notifications sans temps réel (décision du PO, REC-03, #544) : la cloche se met à jour toutes les 60 secondes quand l'onglet est affiché, au retour sur l'onglet et à son ouverture. Une nouvelle notification peut donc mettre jusqu'à une minute à apparaître. Le temps réel revient en V1.1, avec une connexion qui ne fait plus passer le jeton d'accès dans l'adresse.
- Navigateurs pris en charge : Chrome 109 et plus, Firefox 115 et plus, Edge. Internet Explorer affiche une page blanche ; avant Chrome 108 et Firefox 101, la fenêtre de dépôt est coupée à 1366×768. Sur un autre poste en HTTP (port 8080), le bouton « Copier » ne fait rien, car le navigateur réserve le presse-papiers aux connexions chiffrées : copier l'adresse à la main, ou passer en HTTPS. Correction proposée en V1.1 (#523).
- Écran « Gestion AuthZ », onglet des règles : il ne montre pas les droits et indique qu'ils ne sont pas modifiables sur cette installation. Le serveur garde les droits dans un fichier de configuration ; c'est la personne qui installe qui les règle. En V1.1, la grille s'affiche en lecture seule tant que le serveur reste dans ce mode, puis devient modifiable par le seul super admin quand il passe en base de données.
- Reporté en V1.2 (décision du 17/11) : désigner un lecteur d'un autre service sans lancer de circuit ; alertes de qualité et onglet « Qualité » des rapports ; accès public en HTTPS sur un serveur distant.
- Lecture des documents scannés (OCR) : version légère seulement ; la version complète demande une machine plus puissante (DEC-2026-003).
- Les traces des tests automatiques sont gardées 14 jours. Elles contiennent un accès de test valable 30 minutes, détruit après le test ; aucun compte réel n'y figure.
- Prévu pour la V1.1 et montré à la démonstration comme une suite, pas comme livré ; aucune de ces PR n'est fusionnée dans la version :
  - remplacement pendant une absence (#445, #453) ;
  - recherche insensible aux accents (#436) ;
  - mesure des 100 000 fichiers (#473, #497) ;
  - lisibilité des badges de statut (#484) ;
  - focus clavier à la connexion (#446) ;
  - déblocage d'un compte par l'administrateur (#394, #405).

  Environ 100 PR restent en brouillon pour la V1.1, qui commence le 24/11.

### Écarts d'exploitation connus

- **HTTPS (item CDC 27)** : l'accès chiffré `https://localhost:8443` utilise un certificat créé pour le poste de démonstration ; aucun certificat public (pas de nom de domaine, démonstration sur place). Un autre poste affiche un avertissement tant que ce certificat n'y est pas installé. Le HTTP sur le port 8080 reste disponible. Livré par #109 ; décision du PO du 16/11 : la démonstration se fait en HTTPS.
- **Disponibilité (item CDC 29)** : les arrêts listés ci-dessous sont dus au poste de mesure (veille, disque), sauf un trou de 13 minutes le 21/11 (04:09–04:22 UTC) sans cause connue. Mesurée par `scripts/probe_c6.sh` (#106) du 17 au 22/11 ; relevés bruts, sans arrondi. Mesuré à ce jour :
  - **19/11, C6 verte** : 7 relevés verts consécutifs, de 21:35:19Z à 22:05:27Z, sans échec ni trou. Ils portent sur une pile construite depuis le SHA de coupe `a1c15f61`, provenance vérifiée par le contenu. Les séries lues plus tôt dans la journée mesuraient la pile de démonstration du 16/11 (`7898387b`) : elles ne sont pas retenues.
  - **20/11, trou de sonde** : aucun relevé de 06:29:52Z à 12:40:26Z sur la pile de démonstration (Docker arrêté, disque plein). Ce trou est compté comme un trou, pas comme un succès.
  - **20/11, ajout du 22/11** : deux autres interruptions le même jour sur la pile de démonstration.
    - Une coupure de 16:24:42Z à 16:30:21Z (compactage du disque Docker, accord du PO), avec un relevé en échec à 16:28:48Z (`health=000`).
    - Un trou de veille de la machine, de 16:34:35Z au 21/11 01:33:05Z (environ 9 h).
  - **21/11** : 139 relevés, tous verts (`health=200`), de 01:33:05Z à 13:18:27Z.
    - Ils portent sur la pile de démonstration du 16/11 (`7898387b`, conteneurs créés le 16/11 à 22:05Z), pas sur une pile construite depuis la coupe.
    - Le conteneur frontend a redémarré entre 11:03:05Z et 11:08:05Z, sans relevé en échec.
    - Deux trous : de 04:09:06Z à 04:22:07Z (13 min, cause non identifiée), puis de 13:18:27Z au 22/11 10:30:28Z (1 272 min, machine en veille).
    - Les trous sont comptés comme des trous, pas comme des succès.
  - **Pile mesurée pour le tag** : la pile de démonstration est mise à jour vers cette version après la recette ; cette mise à jour ajoute une courte coupure. Les relevés retenus pour le tag sont ceux de la pile mise à jour.
- **Déploiement sur serveur distant (item CDC 28)** : non livré dans la rc.1, décision du PO du 9/11 (démonstration sur place, mêmes conteneurs). La preuve d'installation retenue est l'essai d'installation sans Internet prévu le 25/11. La mise en service sur le serveur distant vient en V1.1, avec un accès par VPN seulement (#288) ; l'accès public en HTTPS suit en V1.2.
- **Volumétrie (item CDC 8)** : 420 documents mesurés ; les 100 000 fichiers du cahier des charges sont mesurés en décembre.

### Ce qui se règle où

| À l'écran | Sur le serveur, par la personne qui installe |
|---|---|
| Institutions, leur organisation et leur premier administrateur (« Institutions ») | Mots de passe techniques et clé de sécurité |
| Comptes (« Utilisateurs ») | Durée des sessions, nombre d'essais de connexion, taille maximale d'un envoi |
| « Gestion AuthZ » : les droits ne s'y règlent pas dans cette version (voir les Limites connues) | Droits des rôles (fichier `policy.csv`) |
| Affichage du menu (« Paramètres ») | Sauvegardes et restaurations |
| Côté Admin Institution : plan de classement, règles de rangement, modèles, espaces | Adresse et port de l'application |

Les mots de passe techniques ne passent jamais par l'écran. En V1.1, la durée des sessions, le nombre d'essais de connexion et la taille maximale d'un envoi passent à l'écran, et la grille des droits s'affiche ; elle devient modifiable par le seul super admin quand le serveur passe en base de données. Détail des réglages du serveur : `DOCS/exploitation/installation.md` § 3.

### Dépendances

Gel des dépendances jusqu'à la démonstration du 30/11 : les mises à jour proposées automatiquement (#110 à #113, #29, #30, #56) ne sont pas fusionnées ; reprise une par une après la démonstration (`plans/note-gel-dependances-rc1.md`).

### Retour arrière (à valider par un rejeu avant le tag)

1. Avant toute mise à jour : `bash ops/backup.sh` (dossier `backups/ged237-<horodatage>`).
2. Revenir au tag précédent : `docker compose down`, `git checkout <tag précédent>`.
3. Restaurer les données **de la sauvegarde d'avant la mise à jour** : `docker compose up -d postgres redis`, puis `bash ops/restore.sh backups/ged237-<horodatage> --wipe`, puis `docker compose up -d --build`.
4. Contrôler : `curl -s http://localhost:8080/health` (version attendue = tag précédent) et `docker compose exec api alembic current`.

On ne « descend » pas les migrations à la main : deux migrations de réparation (`a7d9e2f4c6b8`, `b8e1f3a5c7d9`) sont volontairement à sens unique (`downgrade` vide), la restauration de la sauvegarde est le seul retour arrière garanti. Cette procédure découle de `DOCS/exploitation/sauvegarde-restauration.md` et de `installation.md` § 6 ; la sauvegarde et la restauration (étapes 1 et 3) ont été rejouées le 23/11 sur la release d12c4c02 : comptages et fichiers identiques, restauration en 8 s ; l'enchaînement complet avec retour au tag précédent (étapes 2 et 4) n'a pas été rejoué.

---

## Ce qui a changé du 17 au 19/11

70 corrections et ajouts (`2f15b6e` → `a1c15f61`), sans changement de la base de données (migration de tête : `a7c8d9e0f1b2`). Les lignes des sections ci-dessus qui en dépendent sont à jour.

- **Corbeille et doublons** : corbeille avec restauration et purge selon les droits (#152, #181) ; vue des doublons, qui garde un document et met les autres à la corbeille (#171, #199) ; entrée de menu cachée sans droit de corbeille (#492) ; suppression définitive réservée au droit correspondant (#345) ; un propriétaire ne peut pas mettre à la corbeille un document en cours de validation (#464).
- **Circuit de validation** : motif de rejet, renvoi après correction, émetteur et compteurs (#438, #502) ; un seul critère pour les tâches de l'utilisateur (#429) ; nombre de tâches en attente sur le menu (#442) ; l'assigné lit le document hors de son service (#340) ; une ligne de journal par visa, validation ou rejet (#515).
- **Droits** : l'administrateur d'unité est limité à son service et à ses sous-services (#203, #358, #360) ; les accès de connexion sont mieux contrôlés (#474) ; session révoquée à la déconnexion (#479) ; plus de déconnexion sur une coupure réseau (#410) ; profils de démonstration masquables à la connexion (#422, #425).
- **OCR et import** : Tesseract par défaut, RapidOCR pour les photos et formulaires, EasyOCR hors ligne et désactivé par défaut (#325, #350, #365, #368, #374) ; relance de l'OCR d'un document (#369) ; classement à l'import des fichiers que l'OCR ne lit pas (#480) ; un fichier stocké par envoi, noms longs tronqués (#319, #321) ; contrôle de la taille et du format avant l'envoi, extraits de recherche (#423, #460).
- **Revue de classement** : passage au fichier suivant après une décision (#420) ; revue ouverte sur tous les chemins qui la demandent (#485).
- **Écrans et accessibilité** : commandes sans action retirées ou branchées, dialogues maison au lieu des fenêtres natives, libellés relus (#314, #324, #334, #336, #337, #339, #341, #346, #348, #364, #390, #412, #427, #430, #432) ; accès clavier aux cartes, à la zone de dépôt et aux dialogues (#441) ; boutons Annuler et Envoyer visibles sur petit écran (#450) ; anneau de focus net (#499).
- **Exploitation** : sauvegarde et restauration plus sûres (#482) ; import des images hors ligne (#477) ; résumé des relevés de disponibilité (#498) ; manuels d'installation et d'exploitation (#327, #328, #375, #408, #409).
- **Recette et CI** : scénario de démonstration de bout en bout (#356, #363, #406) ; tests unitaires du frontend (#421) ; CI backend en 4 parties et sans double passage (#472, #489, #490) ; leçons (#317, #415, #461).

Au 17/11 au soir (`main` 2f15b6e) : toutes les PR prévues avant le gel sont fusionnées, dont #99, #100 et #109 ; état de référence : `plans/releve-coupure-19-11.md`.
