# Liste de tournage — Vidéos de la page d'accueil, E-Dossier Cameroun

Liste préremplie le 2026-11-22. Rien n'a été tourné. Les colonnes « Constaté », « Fichier », « Durée » et « Résultat » se remplissent au tournage, sur constat.

Date : [AAAA-MM-JJ HH:MM du tournage] — Version du produit : [à relever le jour du tournage, après les correctifs] — Environnement : pile jetable séparée pour les vidéos 2, 3 et 4 (procédure de B ; adresse hors de ce document)
Résolution : 1440 × 900, paysage — Échelle d'affichage : interface agrandie à 125 % (à ajuster après essai sur un téléphone, jamais en dessous de 110 %) — Navigateur : Chrome ou Edge, profil neuf réservé au tournage — Thème : clair [à confirmer : thème par défaut du produit]
Mode : vidéo 1 à la main, avec un enregistreur d'écran (les fenêtres de choix de dossier appartiennent à l'ordinateur) ; vidéos 2, 3 et 4 à la main ou par un script d'enregistrement [commande à écrire : le projet a déjà un outil de tests pilotant un navigateur, qui peut servir de moteur dans une configuration séparée de celle des tests].

Un test rejoué tel quel n'est pas une prise. Un script d'enregistrement suit le tableau de scénario, étape par étape, à vitesse humaine, avec le curseur visible et sans nouvelle tentative.

## Réglages d'enregistrement

| Réglage | Valeur |
|---|---|
| Taille de la fenêtre capturée | 1440 × 900, identique pour toutes les prises |
| Cadence | 30 images par seconde à la prise ; 24 à 30 à l'export |
| Zone capturée | La page seule : ni barre d'adresse, ni onglets, ni favoris, ni barre des tâches |
| Son | Aucun : micro et son du système coupés à la prise |
| Curseur | Taille par défaut, sans effet ni traînée ; trajets lents et directs ; court arrêt avant chaque clic ; immobile quand il n'agit pas |
| Saisie | Lettre par lettre, à vitesse humaine (le mot « transmission ») |
| Pauses | Une à deux secondes après chaque effet visible |
| Langue et fuseau | Français, heure du Cameroun |
| Notifications du poste | Coupées (système, messagerie, navigateur) |
| Profil du navigateur | Neuf : aucune extension, aucun favori, aucune saisie automatique, aucun mot de passe proposé |
| Session du poste | Un compte d'ordinateur au nom neutre, pour que la fenêtre des dossiers ne montre aucun nom réel |
| Prises brutes | Conservées, nommées `accueil-v<numéro>-prise<numéro>` |

## État attendu avant la première prise

| Élément | Valeur attendue | Constaté |
|---|---|---|
| Correctifs du rangement en ligne (année, devis et proforma, doublons, textes techniques, « Chargement… ») | Tous présents | |
| Correctif des notifications en ligne (chef de service et agent) | Présent | |
| Données remises à zéro (commande, heure) | `e2e_reset.sh demo`, contrôle « conforme aux chiffres attendus » | |
| Second lancement de la remise à zéro | Mêmes compteurs, aucun doublon | |
| Sessions ouvertes | Marie (MINFI001), Rosine (MINFI002), Célestin (MGR001), une fenêtre chacune | |
| Vidéo 1 — dossier source | 33 fichiers | |
| Vidéo 1 — dossier de destination | Vide | |
| Vidéo 1 — historique des rangements | Vide | |
| Vidéo 1 — ligne de l'aperçu | « 33 fichier(s) · 11 KB · 15 dossier(s) à créer » le 22/11 ; [nouvelle valeur à relever après correctifs] | |
| Vidéo 1 — ligne du résultat | « Dossiers créés 15 · Fichiers rangés 33 · À arbitrer 12 » le 22/11 ; [nouvelle valeur à relever après correctifs] | |
| Vidéo 2 — compteur de la liste (Célestin) | [à relever] | |
| Vidéo 2 — résultats pour « transmission » | 8, les courriers de `courriers-demo.md` | |
| Vidéo 3 — tâches en attente chez Célestin | 2, dont « Bordereau de mandatement - à viser » | |
| Vidéo 3 — cloche de Rosine | Vide | |
| Vidéo 4 — chiffres de l'onglet « Synthèse » | [à relever], non nuls | |
| Notifications et messages résiduels | Aucun | |
| Services nécessaires joignables | Recherche, envoi des notifications | |
| Noms de famille, adresses électroniques, matricules, nom de l'institution dans le cadre | Aucun (selon la décision sur l'hypothèse 1) | |

## Prises

