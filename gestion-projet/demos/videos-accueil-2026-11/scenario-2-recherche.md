# Scénario — Vidéo 2 : retrouver un document par la recherche

Fiche de cadrage : `fiche-cadrage.md` — Durée cible : 6 à 20 s (clip de page d'accueil) — Durée totale du scénario : 18 s

Statut : scénario écrit, non répété, non tourné. Vérifié à l'écran lors de la recette du 22/11/2026 : l'écran « Mes Documents », la recherche par le mot « facture », l'ouverture d'un document. Révision du 23/11 : compte de Célestin (MGR001) et mot « transmission », sur les 8 courriers de `courriers-demo.md` (décision 6 de la fiche de cadrage).

## Vue d'ensemble

| Séquence | Idée unique | Douleur traitée | Rôle à l'écran | Durée |
|---|---|---|---|---|
| S1 | Un mot suffit pour retrouver un document | « On ne retrouve jamais le bon document. » | Célestin, chef de service (MGR001) | 18 s |
| Fin | Aucune dans le clip : le bouton de la page porte l'action | | | 0 s |

Un seul compte, aucun changement de rôle.

## Séquence S1 — Retrouver un document

- Annonce : « Le bon document, retrouvé. » (le document ouvert, dès la première image)
- Conclusion : « Ouvrez-le d'un clic. »
- État de départ de la séquence : session de Célestin déjà ouverte, écran « Mes Documents », champ de recherche vide, liste complète affichée. Pour l'étape E1, le document est déjà ouvert (prise faite après E5).

| Étape | État de départ requis | Action à l'écran | Ce que le spectateur doit voir | Intertitre exact | Durée |
|---|---|---|---|---|---|
| S1-E1 | Un courrier de démonstration ouvert (prise faite après E5) | Aucune : annonce | La fiche plein écran du courrier, onglet « Détails & Aperçu » : son titre et l'aperçu lisible du PDF (#607) [libellé à relever : « Courrier de transmission - rapport d'exécution du budget 2024 », à confirmer] | « Le bon document, retrouvé. » | 3 s |
| S1-E2 | Écran « Mes Documents », recherche vide | Aucune : la liste complète est affichée | Une longue liste de documents et son nombre total [libellé à relever : compteur de la liste avec ce compte] | « Des centaines de documents. » | 3 s |
| S1-E3 | Champ de recherche vide | Clic dans le champ de recherche, saisie lente du mot « transmission » | Le mot s'écrit dans le champ [libellé à relever : texte d'invite du champ ; relevé dans le code, non vu à l'écran : « Rechercher par titre, mot-clé ou catégorie… »] | « Tapez un mot. » | 4 s |
| S1-E4 | Mot saisi | Touche Entrée : la liste ne se filtre qu'après (recette du 22/11) | La liste réduite aux 8 courriers de transmission [à relever : ordre d'affichage] | « Seuls les bons courriers restent. » | 3 s |
| S1-E5 | Liste réduite | Clic sur le courrier de 2024 | Le document s'ouvre : même image que E1 | « Ouvrez-le d'un clic. » | 3 s |
| S1-E6 | Document ouvert | Aucune : image tenue | La même image, immobile. Elle enchaîne sans à-coup sur E1 pour la boucle | (aucun nouveau texte ; l'intertitre de E5 reste) | 2 s |

Total : 3 + 3 + 4 + 3 + 3 + 2 = 18 s.

Transition vers la suite : aucune dans le clip. Dans la version messagerie : coupe franche vers la vidéo 3.

## Les intertitres lus seuls

« Le bon document, retrouvé. » — « Des centaines de documents. » — « Tapez un mot. » — « Seuls les bons courriers restent. » — « Ouvrez-le d'un clic. »

## Points à constater avant tournage

- Avec le compte de Célestin, combien de documents la liste affiche-t-elle avant la recherche ? L'intertitre « Des centaines de documents. » n'est vrai que si le compteur dépasse 200. Sinon, le remplacer par « Beaucoup de documents. » (hypothèse 6 de la fiche de cadrage).
- « transmission » doit donner exactement les 8 courriers (contrôle du lot, `courriers-demo.md`).
- Aucun autre document ne contient « transmission » : vérifié sur la recette le 23/11, à revérifier sur la pile de tournage.
- La liste ne se filtre qu'après la touche Entrée (recette du 22/11) : la saisie lente reste, puis Entrée.
- Temps d'affichage des résultats : plus de deux secondes sans changement se coupe au montage.
- Titre, date et objet du courrier ouvert en E1 et E5 : ceux de DEMO-COURRIER-01, sans nom de personne.
- Le document s'ouvre en fiche plein écran avec l'aperçu du fichier (#607, `DocumentDetailModal.tsx`, ouverte depuis « Mes Documents »). À vérifier : le PDF d'une page de `courriers-demo.md` s'affiche bien dans l'aperçu. La fiche n'est sur main qu'après le report du 24.
- Le texte voisin de la page promet « en deux secondes » : chronométrer de la fin de la saisie à l'ouverture du document. Si c'est plus long, changer le texte de la page (hypothèse 12 de la fiche de cadrage).
- Les colonnes de la liste ne montrent ni adresse électronique ni nom de famille d'un compte de démonstration ; sinon recadrer.

## Contrôles du scénario

- [x] La séquence porte une seule idée et répond à la douleur 2 de la fiche de cadrage.
- [x] La première image montre un résultat, pas une connexion ni un menu.
- [x] Chaque étape a un effet visible ; la connexion et le menu sont coupés.
- [x] Aucun terme interne dans les intertitres ; six mots au plus.
- [x] Les intertitres lus seuls, à la suite, racontent l'histoire.
- [x] Aucun changement de rôle.
- [x] La somme des durées (18 s) tient dans la durée cible (20 s au plus).
- [ ] Chaque « état de départ requis » est produit par le jeu de données : à constater à la répétition (la recherche ne modifie rien ; aucune remise à zéro entre deux prises).
- [ ] Les libellés à relever sont relevés : titre du courrier, compteur de la liste, texte d'invite, nombre de résultats, mode d'ouverture.
