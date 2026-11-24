# Scénario — Vidéo 3 : faire valider un document

Fiche de cadrage : `fiche-cadrage.md` — Durée cible : pas de maximum, règle de rythme du 23/11 (voir « Décisions du PO » dans la fiche) — Durée totale du scénario : 42 s au moins

**Mis à jour le 23/11/2026** : la signature finale se fait devant la caméra (décision du PO). Elle ajoute un troisième rôle, Marie.

Statut : **tourné le 24/11/2026** (prise 2), en trois fenêtres. Rendu de 101,5 s. La séquence a été vérifiée après le correctif des notifications : la cloche de Rosine reçoit la notification, le repli n'a pas servi. Les relevés du tournage sont reportés dans les étapes et dans « Points à constater ».

Historique : avant le tournage, les notifications (la cloche) du valideur et du propriétaire sont en cours de correction. À la recette du 22/11/2026, le circuit lui-même fonctionnait (visa du chef, signature finale, carte « Validé » chez l'agent), mais ni le chef ni l'agent n'étaient prévenus dans la cloche.

Libellés vérifiés à l'écran le 22/11 : « Tâches & Validations », « Valider », « Rejeter », le titre « Bordereau de mandatement - à viser », la carte « Validé » chez l'agent. Libellés relevés dans les données de démonstration, non vus à l'écran pour ce dossier : « Visa du chef de service » (étape 1), « Signature finale » (étape 2). **Relevé du 24/11 :** l'entrée de menu chez Célestin s'appelle désormais « Tâches & suivi », avec « 2 tâches en attente ». Les étapes ci-dessous utilisent ce libellé.

Révision du 23/11, d'après le code de la release `a4acba95` : le libellé du bouton dépend du type d'étape.
- Le visa affiche « Viser » (`frontend/lib/workflowAction.ts:12`).
- La signature finale affiche « Signer », puis une boîte « Signer ce document ? » dont le bouton est « Signer » (`workflowAction.ts:14`, `:22`, `:25`).
- « Valider » ne s'affiche que pour un type d'étape sans libellé propre (`workflowAction.ts:16`).

Les boutons du tournage sont donc « Viser » et « Signer ». Q a mesuré « Viser » le même jour. Depuis #609, chaque carte montre aussi une tuile de format qui ouvre la fiche plein écran. Ces libellés sont à revoir à l'écran sur main, après le report du 24.

## Vue d'ensemble

| Séquence | Idée unique | Douleur traitée | Rôles à l'écran | Durée |
|---|---|---|---|---|
| S1 | Le chef vise, la responsable signe, l'agent sait que c'est validé | « Le document attend sur un bureau, personne ne sait où il en est. » | Célestin, chef de service (MGR001), puis Marie, responsable (MINFI001), puis Rosine, agent (MINFI002) | 42 s |
| Fin | Aucune dans le clip : le bouton de la page porte l'action | | | 0 s |

Trois comptes : le message exige de suivre le document d'un bureau à l'autre, du visa à la signature, jusqu'à celle qui attend. Chaque changement de rôle est annoncé par l'intertitre.

## Séquence S1 — On sait toujours où est le dossier

- Annonce : « Votre document est validé. » (l'écran de l'agent, dès la première image)
- Conclusion : « L'agent est prévenu. »
- État de départ de la séquence : deux sessions déjà ouvertes, dans deux fenêtres séparées. Chez Célestin : écran « Tâches & suivi », « 2 tâches en attente », dont « Bordereau de mandatement - à viser ». Chez Rosine : l'écran où elle suit ses documents [libellé à relever : nom de l'écran et de l'entrée de menu], cloche sans notification. Pour l'étape E1, le circuit est déjà terminé (prise faite après E5).

| Étape | État de départ requis | Action à l'écran | Ce que le spectateur doit voir | Intertitre exact | Durée |
|---|---|---|---|---|---|
| S1-E1 | Circuit terminé pour « Bordereau de mandatement - à viser » (prise faite après E7) | Aucune : annonce | Chez Rosine : la carte du document avec la mention « Validé » | « Votre document est validé. » | 5 s |
| S1-E2 | Chez Célestin : « Tâches & suivi », la tâche du bordereau en attente | Aucune : changement de rôle annoncé | L'écran « Tâches & suivi », la tâche « Visa du chef de service », la ligne « Document : Bordereau de mandatement - à viser », la tuile « PDF » du document sur la carte, les boutons « Viser » et « Rejeter ». Recadrer sur cette tâche | « Le chef reçoit le document. » | 5 s |
| S1-E2 bis (retenue, accord du PO du 23/11) | Tâche affichée | Clic sur la tuile « PDF » de la carte, puis fermeture de la fiche (« Quitter la fiche ») | La fiche plein écran avec l'aperçu du bordereau, puis retour à la carte. Tourné le 24/11 | (l'intertitre de E2 reste) | 3 s |
| S1-E3 | Tâche affichée | La souris s'arrête sur « Viser », puis clic | La tâche disparaît de la liste ; message « Document visé : « Bordereau de mandatement - à viser » » (`workflowAction.ts:30`) | « Il le vise en un clic. » | 5 s |
| S1-E4 | Chez Marie (MINFI001) : « Tâches & suivi », la tâche de signature du bordereau. Elle n'apparaît qu'après le visa de E3 | Aucune : changement de rôle annoncé | L'écran « Tâches & suivi » de Marie, la tâche [libellé à relever : nom de l'étape de signature dans le jeu de démonstration] pour « Bordereau de mandatement - à viser ». Menu latéral hors champ | « La responsable signe à son tour. » | 5 s |
| S1-E5 | Tâche de signature affichée | La souris s'arrête sur « Signer », puis clic ; dans la boîte « Signer ce document ? », clic sur « Signer » | La tâche disparaît de la liste | (l'intertitre de E4 reste) | 5 s |
| S1-E6 | Chez Rosine : signature faite, cloche avec une notification non lue | Aucune : changement de rôle annoncé | L'écran de Rosine, la cloche qui porte un signe de nouveauté [libellé à relever : pastille ou compteur]. La cloche de l'agent, vide à la recette du 22/11, reçoit la notification au tournage du 24/11 | « L'agent est prévenu. » | 5 s |
| S1-E7 | Notification non lue | Clic sur la cloche | La notification qui annonce la validation, puis la carte « Validé ». Texte actuel, relevé le 24/11 : « Le workflow pour votre document 'Bordereau de mandatement - à viser' a été approuvé et terminé. » **Question ouverte au PO** (voir « Points à constater ») | (l'intertitre de E6 reste) | 6 s |
| S1-E8 | Carte « Validé » affichée | Aucune : image tenue | La même image que E1, immobile. Elle enchaîne sans à-coup sur E1 pour la boucle | (aucun nouveau texte) | 3 s |

Total : 5 + 5 + 3 + 5 + 5 + 5 + 5 + 6 + 3 = 42 s (E1 et E2 durent 5 s chacune, selon la règle de rythme du 23/11 ; E2 bis, 3 s, retenue par le PO le 23/11). C'est un minimum : la répétition fixe la durée réelle.

Transition vers la suite : aucune dans le clip. Dans la version messagerie : coupe franche vers la vidéo 4.

## Les intertitres lus seuls

« Votre document est validé. » — « Le chef reçoit le document. » — « Il le vise en un clic. » — « La responsable signe à son tour. » — « L'agent est prévenu. »

## Repères de rôle

- Le nom affiché en haut de l'écran change avec le compte. S'il montre un nom de famille, le cadrer hors champ et s'appuyer sur l'intertitre (voir l'hypothèse 1 de la fiche de cadrage).
- Les trois fenêtres ont la même taille, la même échelle et le même thème.
- Clip court : aucun écran de connexion, les trois sessions (Célestin, Marie et Rosine) sont ouvertes avant la prise. Le rendu du 24/11 filme la connexion de Célestin (réplique `g02`).
- Chez Marie, recharger « Tâches & suivi » hors caméra après le visa de E3, si la tâche de signature n'apparaît pas seule.

## Si la notification de l'agent n'est pas corrigée à temps

**Non utilisé :** au tournage du 24/11, la cloche de Rosine a reçu la notification. Le repli reste écrit pour mémoire.

Repli écrit, à n'utiliser que sur décision du propriétaire du produit : retirer E6 et E7, terminer sur la carte « Validé » chez Rosine avec l'intertitre « L'agent voit : validé. », durée 33 s au moins. La promesse « notification au propriétaire » n'est alors plus montrée, et le texte voisin de la page ne doit pas la faire.

## Points à constater avant tournage

- Le correctif des notifications est en ligne : la cloche de Célestin annonce la tâche, la cloche de Rosine annonce la validation. **Constaté le 24/11** pour la cloche de Rosine.
- Nombre exact de tâches en attente chez Célestin. Le jeu de démonstration en prévoit deux ; la recette du 22/11/2026 en a relevé trois sur l'environnement en ligne. La prise se fait sur la pile jetable séparée, chargée avec le jeu `demo` seul (décision de O, 24/11). **Constaté le 24/11 :** « 2 tâches en attente ».
- Ce que Rosine voit entre le visa et la signature finale [libellé à relever : état intermédiaire de la carte]. Il ne doit pas apparaître dans le clip.
- Le geste de signature est filmé (E4, E5). Lu dans le code le 23/11, pas encore vu à l'écran : la tâche apparaît dans « Tâches & suivi » de Marie après le visa, avec les boutons « Signer » et « Rejeter » sur la release `a4acba95` (« Valider » sur main avant le report du 24). L'étape s'appelle « Signature finale » dans les données de démonstration. **Constaté le 24/11 :** « Viser », « Rejeter », le message « Document visé : « Bordereau de mandatement - à viser ». », puis « Signer » et la confirmation « Signer » ; aucune étiquette de test à l'écran.
- Texte exact, date et heure de la notification de Rosine : pas de mot technique, pas de nom de famille. **Texte actuel, filmé le 24/11 :** « Le workflow pour votre document 'Bordereau de mandatement - à viser' a été approuvé et terminé. »
- **Question ouverte au PO :** le texte contient le mot technique « workflow ». Un nouveau texte demande un correctif de l'application et oblige à refaire toute la prise de la vidéo 3. Réponse du PO attendue ; le rendu actuel garde le texte ci-dessus.
- La cloche de Rosine ne contient aucune notification d'une prise précédente.
- Délai entre la signature finale et l'arrivée de la notification : s'il faut recharger la page, le faire hors caméra.
- Le titre du document contient « à viser » : acceptable pour une démonstration, mais un titre plus naturel (« Bordereau de mandatement n° 12 ») serait plus crédible. À décider avec les données (voir `roles-et-donnees.md`).

## Contrôles du scénario

- [x] La séquence porte une seule idée et répond à la douleur 3 de la fiche de cadrage.
- [x] La première image montre un résultat, pas une connexion ni un menu.
- [x] Chaque étape a un effet visible ; la connexion et les menus sont coupés. La signature finale est filmée.
- [x] Aucun terme interne dans les intertitres ; six mots au plus.
- [x] Les intertitres lus seuls, à la suite, racontent l'histoire.
- [x] Les trois changements de rôle sont justifiés par le message et annoncés par un intertitre.
- [x] Chaque étape respecte la règle de rythme du 23/11 (5 s au moins).
- [x] Chaque « état de départ requis » est produit par le jeu de données ou par une étape précédente : l'état de départ vient du jeu `demo`, constaté au tournage du 24/11 (la séquence consomme le bordereau : remise à zéro entre deux prises).
- [x] La séquence a été revérifiée après le correctif des notifications : E4 et E5, au tournage du 24/11.
