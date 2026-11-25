# Vidéo 0 — Présentation d'E-Dossier : cadrage, narration et plan des images

Date : 2026-11-24 — Version décrite : V1.0 (`release/v1.0.0`, 46617e38) — Rédigée par : équipe produit, scénarisation — Statut : **premier jet, à valider par le PO.** Rien n'est tourné, aucune voix n'est générée.

Demande du PO (24/11, transmise par O) : une vidéo de présentation générale, en plus des vidéos par fonctionnalité. Elle doit dire :

- ce qu'est l'application et ce qu'elle permet de faire ;
- les gains, les profils et le public cible ;
- les façons de l'utiliser ;
- les améliorations à venir.

Les vidéos par fonctionnalité (série A) et les vidéos par profil (série B) sont dans `series-videos.md`, avec le budget de caractères et l'ordre de production.

## 1. Fiche de cadrage

### Objectif

- **Ce que la vidéo doit provoquer :** une demande de présentation.
- **Comment on saura qu'elle a réussi :** le visiteur clique sur « Demander une présentation », ou le prospect qui reçoit la vidéo par messagerie répond.
- **Son rôle dans la série :** c'est la porte d'entrée. Elle donne la vue d'ensemble en 2 minutes, puis chaque vidéo par fonctionnalité prouve une promesse en détail.

### Public

- **Public principal :** un décideur non technique, par exemple un directeur, un secrétaire général ou un responsable de service, dans une administration ou une entreprise camerounaise.
- **Ce qu'il sait du produit :** rien. Il n'a rien installé.
- **Ce qu'il cherche :** savoir en 2 minutes si l'outil règle son problème, qui s'en sert, et comment on l'installe.
- **Où il regarde :** sur la page d'accueil, depuis un ordinateur ; ou sur téléphone, dans la messagerie.

### Message

- **La phrase qu'il doit pouvoir répéter :** « E-Dossier range nos documents, les retrouve en un mot et les fait valider sans courir de bureau en bureau. »
- **Douleurs reprises de la fiche des vidéos 1 à 4** (`fiche-cadrage.md`, section « Message ») : fichiers en vrac, document introuvable, document qui attend sur un bureau, activité du service invisible.

### Format

| Élément | Valeur |
|---|---|
| Canal | Page d'accueil (lecture au clic, avec le son), plus la même vidéo envoyée par messagerie |
| Durée cible | 2 min à 2 min 30 (demande du PO) |
| Voix | Texte de la section 2. Un narrateur qui parle au spectateur (« vous »), car aucune personne n'agit à l'écran du début à la fin |
| Caractères | 1 827, pour un plafond de 2 200 (détail en section 2) |
| Durée de voix estimée | ≈ 127 s au repère de 14,4 caractères par seconde (`narration.md`), soit ≈ 2 min 20 avec les marges d'au moins 1 s par plan et les cartons tenus 2 s |
| Résolution | 1440 × 900, interface à 125 %, comme les vidéos 1 à 4 |
| Sous-titres | Fichier WebVTT sur la page ; sous-titres incrustés dans la version messagerie (même règle que les vidéos 1 à 4) |
| Poids | ≈ 10 Mo à ≈ 550 kbit/s, sous la limite basse de 16 Mo retenue pour la messagerie |

### Ce qui ne doit jamais apparaître

Mêmes règles que les vidéos 1 à 4 (`fiche-cadrage.md`, section « Environnement et données ») : ni matricule, ni mot de passe, ni adresse électronique de compte, ni barre d'adresse, ni chemin du poste de tournage. La mention « Données fictives de démonstration » reste visible sur les plans tirés de l'application.

### Garde-fous propres à cette vidéo

- **Aucun gain chiffré.** Aucune mesure de temps gagné n'a été faite sur le produit. Les gains sont dits sans nombre : moins de temps à chercher, moins de relances, une trace de chaque décision.
- **Améliorations à venir : seulement ce qui est décidé.** Voir la section 4.
- **Pas de promesse sur une fonction absente de la V1.0.** Chaque phrase de la narration est rattachée à un écran de la V1.0 dans la section 3.