Ordre de tournage : vidéo 3 après `e2e_reset.sh demo`, puis vidéos 4 et 2 après `e2e_reset.sh videos` (lot « vidéos », #625), puis la vidéo 1, qui ne dépend pas du serveur. Détail dans `roles-et-donnees.md`, § « Ordre conseillé des prises ».

| Vidéo | Séquence | Prise | Fichier | Durée | Durée prévue | Résultat | Remarques |
|---|---|---|---|---|---|---|---|
| 4 — Rapports | S1 (E1 à E5) | 1 | accueil-v4-prise1 | | 16 s | | 12 s sans E4 |
| 4 — Rapports | S1 | 2 | accueil-v4-prise2 | | 16 s | | |
| 2 — Recherche | S1 (E2 à E5), puis E1 et E6 | 1 | accueil-v2-prise1 | | 18 s | | La première image se tourne à la fin |
| 2 — Recherche | S1 | 2 | accueil-v2-prise2 | | 18 s | | |
| 3 — Validation | S1 (E2, E2 bis, E3), signature filmée (E4, E5), (E6, E7), puis E1 et E8 | 1 | accueil-v3-prise1 | | 42 s au moins | | Remise à zéro avant la prise suivante |
| 3 — Validation | S1 | 2 | accueil-v3-prise2 | | 42 s au moins | | Remise à zéro avant la prise |

Depuis le 23/11, les durées de ce tableau sont des minimums : la règle de rythme de la fiche de cadrage (« Décisions du PO ») s'applique, et la répétition fixe la durée réelle.
| 1 — Rangement | S1 (E2), (E3 à E7), puis E1 et E8 | 1 | accueil-v1-prise1 | | 28 s | | Remise à zéro du poste avant la prise suivante |
| 1 — Rangement | S1 | 2 | accueil-v1-prise2 | | 28 s | | Remise à zéro du poste avant la prise |

Remettre à zéro entre deux prises des vidéos 1 et 3 : elles modifient l'état. Les vidéos 2 et 4 ne modifient rien.

## Éléments à fournir au montage

- Prises retenues, dans l'ordre : [à remplir].
- Textes des intertitres : les colonnes « Intertitre exact » des quatre scénarios. À recopier dans un seul fichier de textes pour le montage, sans les modifier.
- Style des intertitres : bandeau de fond plein, texte clair sur fond sombre ou l'inverse, contraste d'au moins 4,5:1, même police, même taille et même place pour toutes les vidéos. Six mots au plus. Durée d'affichage de départ : deux secondes, plus une seconde par tranche de trois mots, et trois secondes au moins depuis le 23/11 ; à ajuster à la relecture.
- Coupes demandées :
  - toutes les vidéos : connexion, code de vérification, navigation dans le menu ;
  - vidéo 1 : fenêtre de choix de dossier de l'ordinateur et demande d'autorisation du navigateur (E3, E4) ; attente éventuelle pendant le rangement (E6) ;
  - vidéo 3 : rechargement éventuel des pages de Marie (avant E4) et de Rosine (avant E6). La signature finale n'est plus coupée : elle est filmée ;
  - vidéo 4 : fermeture de la fenêtre du rapport, entre E4 et E5 ; chargement des onglets au-delà de deux secondes.
- Recadrages ou zooms demandés (zoom de 1,5 à 2 fois, tenu deux à trois secondes) :
  - vidéo 1 : la ligne du résultat (E6) ; la liste des dossiers (E1, E7) ;
  - vidéo 2 : le champ de recherche pendant la saisie (E3) ;
  - vidéo 3 : la tâche, sa tuile et le bouton « Viser » (E2, E3), puis « Signer » (E5) ; la cloche et la notification (E4, E5) ;
  - vidéo 4 : les chiffres clés (E1).
- Image d'attente à extraire : la première image de chaque vidéo (étape E1), sans intertitre ou avec l'intertitre de E1, au choix du montage, mais de la même façon pour les quatre.
- Boucle d'en-tête : extraite de la vidéo 1 (E1, E2, E6, image de E7 tenue), 12 s.
- Version messagerie : vidéos 1, 2, 3, 4 à la suite, coupes franches, puis la fin ci-dessous. Durée : 90 s au plus.

| Étape | Ce que le spectateur doit voir | Intertitre exact | Durée |
|---|---|---|---|
| F-1 | L'image de résultat de la vidéo 1 (les dossiers rangés) | « Vos fichiers, rangés tout seuls. » | 4 s |
| F-2 | La même image, tenue | « Demandez une présentation. » | 4 s |

- Formats de sortie attendus :

| Fichier | Résolution | Formats | Poids maximal | Piste audio |
|---|---|---|---|---|
| Boucle d'en-tête, 12 s | 1440 × 900 | WebM (VP9) puis MP4 (H.264) | 1,5 Mo | Retirée |
| Vidéo 1, 28 s | 1440 × 900 | WebM (VP9) puis MP4 (H.264) | 2 Mo | Retirée |
| Vidéo 2, 18 s | 1440 × 900 | WebM (VP9) puis MP4 (H.264) | 1,5 Mo | Retirée |
| Vidéo 3, 20 s | 1440 × 900 | WebM (VP9) puis MP4 (H.264) | 1,5 Mo | Retirée |
| Vidéo 4, 16 s | 1440 × 900 | WebM (VP9) puis MP4 (H.264) | 1,2 Mo | Retirée |
| Images d'attente (5) | Dimensions d'affichage dans la page | JPEG ou WebP | 100 Ko chacune | |
| Version messagerie, 90 s | 1440 × 900 | MP4 (H.264) seul | 6 Mo | Retirée |

Si le texte n'est plus net au poids demandé, baisser d'abord la cadence (24 images par seconde), puis raccourcir, avant de dépasser le budget.

Fabrication (montage, incrustation des intertitres, compression) : hors de ce dossier, avec les outils de montage prévus par la méthode.

## Checklist avant enregistrement

Scénario
- [x] Fiche de cadrage remplie ; hypothèses restantes listées (12, à confirmer par le propriétaire du produit).
- [ ] Contrôles de chaque scénario passés (bas de chaque fichier `scenario-*.md`) : restent les cases liées à la répétition et aux correctifs.
- [x] Durée totale de chaque scénario dans la durée cible (28 s, 18 s, 20 s, 16 s).

Données et comptes
- [ ] Données remises à zéro par la commande prévue ; second lancement sans doublon.
- [ ] État attendu contrôlé (tableau ci-dessus).
- [ ] Aucun nom réel, donnée personnelle ou organisation reconnaissable dans les écrans traversés.
- [ ] Une session ouverte par compte ; aucun écran de connexion dans le parcours.

Poste de tournage
- [ ] Résolution, échelle d'affichage, thème et langue fixés et notés.
- [ ] Profil de navigateur neuf ; ni favoris, ni extensions, ni saisie automatique.
- [ ] Notifications du système et des applications coupées.
- [ ] Seule la zone utile est capturée ; aucune adresse visible.
- [ ] Curseur visible sur une prise d'essai.

Répétition
- [ ] Chaque parcours rejoué de bout en bout sur l'environnement de tournage, sans écart.
- [ ] Aucun écran d'erreur, aucune attente de plus de deux secondes sans raison.

## Checklist de relecture

Regarder chaque vidéo en entier, dans le format final, sur un téléphone.

- [ ] La première image montre un résultat et donne envie de regarder la suite.
- [ ] Le message de la fiche de cadrage est compris par quelqu'un qui ne connaît pas le produit.
- [ ] Chaque intertitre reste assez longtemps pour être lu ; aucun texte tronqué ou hors cadre.
- [ ] Textes lisibles sur un téléphone réel.
- [ ] Aucune faute dans les intertitres et dans les données affichées.
- [ ] Aucun nom réel, adresse, matricule, version interne ou élément d'outillage visible, image par image sur les passages sensibles.
- [ ] Rythme régulier ; aucune attente morte, aucun saut déroutant.
- [ ] Cadrage, thème et style identiques d'un bout à l'autre et entre les vidéos.
- [ ] Version messagerie : la fin rappelle le message et une seule action.
- [ ] Durée réelle et poids de chaque fichier conformes à la fiche de cadrage.
- [ ] Le bouton « Demander une présentation » de la page fonctionne.

## Checklist de publication web

Contenu
- [ ] Un clip, une promesse, la même que le titre ou le texte voisin (vidéo 4 : texte voisin à écrire).
- [ ] Chaque clip est compris sans le son ; la boucle enchaîne sans à-coup ; le résultat est tenu deux secondes à la fin.
- [ ] La phrase de fin de la version messagerie reprend les mots du bouton de la page.

Fichiers
- [ ] Piste audio retirée de tous les fichiers.
- [ ] Deux sources par clip : WebM en premier, MP4 H.264 en repli.
- [ ] Poids de chaque fichier noté et dans le budget ; texte encore net après compression.
- [ ] Image d'attente parlante (l'écran de résultat), compressée, aux dimensions d'affichage, 100 Ko au plus.

