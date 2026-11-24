# Rôles à l'écran et données — Vidéos de la page d'accueil

Fiche de cadrage : `fiche-cadrage.md`. Rien n'a été préparé ni contrôlé sur l'environnement : ce document dit ce qu'il faut, comment le remettre à zéro et quoi contrôler.

## 1. Rôles et comptes

Trois comptes à l'écran. Le public regarde ; ces trois personnages agissent.

| Compte | Prénom et métier de fiction | Rôle dans le produit | Ce qu'il fait dans les vidéos | Vidéos |
|---|---|---|---|---|
| MINFI001 | Marie, responsable de l'organisation du service | Administrateur de l'institution | Range un dossier de son poste ; consulte les rapports. Donne la signature finale devant la caméra (décision du PO du 23/11) | 1, 3, 4 |
| MINFI002 | Rosine, agent du service financier | Agent, propriétaire des documents à valider | Voit que son bordereau est validé | 3 |
| MGR001 | Célestin, chef de service | Chef de service (manager) | Retrouve un courrier ; vise le bordereau de Rosine | 2, 3 |

Comptes non utilisés : READ001 (lecteur) et AUDIT001 (auditeur). Aucune vidéo n'a besoin de leur point de vue.

Pourquoi ces prénoms : ce sont les prénoms déjà enregistrés sur les comptes de démonstration (relevés dans le script d'initialisation des données, non vus à l'écran). Les reprendre évite qu'un prénom affiché contredise l'histoire. Ce sont des personnages de fiction.

Points d'attention :

- **Noms de famille.** Les comptes de démonstration portent aussi un nom de famille de fiction, courant au Cameroun. Un homonyme réel est possible. Aucun nom de famille ne doit apparaître dans une vidéo publique : le cadrer hors champ, ou le remplacer dans les données de démonstration.
- **Adresses électroniques.** Les adresses des comptes de démonstration portent un nom de domaine réel. Elles ne doivent apparaître nulle part à l'écran. À terme, les données de démonstration devraient utiliser un domaine réservé aux exemples (`example.org`).
- **Nom de l'institution.** `MINFI` est le sigle d'une institution réelle. Voir l'hypothèse 1 de la fiche de cadrage.
- **Matricules.** MINFI001, MGR001 et MINFI002 sont des noms de comptes : ils restent hors champ.
- **Droits au plus juste.** Marie est administrateur parce que le rangement sur le poste n'est ouvert qu'à ce rôle. Son menu latéral est long et contient des réglages : le cadrer hors champ dans les vidéos 1 et 4.
- **Changement de rôle.** Un seul clip change de rôle (vidéo 3). Une session ouverte par compte, dans des fenêtres ou des profils de navigateur séparés, avant la prise. Aucun écran de connexion n'est filmé.

## 2. Jeu de données par vidéo

### Vidéo 1 — Rangement

| Élément | Besoin | État connu |
|---|---|---|
| Dossier source | 33 fichiers factices en vrac : factures, contrats, bulletins de paie, CV, photos, un doublon | Le jeu existe [emplacement à relever] |
| Nom du dossier source | Un nom que le prospect reconnaît, par exemple « Bureau - à ranger » | À créer sur le poste de tournage |
| Dossier de destination | Vide au départ, nom simple, par exemple « Bureau - rangé » | À créer sur le poste de tournage |
| Emplacement des deux dossiers | Un emplacement neutre du poste, sans nom d'utilisateur dans le chemin | À préparer |
| Historique des rangements | Vide au départ (menu « Bibliothèque locale ») | Conservé dans le navigateur : un profil de navigateur neuf le vide |
| Résultat attendu | « 33 fichier(s) · 15 dossier(s) à créer », puis « Dossiers créés 15 · Fichiers rangés 33 · À arbitrer 12 » | Relevé le 22/11/2026. **Changera avec les correctifs** : à relever de nouveau |

Contrôle du contenu des 33 fichiers avant tournage : noms de fichiers plausibles et lisibles, aucun nom réel de personne ou d'entreprise, montants en francs CFA, dates cohérentes, photos créées pour l'occasion, aucune information d'auteur réel dans les propriétés des fichiers.

Si le nombre de fichiers « À arbitrer » reste élevé après correctifs, adapter le jeu de fichiers (noms plus clairs) plutôt que masquer le chiffre : une liste parfaite sonne faux, mais un tiers de fichiers non rangés contredit l'intertitre « Tout est rangé. ».

### Vidéo 2 — Recherche

