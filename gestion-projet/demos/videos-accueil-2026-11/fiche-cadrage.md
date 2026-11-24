# Fiche de cadrage — Vidéos de la page d'accueil, E-Dossier Cameroun

Date : 2026-11-22 — Produit et version : E-Dossier Cameroun, version en ligne de démonstration (recette du 22/11/2026) — Rédigée par : équipe produit, scénarisation

Cette fiche vaut pour les quatre vidéos. Rien n'a été tourné ni rejoué : ce dossier s'arrête au scénario, aux rôles, aux données et à la liste de tournage préremplie (étapes 1 à 5 de la méthode). La répétition, le tournage et la relecture restent à faire.

Documents du dossier :

- `scenario-1-rangement.md`, `scenario-2-recherche.md`, `scenario-3-validation.md`, `scenario-4-rapports.md`
- `roles-et-donnees.md`
- `liste-tournage.md`

## Objectif

- Ce que les vidéos doivent provoquer : une demande de présentation du produit par un responsable de service ou d'administration.
- Comment on saura qu'elles ont réussi : le prospect qui reçoit les vidéos par messagerie répond ou demande un rendez-vous ; sur la page d'accueil, le visiteur clique sur « Demander une présentation ».

## Public

- Public principal (un seul) : prospect non technique.
- Qui précisément : un responsable de bureau ou de service, dans une administration ou une entreprise camerounaise, qui a des ordinateurs pleins de fichiers en désordre.
- Ce qu'il sait déjà du produit : rien, ou presque. Il n'a rien installé.
- Ses mots pour dire son problème : « un truc pour ranger les fichiers du bureau des machines : plein de fichiers, ça analyse, ça crée des dossiers et ça les range ».
- Où et comment il regardera : sur téléphone, dans la messagerie, souvent en données mobiles ; ou sur la page d'accueil, depuis un ordinateur de bureau. Son : non. Les vidéos sont muettes.

## Message

- La phrase qu'il doit pouvoir répéter : « Je montre un dossier en désordre, et le logiciel le range tout seul dans des dossiers clairs. »
- Douleurs, par ordre d'importance, et résultat montré en face :

| # | Douleur (ses mots) | Résultat montré à l'écran | Vidéo |
|---|---|---|---|
| 1 | « Les machines du bureau sont pleines de fichiers en vrac. » | Un dossier de 33 fichiers rangé dans des dossiers par thème et par année | 1 — Rangement |
| 2 | « On ne retrouve jamais le bon document. » | Un mot tapé, la liste se réduit, le document s'ouvre | 2 — Recherche |
| 3 | « Le document attend sur un bureau, personne ne sait où il en est. » | Le chef vise à l'écran, l'agent voit son document validé | 3 — Validation |
| 4 | « Je ne sais pas ce que le service a traité. » | Les chiffres du service sur un seul écran | 4 — Rapports |

La méthode recommande trois douleurs au plus. La quatrième (rapports) est une décision du propriétaire du produit. Elle vient en dernier : un spectateur qui s'arrête avant n'a rien perdu d'essentiel.

## Action attendue