| Fichier | Poids visé | Poids constaté |
|---|---|---|
| Boucle d'en-tête | 1,5 Mo au plus | |
| Vidéo 1 | 2 Mo au plus | |
| Vidéo 2 | 1,5 Mo au plus | |
| Vidéo 3 | 1,5 Mo au plus | |
| Vidéo 4 | 1,2 Mo au plus | |
| Total si tout est regardé | 8 Mo au plus | |
| Premier affichage de la page | 1,5 Mo au plus, plus l'image d'attente | |

Intégration
- [ ] Lecture automatique, muette, en boucle, sans plein écran forcé sur téléphone, pour les boucles ; aucune vidéo ne démarre avec du son.
- [ ] Image d'attente présente sur chaque vidéo ; largeur et hauteur renseignées ; pas de saut de mise en page au chargement.
- [ ] Seule la boucle d'en-tête se charge d'office ; les quatre clips attendent d'approcher de l'écran.
- [ ] Les vidéos sorties de l'écran se mettent en pause.
- [ ] Lecture bloquée par le navigateur : l'image d'attente et un bouton de lecture s'affichent.
- [ ] Fichiers servis par le site lui-même, sans lecteur d'une plateforme tierce.

Pause et accessibilité
- [ ] Bouton pause/lecture visible et utilisable au clavier sur chaque vidéo (toutes durent plus de cinq secondes).
- [ ] Visiteur qui a demandé moins d'animations : pas de lecture automatique, image d'attente et bouton de lecture.
- [ ] Le texte voisin de chaque vidéo dit ce que la vidéo montre (vidéos muettes).
- [ ] Intertitres : contraste d'au moins 4,5:1, sur un bandeau de fond plein.
- [ ] Aucun clignotement, aucune transition rapide.
- Sous-titres : sans objet, les vidéos n'ont ni voix ni son. Les intertitres incrustés portent tout le sens.

