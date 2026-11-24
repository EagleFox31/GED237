# Relevés à l'écran — vidéos 2, 3 et 4

Relevés du 2026-11-22 22:04 sur l'aperçu en ligne, 1440 x 900, en lecture seule, avant correctifs. Ils priment sur les libellés tirés du code dans les scénarios. Les relevés de la vidéo 1 sont en fin de `scenario-1-rangement.md`.

## Vidéo 2 — recherche : non tournable avec le compte de l'agent

- Le compte MINFI002 ne voit que 2 documents (les deux bordereaux, « EN RÉVISION »). Aucun compteur à l'écran ; bas de liste : « FIN DE LA LISTE • ARCHIVAGE SÉCURISÉ AES-256 ».
- Texte d'invite confirmé : « Rechercher par titre, mot-clé ou catégorie… ».
- La liste ne se filtre qu'après la touche Entrée ; une pastille « « facture » EFFACER » apparaît. Avec MINFI002 : « Aucun document trouvé. ».
- À décider : tourner avec un compte qui voit les documents (MGR001 à vérifier, sinon MINFI001, 351 documents au tableau de bord), ou ouvrir les factures du jeu à MINFI002.
- Restent à relever après ce choix : bouton d'ouverture, titre du document ouvert, nombre de résultats.

## Vidéo 3 — validation : jouable

- MGR001 : menu « TÂCHES & SUIVI 2 tâches en attente », écran « Tâches & Validations », deux cartes « ÉTAPE 1 EN COURS · Visa du chef de service · Document : Bordereau de mandatement - à viser » et « … - à rejeter », boutons « Valider », « Rejeter », « VOIR LE DOCUMENT ».
- MINFI002 : menu « TABLEAU DE BORD, MES DOCUMENTS, TÂCHES & SUIVI, CORBEILLE, DOUBLONS ». Le suivi de ses documents se lit dans « MES DOCUMENTS » (titre « EXPLORATEUR GED »), état « EN RÉVISION » ; « TÂCHES & SUIVI » lui affiche « Aucune tâche en attente ».
- « EN RÉVISION » est aussi l'état entre le visa et la signature finale : à ne pas montrer.
- Notification après validation, relevée sur l'environnement de recette avec le correctif : « Le workflow pour votre document '…' a été approuvé et terminé. » (texte remplacé par « Votre document '…' a été validé. » dans une version suivante). L'aperçu en ligne doit avoir reçu le correctif des notifications avant tournage.
- Signature finale : MINFI001 n'a aucune tâche dans « TÂCHES & VALIDATIONS » alors que les rapports affichent « Signature finale 2 / En attente de signature 2 ». Le geste de signature reste à trouver en répétition.

## Vidéo 4 — rapports : chiffres incohérents, non tournable en l'état

- Titre « RAPPORTS & STATISTIQUES » ; boutons « ACTUALISER », « EXPORTER LA VUE », « GÉNÉRER UN RAPPORT ».
- Ordre réel des onglets : « SYNTHÈSE », « TRAITEMENT & DÉLAIS », « SERVICES », « ACTIVITÉ DOCUMENTAIRE ». Chaque onglet se charge en 1,6 s environ.
- Synthèse : « DOCUMENTS SUIVIS 351 », « DOCUMENTS EN COURS 351 », « DOCUMENTS TRAITÉS 0 », « RETARDS ESTIMÉS 47 », « TAUX DE TRAITEMENT 0% », « ACTION REQUISE AUJOURD'HUI 43 », « 41 IMPORTS À REPRENDRE ».
- Services : « SERVICES SUIVIS 4 », « DOCUMENTS EN COURS 702 » pour 351 documents (comptés deux fois), « RETARDS ESTIMÉS 0 » contre 47 en Synthèse. Défaut de calcul signalé au développement.
- Traitement & délais : « DOCUMENTS EN TRAITEMENT 2 », « ACTIONS EN ATTENTE 4 », « AUCUN BLOCAGE DÉTECTÉ ». Pauvre avec ce jeu.
- Activité documentaire, l'onglet le plus parlant : « DOCUMENTS ACTIFS 351 », « VALIDÉS OU SIGNÉS 0 », graphique sur 30 jours, « UNITÉS LES PLUS ACTIVES DRH 140 / DAF 137 / DSI 74 », « Brouillon 349 / En analyse 2 », « PDF 257, DOCX 42, XLSX 36, PNG 16 ».
- « Générer un rapport » : fenêtre « GÉNÉRER UN RAPPORT — Préparez un rapport propre à partager ou à exploiter sans quitter le centre de pilotage. » ; champs Type de rapport, Période, Service ou direction, Format (Excel par défaut, CSV, PDF), Niveau de détail ; boutons « ANNULER », « GÉNÉRER ». Coquille « Version d impression ».
- Conséquence pour le scénario : un jeu de tournage avec des documents traités et validés est nécessaire (sinon « 0 » et « 0% » à l'image), et l'onglet Services ne se montre pas tant que le double comptage n'est pas corrigé.

## Complément du 2026-11-22 22:10 — vidéo 2 avec le compte du chef de service

- MGR001 voit les documents de son service ; écran « EXPLORATEUR GED », aucun compteur total, des cartes.
- « facture » puis Entrée : au moins 50 cartes, pastille « « facture » EFFACER ». Le menu « TÂCHES & SUIVI » porte une pastille rouge « 2 ».
- Résultats non présentables en l'état : devis et pro forma mêlés aux factures, titres volontairement mal saisis, noms de personnes dans les titres, tous les documents en « BROUILLON » à la même date.
- La carte n'a pas de bouton « Ouvrir » : toute la carte se clique. Libellé de la fiche ouverte à relever en répétition.
- Conséquence : tourner avec MGR001 sur un jeu de factures propre (titres neutres, sans nom ni coquille), distinct du jeu « bureau en désordre ».

## Bibliothèque locale de MINFI001

- Vide après effacement côté serveur : « 0 vue · 0 fichier au total ».
- « Chargement de la bibliothèque… » reste affiché même vide ; le texte d'aide contient « IndexedDB ». Les deux points sont dans les corrections du rangement local.
