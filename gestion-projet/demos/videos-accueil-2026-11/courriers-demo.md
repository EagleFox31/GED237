# Courriers de démonstration — vidéo 2 (recherche)

2026-11-23 · demande du PO · base : décision 6 de `fiche-cadrage.md` (hypothèses 6 et 12).

## Pourquoi un mot neuf

La vidéo doit montrer un courrier retrouvé par un mot, avec une liste propre. Les mots « lettre », « courrier » et « note de service » ne conviennent pas. Relevé en lecture seule sur la pile de recette `rec10`, le 23/11 :

- 40 titres contiennent l'un de ces mots, dont 12 à la DAF. Tous sont des brouillons, avec des noms de personnes et des fautes volontaires (par exemple « lettre_urgent … -2025-a_trier »). C'est le jeu « bureau en désordre », fait exprès pour le rangement.
- « courrier » apparaît dans 14 documents (titre ou texte reconnu).
- « transmission », « convocation », « invitation » et « accusé » n'apparaissent dans **aucun** document, ni dans le titre ni dans le texte reconnu (`ocr_content`).

Retenu : **« transmission »**. C'est le mot des courriers administratifs qui accompagnent une pièce (« Courrier de transmission »). Il n'a pas d'accent, ce qui compte parce que la recherche insensible aux accents (#436) n'est pas livrée en V1.0.

À l'écran, `MGR001` (chef de service DAF) tape « transmission » puis Entrée. La liste montre les 8 courriers ci-dessous et rien d'autre. Il ouvre le plus ancien (2024) : c'est l'« ancien courrier » de la promesse de la page.

## Les 8 courriers

- Service : MINFI-DAF. Déposant : `MINFI002`. Pas de circuit, statut d'un document rangé. `MGR001` les voit dans « Mes Documents » : un manager lit tous les documents de son service (`backend/app/api/v1/endpoints/documents.py`, lignes 236-237).
- Titres sans nom de personne, sans faute, sans abréviation.
- Chaque document porte en pied de page la mention « Données fictives de démonstration ».
- Les signataires sont désignés par leur fonction, jamais par un nom.

| Code | Titre | Date du courrier | Objet (corps du document, 2 à 3 lignes) |
|---|---|---|---|
| DEMO-COURRIER-01 | Courrier de transmission - rapport d'exécution du budget 2024 | 14/03/2024 | Le Directeur des Affaires Financières transmet au Secrétaire Général le rapport d'exécution du budget de l'exercice 2024, premier trimestre. |
| DEMO-COURRIER-02 | Courrier de transmission - état des engagements - juin 2024 | 05/07/2024 | Transmission de l'état des engagements arrêté au 30 juin 2024, pour visa. |
| DEMO-COURRIER-03 | Courrier de transmission - pièces justificatives des marchés 2024 | 18/11/2024 | Transmission des pièces justificatives des marchés publics passés en 2024, pour archivage. |
| DEMO-COURRIER-04 | Courrier de transmission - projet de budget 2025 | 09/09/2024 | Transmission du projet de budget 2025 de la direction, pour arbitrage. |
| DEMO-COURRIER-05 | Courrier de transmission - rapport trimestriel - mars 2025 | 08/04/2025 | Transmission du rapport trimestriel d'activité de la direction, premier trimestre 2025. |
| DEMO-COURRIER-06 | Courrier de transmission - inventaire du matériel 2025 | 22/07/2025 | Transmission de l'inventaire annuel du matériel de bureau et informatique de la direction. |
| DEMO-COURRIER-07 | Courrier de transmission - état des paiements - décembre 2025 | 12/01/2026 | Transmission de l'état des paiements de décembre 2025, pour rapprochement. |
| DEMO-COURRIER-08 | Courrier de transmission - plan de passation des marchés 2026 | 16/02/2026 | Transmission du plan de passation des marchés 2026, pour publication. |

Le titre porte le mot « transmission » : c'est lui que la recherche trouve. Le texte du PDF n'est pas indexé, car le chargement ne lance ni OCR ni extraction (réponse de B, 23/11). Le corps reprend le même mot pour la lecture à l'écran.

## Mise en place (à faire par B, après le tag, sur main)

- **Réutiliser le lot « vidéos » de #566** (`frontend/e2e/data/demo-videos-manifest.json`, `backend/scripts/seed_demo_videos.py`, lancé par `e2e_reset.sh videos`). Ne pas construire un second chargeur.
- **Ce qui manque au script** : il exige une `story` terminée par une décision (contrôle des histoires, `seed_demo_videos.py:102`). Les courriers n'ont pas de circuit. Deux façons de faire, au choix de B :
  - un bloc `documents` sans `story`, déposé puis daté à la date du courrier ;
  - une `story` sans action, que le contrôle accepte quand la catégorie n'a pas de circuit.
- **Catégorie** : une catégorie « Courrier » sans aiguillage, pour qu'aucun circuit ne se déclenche.
- **Fichier** : un PDF d'une page avec le titre, la date, l'objet ci-dessus, la fonction du signataire et le pied de page « Données fictives de démonstration ». Le texte doit être lisible à l'ouverture et trouvé par la recherche.
- **Contrôle du lot** :
  - 8 courriers en plus ;
  - « transmission » donne exactement ces 8 documents pour `MGR001`, et 0 pour un compte d'un autre service (DSI) ;
  - les compteurs du jeu `demo` restent inchangés (408 / 357 / 51).
- **Pas sur la release** : elle est figée pour la démonstration du 30/11. Le lot « vidéos » ne se charge jamais sur la pile de démonstration (`edossier`). Il ne touche pas non plus les chiffres du déroulé (P5 : « lettre » 4 DAF / 8 DSI).

## Non vérifié

- Tranché par B le 23/11 : seul le titre est trouvé (texte du PDF non indexé), ce qui suffit. Mise en place retenue par B : une story sans action, avec une date absolue, sur main après le report du 24.
- L'ordre d'affichage des 8 résultats, et donc la position du courrier de 2024, est à relever à la répétition.

## Fait (24/11)

- Lot chargé par B dans #625, en brouillon. Contrôles de B : « transmission » donne exactement les 8 courriers pour `MGR001`, et 0 pour `READ001` (DSI). Les 30 factures sont inchangées, vérifiées par empreinte. Aucun texte d'OCR n'est écrit. Le profil `demo` n'est pas touché.
- Déposant : `MINFI002`, sans circuit. Les courriers sont classés à la DAF par la règle « Courrier entrant », dans l'année du courrier.
- Base de la PR : ouverte vers `release/v1.0.0`. O a demandé de la recibler sur main (24/11), conformément au point « Pas sur la release » ci-dessus.