Connexions lentes
- [ ] Page testée avec un débit bridé (profil lent du navigateur) et sur un téléphone d'entrée de gamme.
- [ ] La page reste convaincante tant qu'aucune vidéo n'est chargée, et si aucune ne se charge jamais : titre, texte et image d'attente suffisent.
- [ ] Temps d'affichage du plus grand élément et stabilité de la mise en page mesurés avant et après l'ajout des vidéos ; pas de dégradation.
- [ ] Économie de données signalée par le navigateur, ou petit écran : image d'attente et bouton « Voir » plutôt que lecture automatique.
- [ ] Durée et poids affichés près du bouton « Voir » de chaque clip, pour qui paie ses données.

Mesure
- [ ] Événements en place : vidéo vue, lecture lancée, lecture bloquée, clic sur « Demander une présentation ».
- [ ] Dénominateur de chaque taux écrit ; valeur de départ relevée avant publication.

## Non vérifié

À la date de ce dossier, rien n'a été rejoué ni tourné. En particulier :

- le contenu de l'écran des rapports ;
- les notifications du chef de service et de l'agent (en cours de correction) ;
- les libellés et les chiffres du rangement après correctifs ;
- le nombre de documents et de résultats de recherche vus par le compte de l'agent ;
- la remise à zéro de la pile jetable, et le sort des notifications lors de cette remise à zéro ;
- la lisibilité sur un téléphone à 1440 × 900 et 125 % ;
- le poids réel des fichiers après compression ;
- la lecture automatique sur téléphone et en économie de données ;
- le bouton « Demander une présentation » : relevé dans un brouillon de la page, non publié.

## Écarts constatés

- [à remplir au tournage : étape, écart, puis « corrigé à la source », « à couper au montage » ou « scénario modifié »]

## Correction du 24/11 : vidéos narrées

Les vidéos sont narrées, à la demande du PO (voir `fiche-cadrage.md`, « Correction du 24/11 »). Ces règles remplacent les lignes suivantes, qui restent en place pour l'historique :

- **Prise :** le réglage « Son : aucun » est maintenu, car la voix s'enregistre à part et se pose au montage. Micro et son du système restent coupés pendant la capture d'écran.
- **Montage :** une piste de voix par vidéo, d'après `narration.md`. La voix démarre environ 0,5 s après une coupe et ne parle jamais pendant un clic.
- **Lecture automatique :** la boucle de 12 s reste muette, en boucle et lancée automatiquement. Les vidéos complètes ne démarrent qu'au clic, avec le son. Aucune vidéo ne démarre seule avec du son.
- **Ligne « Le texte voisin de chaque vidéo dit ce que la vidéo montre (vidéos muettes) » :** elle devient : le texte voisin dit ce que montre la vidéo, et chaque vidéo complète a des sous-titres WebVTT tirés de `narration.md`.
- **Nouveaux points de la checklist de publication :**
  - [ ] Sous-titres WebVTT présents sur chaque vidéo complète, et identiques au texte dit.
  - [ ] Sous-titres incrustés dans la version messagerie.
  - [ ] Bouton du son visible et utilisable au clavier.
  - [ ] Niveau de voix homogène entre les quatre vidéos.
  - [ ] Aucun nom de famille dans la voix ni dans les sous-titres : seulement les prénoms Marie, Rosine et Célestin, et les fonctions.