## 2. Narration (premier jet)

Ton : celui des quatre vidéos validées le 24/11, avec des phrases courtes et des mots de liaison (« d'abord », « ensuite », « puis », « enfin », « ainsi »). Ce texte est à valider par le PO. Après validation, il est recopié dans `voix/narration.json`, sous les répliques `s0-presentation-*`.

| Réplique | Texte | Caractères |
|---|---|---|
| `s0-presentation-p01` | « Voici E-Dossier, une application pour gérer les documents d'une administration. Elle les range, elle les retrouve, et elle les fait circuler, du dépôt jusqu'à la signature. » | 172 |
| `s0-presentation-p02` | « Car aujourd'hui, dans beaucoup de bureaux, les fichiers s'entassent sur les ordinateurs, les courriers se perdent dans les armoires, et personne ne sait où en est un dossier. » | 174 |
| `s0-presentation-p03` | « D'abord, E-Dossier range. Vous lui montrez un dossier en désordre, et elle classe chaque fichier par thème, puis par année. » | 123 |
| `s0-presentation-p04` | « Ensuite, elle retrouve. Vous tapez un seul mot, et la liste se réduit aussitôt aux bons documents. » | 98 |
| `s0-presentation-p05` | « Puis, elle fait valider. Le document part tout seul chez le chef de service, qui le vise, puis chez la responsable, qui le signe. Et l'agent est prévenu dès que c'est fait. » | 172 |
| `s0-presentation-p06` | « Enfin, elle rend des comptes. Les responsables voient l'activité de chaque service. De plus, chaque action est inscrite dans un journal, que l'auditeur peut consulter. » | 167 |
| `s0-presentation-p07` | « Chacun y trouve sa place. L'agent dépose ses documents et suit leur avancement. Le chef de service vise. L'administrateur organise les services et les comptes. Le lecteur consulte, et l'auditeur contrôle. Ainsi, chacun ne voit que ce qui le concerne. » | 250 |
| `s0-presentation-p08` | « E-Dossier s'adresse aux ministères, aux administrations et aux entreprises qui traitent chaque jour beaucoup de courriers et de dossiers. » | 137 |
| `s0-presentation-p09` | « Elle s'utilise depuis un simple navigateur, sur les ordinateurs du bureau. Elle s'installe sur un serveur de votre administration, dans votre propre réseau. Et pour ranger un dossier de votre ordinateur, rien n'est envoyé : les fichiers restent chez vous. » | 255 |
| `s0-presentation-p10` | « Résultat : moins de temps perdu à chercher, moins de relances d'un bureau à l'autre, et une trace de chaque décision. » | 117 |
| `s0-presentation-p11` | « Et E-Dossier continue d'évoluer. La prochaine étape prévue : une preuve vérifiable, attachée à chaque signature. » | 112 |
| `s0-presentation-p12` | « Pour la voir en action, demandez une présentation. » | 50 |

**Total : 1 827 caractères**, sous le plafond de 2 200.

- Le compte est fait par un script et se lit ainsi : espaces compris, guillemets exclus.
- Le même script redonne bien les 1 513 caractères de la vidéo 1 dans `narration.md` : c'est donc la même façon de compter.
- La marge de 373 caractères couvre les ajouts possibles des questions 2 et 3 de la section 5.

### Choix d'écriture à valider

- **« Elle » pour l'application.** Le spectateur entend « E-Dossier », puis « elle ». Si le PO préfère « l'application » partout, le texte prend environ 60 caractères de plus et reste sous 2 200.
- **p07, profils.** La vidéo 0 cite cinq profils en une phrase chacun. Le détail de chaque profil est dans sa propre vidéo (`series-videos.md`, série B).
- **p09, façons de l'utiliser.** Le texte dit « installée sur un serveur de votre administration », sans dire « sans Internet ». En V1.0, l'application sert ses polices et ses styles sans Internet (#116, #122, #126) et s'installe hors ligne (#144). En revanche, le code de connexion n'est encore envoyé par aucun canal : c'est le travail de #154, en V1.1. Promettre « sans Internet » serait donc vrai pour l'installation, mais pas encore pour la connexion de tous les comptes. Voir la question 2 de la section 5.
- **p09, usage en ligne.** Le texte ne parle pas d'un usage en ligne hébergé par l'éditeur. Le site public sert de démonstration, et aucune offre hébergée n'est décrite dans le dépôt. Voir la question 3 de la section 5.
- **p05, « la responsable ».** C'est la même personne que dans la vidéo 3 (Marie, qui signe). Si le plan vient d'une autre prise, le mot passe au masculin.

## 3. Plan des images

Règle : on réutilise d'abord les plans déjà tournés des vidéos 1 à 4. Les cartons de titre couvrent le reste : texte court sur fond plein, même police que les intertitres, six mots au plus.

État des prises au 24/11 :

| Vidéo | Prise | Utilisable pour la vidéo 0 ? |
|---|---|---|
| 1 — Rangement | prise 2 (`prises/accueil-v1-prise2.webm`) | Oui pour p03, mais à remplacer : les plans E1 à E7 seront retournés après le correctif de F (`narration.md`, « Point à recaler ») |
| 2 — Recherche | prise 3, tournée le 24/11 (91 s) | Oui |
| 3 — Validation | prise 2, tournée (101,5 s) | Oui |
| 4 — Rapports | aucune prise | Non, tant qu'elle n'est pas tournée |

| Réplique | Durée de voix (≈) | Images | Source | Nouveau tournage ? |
|---|---|---|---|---|
| p01 | 12 s | Carton « E-Dossier », puis l'accueil de l'application après connexion | Carton ; plan d'accueil tiré de la vidéo 2 ou 3 (écran après connexion) | Non |
| p02 | 12 s | Dossier du poste en vrac (33 fichiers) | Vidéo 1, plan E2 | Non (plan à retourner avec la vidéo 1 de toute façon) |
| p03 | 9 s | Aperçu du rangement, puis dossier rangé | Vidéo 1, plans E5 à E7, accélérés | Non |
| p04 | 7 s | Saisie de « transmission », la liste se réduit | Vidéo 2, plans E3 et E4 | Non |
| p05 | 12 s | « Viser », « Signer », puis la cloche de l'agent | Vidéo 3 : visa, signature, notification | Non |
| p06 | 12 s | Rapports, onglet « Synthèse » ; puis le journal des actions | Vidéo 4 (pas encore tournée) ; journal : **aucun plan** | **Oui**, voir ci-dessous |
| p07 | 17 s | Carton à sept vignettes : Agent, Chef de service, Administrateur, Lecteur, Auditeur (et Super Admin, Admin Service en petit) | Carton | Non |
| p08 | 10 s | Carton « Ministères, administrations, entreprises » | Carton | Non |
| p09 | 18 s | Carton « Un navigateur, votre serveur, votre réseau », puis le choix « Ranger sur mon poste » | Carton ; vidéo 1, plan E4 | Non |
| p10 | 8 s | Carton à trois lignes : « Moins de recherche », « Moins de relances », « Chaque décision tracée » | Carton | Non |
| p11 | 8 s | Carton « À venir : preuve de signature vérifiable » | Carton | Non |
| p12 | 4 s | Carton de fin « Demandez une présentation » | Carton (le même que les vidéos 1 à 4) | Non |

Durée totale estimée : ≈ 129 s de voix plus ≈ 1 s de marge par plan, soit **≈ 2 min 20**.

### Ce qui exigerait un nouveau tournage

1. **Rapports (p06).** La vidéo 4 n'est pas tournée. Deux cas :
   - elle est tournée avant le montage de la vidéo 0 : on prend son plan « Synthèse » ;
   - sinon, on prend une capture fixe de l'onglet « Synthèse » avec le compte de l'administrateur, à 1440 × 900, avec un léger zoom au montage. Cela demande 5 minutes sur la pile de tournage, pas une prise complète.
2. **Journal des actions (p06).** Aucune vidéo existante ne montre la page « Registre Des Actions » de l'auditeur (`AUDIT001`). Il faut un plan de 5 s : la liste, puis un filtre. Ce plan sert aussi à la vidéo du profil Auditeur (`series-videos.md`, B7) ; on le tourne une seule fois pour les deux.
3. **Vidéo 1.** Les plans E2, E5 à E7 et E4 seront retournés après le correctif de F (une seule nomenclature de dossiers). La vidéo 0 prend la nouvelle prise ; ce n'est pas un tournage en plus.

Tout le reste se fait avec des plans existants ou des cartons.

## 4. Améliorations à venir : ce qui est décidé, ce qui ne l'est pas

### Signature : décidée pour la V1.2

- **Source :** ticket #600, « v1.2 : preuve de signature vérifiable ». Le PO a retenu le principe le 23/11 : attacher aux signatures une preuve vérifiable, en V1.2, après la démo du 30/11. Rien en V1.0 ni en V1.1.
- **Ce qui reste ouvert (#600) :** le montage technique, et surtout la **valeur juridique au Cameroun** de cette preuve. Un ADR doit trancher ces points après le 30/11.
- **Conséquence pour la narration :** la réplique p11 dit « une preuve vérifiable, attachée à chaque signature ». Elle ne dit ni « signature électronique qualifiée » ni « valeur légale », car ce n'est pas tranché. Elle ne cite aucune date.
- Le format de preuve vient d'un autre produit de l'éditeur. Son nom n'apparaît pas à l'écran.

### Blockchain : aucune décision, rien à l'écran

Recherche faite le 24/11 :

| Où | Résultat |
|---|---|
| Code, documentation et dossiers de gestion de `main` (`git grep`) | Aucune occurrence |
| Tickets et PR GitHub, ouverts et fermés | Aucune occurrence |
| Branches distantes | Aucune occurrence |
| Passations | Deux mentions seulement : la demande du PO transmise par O le 24/11, et une note de l'innovateur du 17/11 (« question de l'utilisateur sur la blockchain : non retenue ; chaînage d'empreintes du journal si besoin de preuve d'intégrité ») |
| Code du journal d'audit | Aucun chaînage d'empreintes (`previous_hash` ou équivalent absent de `backend/app`) |

**Recommandation :** ne pas parler de blockchain dans la vidéo. Ce serait promettre à l'écran une fonction qui n'est ni décidée, ni instruite, ni chiffrée.

Si le PO veut une promesse d'intégrité, voici ce qui est vrai en V1.0 et peut se dire :

- chaque action est inscrite au journal ;
- l'auditeur le consulte en lecture seule et l'exporte (réplique p06).

Une preuve d'intégrité plus forte du journal (chaînage des empreintes, sans blockchain) serait une décision à instruire pour la V1.2 ou après. Elle ne serait pas une phrase de cette vidéo.

### Autres améliorations : non citées

D'autres évolutions sont planifiées en V1.1 ou en V1.2 (par exemple la délégation pendant une absence, DEC-2026-007, ou l'envoi du code de connexion par e-mail, #154). La vidéo n'en cite aucune, pour deux raisons :

- elles parlent moins à un décideur que la signature ;
- leur date peut encore bouger, et la vidéo restera en ligne plus longtemps que ces dates.

## 5. Questions pour le PO (via O)

1. **Texte.** Validez-vous la narration de la section 2 ? Chaque retouche repasse par vous avant d'être recopiée dans `voix/narration.json`.
2. **Installation sans Internet.** En V1.0, l'application s'installe et fonctionne hors ligne, mais le code de connexion n'est pas encore envoyé par un canal (#154, V1.1). Nous écrivons donc « sur un serveur de votre administration, dans votre propre réseau », sans dire « sans Internet ». Voulez-vous ajouter « sans Internet » une fois #154 fusionnée, ce qui demande de refaire la réplique p09 ?
3. **Usage en ligne.** Proposez-vous aussi E-Dossier hébergé en ligne, en plus de l'installation chez le client ? Si oui, la réplique p09 prend une phrase de plus (≈ 60 caractères).
4. **Blockchain.** Rien n'est décidé ni écrit à ce sujet dans le projet. Nous recommandons de ne pas en parler dans la vidéo. Êtes-vous d'accord ?