| Élément | Besoin | État connu |
|---|---|---|
| Documents | Environ 400 documents de démonstration, trois directions (DRH, DAF, DSI) | En place dans le profil de démonstration |
| Documents visibles par Célestin | Assez pour une longue liste | [à relever : compteur de la liste avec MGR001] |
| Résultats pour « transmission » | Les 8 courriers de `courriers-demo.md` | Lot « vidéos » (#625, B) : MGR001 trouve exactement les 8 ; READ001 (DSI) n'en trouve aucun. « courrier » donne 4 résultats à READ001 : des courriers de la DSI déjà présents dans le jeu `demo`, sans lien avec le lot |
| Courrier ouvert | Titre, date et objet lisibles, sans nom de personne | DEMO-COURRIER-01 (`courriers-demo.md`) |

### Vidéo 3 — Validation

| Élément | Besoin | État connu |
|---|---|---|
| Circuit | Étape 1 « Visa du chef de service » (chef de service), étape 2 « Signature finale » (administrateur) | En place dans le profil de démonstration |
| Documents en attente chez Célestin | Deux : « Bordereau de mandatement - à viser » et « Bordereau de mandatement - à rejeter », propriétaire Rosine | Prévu par le jeu. La pile jetable part du jeu `demo` seul : les trois tâches relevées en ligne par la recette du 22/11/2026 n'y sont pas |
| Cloche de Rosine | Vide au départ ; une notification après la signature finale | **En cours de correction** |
| Cloche de Célestin | Hors champ | **En cours de correction** |

Le bordereau « à rejeter » n'est pas utilisé. Il reste dans la liste de Célestin : recadrer sur la tâche « à viser ». Les titres « à viser » et « à rejeter » sont des noms de test parlants ; un titre de métier (« Bordereau de mandatement n° 12 ») serait plus crédible dans une vidéo publique. Ce changement touche les données de démonstration du projet : à décider par le propriétaire du produit, hors de ce dossier.

### Vidéo 4 — Rapports

| Élément | Besoin | État connu |
|---|---|---|
| Chiffres de synthèse | Des valeurs non nulles et crédibles | **Non vérifié à l'écran** |
| Comparatif par service | Les trois directions avec des valeurs différentes | Lot « vidéos » (#625) : DAF 30 factures (20 validées, 4 rejetées, 6 en cours) ; DRH 5 arrêtés (2 validés, 1 rejeté, 2 en cours dont 1 en retard) ; DSI 5 interventions (3 validées, 1 rejetée, 1 en cours). **Non vérifié à l'écran** |
| Délais de traitement | Au moins quelques validations terminées, sinon l'onglet est vide | Le lot « vidéos » apporte 25 circuits terminés, datés sur quatre semaines. **Non vérifié à l'écran** |
| Période par défaut | Une période qui contient les documents de démonstration | **Non vérifié**. Les dates du lot sont recalculées au jour du rechargement |

Si l'onglet « Traitement & délais » reste vide malgré le lot, montrer l'onglet « Activité documentaire » à la place.

## 3. Remise à zéro

### Données du produit (vidéos 2, 3 et 4)

Le projet a déjà une commande rejouable, décrite dans `DOCS/exploitation/donnees-demo.md` (profil `demo`). Elle n'a pas été relancée pour ce dossier.

```bash
docker compose cp frontend/e2e/data/demo-manifest.json api:/tmp/
docker compose cp frontend/e2e/data/demo-p8-manifest.json api:/tmp/
docker compose exec -e E2E_MANIFEST=/tmp/demo-manifest.json api sh scripts/e2e_reset.sh demo
```

Ce que la documentation du projet en dit :

- elle vide puis recrée les documents, les imports et les règles des institutions de démonstration ;
- elle compare le résultat aux chiffres attendus et s'arrête sur tout écart ;
- deux lancements de suite donnent les mêmes compteurs ;
- elle recrée les deux bordereaux à valider et leurs tâches chez le chef de service ;
- repère de durée relevé le 18/11 : 26 secondes.

Pour les vidéos 2 et 4, le lot « vidéos » (#625) s'ajoute au profil `demo` : `sh scripts/e2e_reset.sh videos` refait tout le profil `demo`, puis charge le lot (`frontend/e2e/data/demo-videos-manifest.json`, à copier dans le conteneur comme les deux autres manifestes). Détail dans `DOCS/exploitation/donnees-demo.md`. Le lot ne se charge jamais sur la pile de la démonstration du 30/11.

Ce qui reste à vérifier avant de s'y fier pour le tournage :

- **Notifications.** La documentation ne dit pas que la commande efface les notifications. Or la vidéo 3 en consomme. Vérifier que la cloche de Rosine et celle de Célestin sont vides après la remise à zéro ; sinon, compléter la commande.
- **Pile de tournage (décision de O, 24/11).** Les vidéos 2, 3 et 4 se tournent sur une pile jetable séparée, dont B écrit la procédure pour F. La vidéo 3 s'y tourne aussi, sur le jeu `demo` seul : le site en ligne n'est pas remis à zéro, et la demande au PO tombe. Le lot « vidéos » n'entre jamais sur la pile de démonstration (`edossier_*`) ni sur le site en ligne. Les données laissées en ligne par la recette du 22/11/2026 ne gênent donc plus le tournage.
- **Dates.** Vérifier si les dates des documents sont recalculées par rapport au jour du lancement. Sinon, noter les dates affichées et éviter de les cadrer.

### Rangement sur le poste (vidéo 1)

Le rangement ne touche pas le serveur : la remise à zéro se fait sur le poste de tournage. Aucune commande n'existe pour cela dans le projet. Procédure, à rejouer avant chaque prise :

1. Vérifier que le dossier source contient toujours les 33 fichiers (les originaux ne bougent pas).
2. Vider le dossier de destination : supprimer tous les dossiers créés par la prise précédente.
3. Vider l'historique des rangements : ouvrir un profil de navigateur neuf, ou effacer les données du site dans le navigateur, puis rouvrir la session de Marie hors caméra.
4. Vérifier que l'autorisation d'écrire dans le dossier a bien été oubliée par le navigateur, pour que chaque prise se déroule de la même façon.

Deux lancements de suite doivent donner le même état : dossier de destination vide, historique vide, 33 fichiers à la source. Un petit script de remise à zéro du poste serait préférable à la procédure manuelle ; il reste à écrire, hors de ce dossier.

## 4. Contrôles d'état avant tournage

À constater avant chaque prise, pas de mémoire. Les valeurs se reportent dans `liste-tournage.md`.

### Pour toutes les vidéos

- Les trois sessions sont ouvertes (Marie, Rosine, Célestin), chacune dans sa fenêtre ; aucun écran de connexion à traverser.
- Aucune bannière, aucun message d'erreur, aucune notification laissée par une prise précédente.
- Même résolution (1440 × 900), même échelle d'affichage, même thème dans toutes les fenêtres.
- La barre d'adresse, les onglets et les favoris sont hors champ.
- Aucun nom de famille, aucune adresse électronique, aucun matricule dans le cadre.

### Vidéo 1

- Dossier source : 33 fichiers. Dossier de destination : vide.
- Écran « Assistant d'import documentaire », carte « Ranger sur mon poste », étape 1 affichée.
- Menu « Bibliothèque locale » : aucun rangement passé.
- L'option « Classement intelligent (recommandé) » s'affiche sans rester sur « Chargement… ».
- Aucun mot technique (« IndexedDB », « manifeste », « KB ») dans les étapes filmées.
- Chiffres relevés à la répétition : fichiers, dossiers à créer, dossiers créés, fichiers rangés, à arbitrer.

### Vidéo 2

- Liste des documents avec le compte de Célestin, champ de recherche vide.
- Compteur de la liste : [valeur à relever].
- Résultats pour « transmission » : les 8 courriers, et aucun autre document.
- La recherche répond en moins de deux secondes.

### Vidéo 3

- Chez Célestin, écran « Tâches & Validations » : exactement deux tâches en attente, dont « Bordereau de mandatement - à viser ».
- Chez Rosine : cloche vide ; le bordereau n'est pas encore marqué « Validé ».
- Chez Marie : aucune signature finale en attente avant le visa. Après le visa, une seule tâche de signature, celle du bordereau filmé.
- Le service qui envoie les notifications répond : après un essai complet sur un autre document, la notification arrive.

### Vidéo 4

- Écran « Rapports & Statistiques » avec le compte de Marie, onglet « Synthèse ».
- Chaque onglet filmé affiche des chiffres, sans message d'erreur ni état vide.
- Chiffres relevés à la répétition : [valeurs à relever], cohérents avec les vidéos 2 et 3.

### Ordre conseillé des prises

Ordre de tournage repris de `DOCS/exploitation/donnees-demo.md` (B, #625) : la vidéo 3 se tourne sur le profil `demo` seul (2 tâches chez `MGR001`, aucune signature en attente chez `MINFI001`), avant de charger le lot « vidéos » pour les vidéos 2 et 4.

1. `e2e_reset.sh demo`, puis la vidéo 3. Le lot « vidéos » met des signatures en attente chez Marie, ce qui contredirait l'écran de la vidéo 3.
2. `e2e_reset.sh videos`, qui efface aussi les traces de la vidéo 3, puis la vidéo 4 et la vidéo 2. Elles ne modifient rien.
3. La vidéo 1, à tout moment : elle ne dépend pas des données du serveur.