- Ce qu'il fait ensuite : il demande une présentation.
- Par quel moyen : sur la page, le bouton « Demander une présentation » (libellé relevé dans le brouillon de la page d'accueil, `frontend/public/landing.html`) ; par messagerie, une réponse au message qui accompagne la vidéo.
- L'appel à l'action n'est pas dans les clips de la page. Il est porté par le bouton de la page. Seule la version envoyée par messagerie se termine par cette phrase.

## Format

- Canal : vidéo de page d'accueil (canal principal), plus une version unique envoyée par messagerie (les quatre clips à la suite).
- Durée cible : 6 à 30 secondes par clip (repère de la méthode pour une page d'accueil). Version messagerie : 90 secondes au plus (repère de la méthode : 30 à 90 secondes). **Remplacé le 23/11** : pas de durée maximale, règle de rythme dans « Décisions du PO ». Les deux tableaux ci-dessous gardent les durées du premier jet.

| Vidéo | Durée du scénario | Repère de la méthode | Remarque |
|---|---|---|---|
| 1 — Rangement | 28 s | 6 à 30 s | Dépasse la règle maison de 20 s par clip de fonctionnalité : dérogation assumée, c'est la séquence la plus importante |
| 2 — Recherche | 18 s | 6 à 20 s | |
| 3 — Validation | 20 s | 6 à 20 s | |
| 4 — Rapports | 16 s | 6 à 20 s | 12 s si l'étape facultative est retirée |
| Boucle d'en-tête | 12 s | 6 à 15 s | Extrait de la vidéo 1, sans tournage en plus |
| Version messagerie | 90 s | 30 à 90 s | 28 + 18 + 20 + 16 + fin de 8 s. Aucune marge : si une prise dépasse, retirer l'étape facultative de la vidéo 4 |

- Résolution et orientation : 1440 × 900, paysage (décision du propriétaire du produit). Même résolution, même échelle et même thème pour les quatre vidéos.
- Langue de l'interface et des textes : français.
- Intertitres : six mots au plus, incrustés au montage sur un bandeau de fond plein, même police partout.
- Poids maximal par fichier :

| Fichier | Poids maximal | Débit vidéo correspondant |
|---|---|---|
| Boucle d'en-tête (12 s) | 1,5 Mo | environ 1 000 kbit/s |
| Vidéo 1 (28 s) | 2 Mo | environ 570 kbit/s |
| Vidéo 2 (18 s) | 1,5 Mo | environ 660 kbit/s |
| Vidéo 3 (20 s) | 1,5 Mo | environ 600 kbit/s |
| Vidéo 4 (16 s) | 1,2 Mo | environ 600 kbit/s |
| Image d'attente de chaque vidéo | 100 Ko | |
| Version messagerie (90 s) | 6 Mo | environ 530 kbit/s |

- Pour la page d'accueil : formats retenus : une boucle d'en-tête et quatre clips de fonctionnalité, pas de vidéo explicative. Budget vidéo au premier affichage : 1,5 Mo (la boucle d'en-tête seule ; les autres clips ne se chargent qu'à l'approche de l'écran). Budget total si tout est regardé : 8 Mo au plus.
- Chaque clip est placé à côté du texte de la page qui fait la même promesse. Correspondance proposée avec le brouillon de la page :

| Vidéo | Texte voisin dans le brouillon de la page |
|---|---|
| 1 — Rangement | « Ranger les ordinateurs du service » |
| 2 — Recherche | « Retrouver un ancien courrier en deux secondes » |
| 3 — Validation | « On sait toujours où est le dossier » |
| 4 — Rapports | [texte voisin à écrire : aucune carte du brouillon ne parle des rapports] |

## Rôles à l'écran

Détail dans `roles-et-donnees.md`. Trois comptes en tout, un ou deux par vidéo.

| Compte | Prénom et métier de fiction | Ce qu'il fait |
|---|---|---|
| MINFI001 | Marie, responsable de l'organisation du service | Range un dossier de son poste (vidéo 1), consulte les rapports (vidéo 4) |
| MINFI002 | Rosine, agent du service financier | Retrouve un document (vidéo 2), voit son document validé (vidéo 3) |
| MGR001 | Célestin, chef de service | Vise le document de Rosine (vidéo 3) |

Depuis le 23/11, Marie (MINFI001) donne aussi la signature finale devant la caméra, dans la vidéo 3.

## Environnement et données

- Environnement de tournage (décision de O, 24/11) : les vidéos 2, 3 et 4 se tournent sur une pile jetable séparée, dont B écrit la procédure pour F. Ni le lot « vidéos » ni les prises ne touchent la pile de démonstration (`edossier_*`) ou le site en ligne : le déroulé du 30/11 garde ses compteurs. L'adresse de la pile n'est pas écrite ici et ne doit pas apparaître à l'écran.
- Jeu de données : profil de démonstration du projet (environ 400 documents, trois directions, deux bordereaux à valider) et jeu de 33 fichiers factices pour le rangement. Commande de remise à zéro et contrôles : `roles-et-donnees.md`.
- Ce qui ne doit jamais apparaître : l'écran de connexion et le code de vérification qui se remplit seul ; la barre d'adresse ; les matricules et mots de passe ; les adresses électroniques des comptes de démonstration (elles portent un nom de domaine réel) ; le nom d'utilisateur et les chemins du poste de tournage ; les mots techniques encore présents dans l'interface (« IndexedDB », « manifeste », « KB ») ; l'option figée sur « Chargement… ».

## Hors périmètre

- Connexion et code de vérification : coupés, ils ne servent pas le message.
- Import des fichiers vers le serveur, règles de classement, plan de classement, gestion des agents : réglages d'administrateur, sans intérêt pour ce public.
- Rejet d'un document : le second bordereau (« à rejeter ») n'est pas montré. Une seule idée par clip : le visa.
- ~~Signature finale par l'administrateur : faite hors caméra dans la vidéo 3 (voir l'hypothèse 5).~~ Retiré le 23/11 : la signature est filmée (voir « Décisions du PO »).
- Recherche dans le texte des documents scannés : plus parlante, mais non vérifiée pour ce dossier. À étudier pour une version suivante.
- Menu « Bibliothèque locale » : il sert à retrouver ses rangements passés ; il n'ajoute rien au message en 28 secondes.

## Plan B (démonstration en direct)

Sans objet : aucune démonstration en direct dans ce dossier.

## Décisions du PO (23/11/2026)

Ces décisions remplacent les hypothèses 1, 2 et 5 ci-dessous, et les durées des tableaux « Format » et « Poids maximal ».

1. **Nom de l'institution (hypothèse 1).** `MINFI` est un exemple. On peut le dire à l'écran ou inventer un autre nom pour la vidéo. Retenu : le dire, car c'est la solution qui ne change pas les données. Une mention « Données fictives de démonstration » reste visible pendant tout le clip, sur le bandeau des intertitres. Les noms de famille, les adresses électroniques et les matricules restent hors champ.
2. **Durée et rythme (hypothèse 2 et règle des 20 s).** Il n'y a plus de durée maximale par clip. Ce ne sont pas des formats courts de réseau social : les vidéos doivent être assez longues et assez lentes pour que le spectateur comprenne comment on se sert du produit. Règle de rythme pour la répétition :
   - chaque étape dure au moins 5 s ;
   - un intertitre reste au moins 3 s à l'écran ;
   - la souris se déplace lentement, et elle s'arrête environ 1 s sur un bouton avant le clic ;
   - le résultat d'un clic reste au moins 2 s à l'écran.
   Les durées des scénarios 1, 2 et 4 sont donc des minimums : elles seront allongées à la répétition. Estimation : vidéo 1 de 45 à 60 s, vidéo 2 environ 30 s, vidéo 3 au moins 42 s (réécrite avec la signature et l'ouverture de la pièce avant le visa), vidéo 4 environ 30 s. Les poids maximaux seront recalculés au même débit (environ 550 kbit/s, soit environ 4 Mo par minute).
3. **Signature finale (hypothèse 5).** Elle se fait devant la caméra. La vidéo 3 montre donc trois personnes : le chef qui vise, la responsable qui signe, puis l'agent qui est prévenu (voir `scenario-3-validation.md`).
   - **Le geste existe.** La tâche de signature apparaît dans « Tâches & Validations » de la responsable seulement après le visa du chef, car l'écran ne liste que l'étape en cours (`backend/app/api/v1/endpoints/workflows.py:280-288`). Le 22/11, l'écran était vide parce que le visa n'avait pas encore été donné.
   - **Écart relevé.** Avant le visa, les rapports comptent déjà cette étape « En attente de signature », car ils incluent les étapes qui ne sont pas encore ouvertes (`backend/app/services/reports_service.py:851`). C'est ce qui donnait « En attente de signature 2 » sans aucune tâche à l'écran.
   - **Libellé du bouton.** Sur main, le bouton s'appelle encore « Valider » pour toutes les étapes (`frontend/components/WorkflowTasks.tsx:104`). La release `a4acba95` le nomme d'après le type d'étape : « Viser » pour le visa, « Signer » puis une confirmation pour la signature finale (`frontend/lib/workflowAction.ts:12`, `:14`). Le tournage a lieu sur main après le report du 24 : on filme donc « Viser » et « Signer » (révision du 23/11).

4. **Découpage.** Une vidéo par fonctionnalité, et non par profil, est confirmé. Le visiteur de la page est un décideur qui cherche si l'outil règle son problème. Une série de vidéos par profil (agent, chef de service, administrateur) servirait à la formation des utilisateurs. Elle n'est pas prévue dans ce dossier.

5. **Version envoyée par messagerie (hypothèse 8).** Les quatre vidéos à la suite, plus la fin, en un seul fichier MP4, soit environ 2 min 30. Au débit retenu (environ 550 kbit/s), le fichier pèse environ 10 Mo au lieu de 6 Mo. Ce poids est à vérifier contre la limite d'envoi de la messagerie choisie, et le débit est à baisser s'il la dépasse.

6. **Hypothèses 3, 4, 6, 7 et 9 à 12 (deuxième série du 23/11).** Le PO retient les recommandations qu'on lui a soumises.
   - **3.** Une boucle muette de 12 s, extraite de la vidéo de rangement, passe en haut de la page. La vidéo complète est placée plus bas, à côté du texte sur le rangement. La page compte donc cinq fichiers vidéo.
   - **4.** La vidéo de rangement s'ouvre et se termine sur la fenêtre des dossiers de l'ordinateur, cadrée sans chemin ni nom d'utilisateur.
   - **6.** La règle de repli s'applique tout de suite, et la recherche se tourne avec le compte du chef de service (`MGR001`). Le relevé du 22/11 l'avait déjà montré : avec `MINFI002`, la recherche affiche « Aucun document trouvé. » (`releves-ecran-2026-11-22.md`). La personne à l'écran dans `scenario-2-recherche.md` change donc, de `MINFI002` à `MGR001`. Cette mise à jour est à faire avant la répétition.
   - **7.** Les rapports se tournent avec le compte de l'administrateur (`MINFI001`), qui voit toute l'institution.
   - **9.** L'enregistrement et l'export se font en 1440 × 900, avec l'interface agrandie à 125 %. Si un fichier est trop lourd, on baisse le débit avant de réduire la taille.
   - **10.** La phrase de fin est « Demandez une présentation. ». Le bouton de la page porte bien ce libellé (« Demander une présentation », `frontend/public/landing.html`, lignes 463, 492 et 849 de #553).
   - **11.** Une phrase courte est ajoutée à côté de la vidéo 4, par exemple « Voir ce que chaque service a traité ». Elle est posée sur la page avec les vidéos.
   - **12.** La page et la vidéo doivent dire la même chose. La page de #553 dit maintenant « Retrouver un ancien courrier en quelques secondes » (ligne 603), et tout son message parle de courriers, à commencer par le titre (ligne 486). Corriger le texte de la page aurait donc défait ce message : la vidéo cherche un courrier plutôt qu'une facture. Le mot cherché est « transmission », sur 8 courriers propres (`courriers-demo.md`). « lettre » et « courrier » sont écartés : à la recette, 40 titres les contiennent, avec des noms de personnes et des fautes volontaires. Les mentions de « facture » dans `scenario-2-recherche.md`, `roles-et-donnees.md` et `liste-tournage.md` sont à remplacer avant la répétition. La rapidité ne se prouve pas par une durée, puisque l'écran n'en affiche aucune.
   - **Messagerie (hypothèse 8).** La version envoyée par messagerie part sur WhatsApp. Les sources lues ne s'accordent pas sur la taille maximale d'une vidéo envoyée directement dans la conversation : 16 Mo, 64 Mo ou 100 Mo selon les cas. Aucune source officielle n'a été lue. On vise donc la limite la plus basse, 16 Mo, et le fichier prévu d'environ 10 Mo y tient. On envoie aussi un essai depuis un téléphone avant la diffusion. Au-delà de 16 Mo, on envoie le fichier comme un document (2 Go maximum selon les mêmes sources).

Toutes les hypothèses sont tranchées.

## Hypothèses à confirmer

Chaque hypothèse ci-dessous a été retenue par défaut pour écrire les scénarios. Le propriétaire du produit confirme ou corrige. Les hypothèses 1, 2 et 5 sont tranchées (voir « Décisions du PO » ci-dessus).

1. **Nom de l'institution à l'écran.** Les comptes de démonstration appartiennent à une institution nommée `MINFI`, qui est le sigle d'un ministère réel. Les vidéos seront publiques et copiées. Nous supposons que ce nom, ainsi que les noms de famille et les adresses des comptes de démonstration, ne doivent pas apparaître, et qu'il faut soit tourner sur une institution de fiction, soit cadrer pour que ces noms restent hors champ. Confirmez-vous, et laquelle des deux solutions préférez-vous ?
2. **Durée de la vidéo de rangement.** Le scénario du rangement dure 28 secondes. C'est dans le repère de la méthode pour un clip de page d'accueil (30 secondes au plus), mais au-dessus de la règle plus stricte de 20 secondes par clip. Nous supposons que vous acceptez cette exception parce que le rangement est la séquence la plus importante. Est-ce bien le cas ?
3. **Boucle d'en-tête.** Pour tenir 1,5 Mo au premier affichage de la page, nous supposons qu'une boucle de 12 secondes, extraite de la vidéo de rangement, s'affiche en haut de page, et que la vidéo complète de 28 secondes se trouve plus bas, près du texte sur le rangement. Cela fait cinq fichiers pour la page au lieu de quatre. Êtes-vous d'accord ?
4. **Fenêtre des dossiers du poste.** La vidéo de rangement s'ouvre et se termine sur la fenêtre des dossiers de l'ordinateur (avant : tout en vrac ; après : des dossiers rangés), et non sur un écran du produit. Nous supposons que c'est l'image qui parle le plus à votre prospect. Acceptez-vous de montrer une fenêtre de l'ordinateur, cadrée sans chemin ni nom d'utilisateur ?
5. **Signature finale hors caméra.** Dans le circuit de démonstration, le document n'est « Validé » chez l'agent qu'après deux étapes : le visa du chef de service, puis la signature finale de l'administrateur. Montrer trois personnes en 20 secondes embrouille le spectateur. Nous supposons donc que la signature finale est faite hors caméra, et qu'un intertitre le dit (« Après la signature finale : »). L'autre solution est de préparer, pour la vidéo seulement, un circuit à une seule étape où le visa du chef suffit. Laquelle retenez-vous ?
6. **Compte de la recherche.** La recherche par le mot « facture » a été vérifiée dans « Mes Documents », mais ce dossier ne dit pas avec quel compte. Nous supposons qu'elle se tourne avec le compte de l'agent (MINFI002), dont le menu est le plus simple. Si ce compte ne voit pas assez de documents pour que la liste se réduise de façon visible, nous passerons au compte du chef de service. Cela vous convient-il ?
7. **Compte des rapports.** Nous supposons que les rapports se tournent avec le compte de l'administrateur (MINFI001), qui voit l'institution entière, et non avec celui du chef de service, limité à son service. Est-ce le bon point de vue pour votre prospect ?
8. **Version envoyée par messagerie.** Nous supposons une seule vidéo de 90 secondes au plus, faite des quatre clips à la suite et d'une fin de 8 secondes, en un seul fichier MP4 de 6 Mo au plus. L'autre solution est d'envoyer seulement la vidéo de rangement (28 secondes, 2 Mo). Laquelle voulez-vous envoyer à votre prospect ?
9. **Résolution.** Vous avez fixé 1440 × 900. Nous supposons que l'enregistrement et l'export se font tous deux à cette taille, avec l'interface agrandie à 125 %, pour que le texte reste lisible sur un téléphone. Si le poids dépasse le budget, nous baisserons le débit avant de toucher à la taille. Êtes-vous d'accord ?
10. **Phrase de fin.** La version messagerie se termine par « Demandez une présentation. », pour reprendre les mots du bouton de la page (« Demander une présentation »). Ce libellé vient d'un brouillon de la page qui n'est pas encore publié. Est-ce bien le libellé définitif ?
11. **Texte voisin des rapports.** Le brouillon de la page n'a aucun texte sur les rapports. Nous supposons qu'un court texte sera ajouté à côté de la vidéo 4, par exemple « Voir ce que chaque service a traité ». Sans ce texte, le clip n'a pas de promesse à prouver et devrait sortir de la page. Voulez-vous ajouter ce texte ?
12. **Promesse de la recherche.** Le texte voisin prévu dit « Retrouver un ancien courrier en deux secondes ». Le clip montre la recherche d'une facture, pas d'un courrier, et la durée réelle n'a pas été mesurée. Nous supposons que le mot cherché ou le texte de la page sera ajusté pour que les deux disent la même chose. Lequel préférez-vous changer ?

## Correction du 24/11 : vidéos narrées

Le PO a demandé des vidéos narrées : « j'ai demandé que ce soit narré ». L'hypothèse « Son : non. Les vidéos sont muettes » (section « Public ») contredisait cette demande. Elle est remplacée par les règles ci-dessous. Les lignes d'origine restent en place, pour l'historique.

- **Son :** chaque vidéo complète (1 à 4) et la version messagerie ont une voix. Le texte et ses repères de temps sont dans `narration.md`.
- **Lecture sur la page d'accueil :** les navigateurs n'autorisent la lecture automatique que sans le son.
  - La boucle de 12 s en haut de page (décision 3) reste muette, sans voix.
  - Les vidéos complètes démarrent au clic du visiteur, avec le son.
  - Le visiteur qui garde le son coupé lit des sous-titres : un fichier WebVTT tiré du texte de `narration.md`, qu'il peut afficher ou masquer.
- **Version messagerie :** sous-titres incrustés dans l'image, car la vidéo démarre aussi sans le son dans la conversation.
- **Intertitres :** ils restent. Ils disent l'essentiel même sans le son ni les sous-titres.
- **Rythme :** les durées des plans s'allongent pour laisser parler la voix (environ 2,5 mots par seconde, au moins 1 s de marge par plan). Les durées à prévoir sont dans `narration.md`.
- **Leçon :** une hypothèse de cadrage qui contredit une demande du PO se vérifie auprès de lui avant le tournage.

## Décisions du PO (24/11/2026)

Le PO a validé le texte de la voix des quatre vidéos. Le texte et le détail des décisions sont dans `narration.md`, section « Texte validé par le PO (24/11) ».

- **Connexion :** elle est montrée dans les vidéos 2, 3 et 4.
- **Vidéo 3 :** seule la première connexion est filmée.
- **Vidéo 1 :** le titre « Importer » de l'étape 4 devient « Ranger » avant le tournage (ticket #626, V1.0). La démonstration locale et le site sont mis à jour avec ce titre avant le 30/11.
