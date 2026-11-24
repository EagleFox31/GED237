# Scénario — Vidéo 2 : retrouver un document par la recherche

Fiche de cadrage : `fiche-cadrage.md` — Durée cible : 6 à 20 s (clip de page d'accueil) — Durée totale du scénario : 18 s

Statut : **tourné le 24/11/2026** (prise 3). Rendu de 91 s avec voix et sous-titres, monté sur les répliques `s2-recherche-g01` à `g10`, et non sur les intertitres E1 à E6 ci-dessous, qui restent le plan du clip court. Les relevés du tournage sont reportés dans les étapes et dans « Points à constater ».

Historique : Vérifié à l'écran lors de la recette du 22/11/2026 : l'écran « Mes Documents », la recherche par le mot « facture », l'ouverture d'un document. Révision du 23/11 : compte de Célestin (MGR001) et mot « transmission », sur les 8 courriers de `courriers-demo.md` (décision 6 de la fiche de cadrage).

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
| S1-E1 | Un courrier de démonstration ouvert (prise faite après E5) | Aucune : annonce | La fiche plein écran du courrier, onglet « Détails & Aperçu » : son titre « Courrier de transmission - rapport d'exécution du budget 2024 » et l'aperçu lisible du PDF (#607) (relevé du 24/11) | « Le bon document, retrouvé. » | 3 s |
| S1-E2 | Écran « Mes Documents », recherche vide | Aucune : la liste complète est affichée | Une longue liste de documents. Relevé du 24/11 : « Mes Documents » affiche 100 cartes et aucun compteur total | « Beaucoup de documents. » (hypothèse 6 : « Des centaines de documents. » n'est pas montrable sans compteur) | 3 s |
| S1-E3 | Champ de recherche vide | Clic dans le champ de recherche, saisie lente du mot « transmission » | Le mot s'écrit dans le champ Texte d'invite du champ, vu à l'écran le 24/11 : « Rechercher par titre, mot-clé ou catégorie… » | « Tapez un mot. » | 4 s |
| S1-E4 | Mot saisi | Aucune touche Entrée : la liste se filtre pendant la frappe, après un court délai, et l'adresse prend le paramètre `?q=` (relevé du 24/11) | La liste réduite exactement aux 8 courriers de transmission | « Seuls les bons courriers restent. » | 3 s |
| S1-E5 | Liste réduite | Clic sur le courrier de 2024 | Le document s'ouvre : même image que E1 | « Ouvrez-le d'un clic. » | 3 s |
| S1-E6 | Document ouvert | Aucune : image tenue | La même image, immobile. Elle enchaîne sans à-coup sur E1 pour la boucle | (aucun nouveau texte ; l'intertitre de E5 reste) | 2 s |

Total : 3 + 3 + 4 + 3 + 3 + 2 = 18 s.

Transition vers la suite : aucune dans le clip. Dans la version messagerie : coupe franche vers la vidéo 3.

## Les intertitres lus seuls

« Le bon document, retrouvé. » — « Beaucoup de documents. » — « Tapez un mot. » — « Seuls les bons courriers restent. » — « Ouvrez-le d'un clic. »

## Points à constater avant tournage

- Avec le compte de Célestin, combien de documents la liste affiche-t-elle avant la recherche ? **Constaté le 24/11 :** 100 cartes, sans compteur total. L'intertitre devient « Beaucoup de documents. » (hypothèse 6 de la fiche de cadrage).
- « transmission » doit donner exactement les 8 courriers (contrôle du lot, `courriers-demo.md`). **Constaté le 24/11 :** exactement 8.
- Aucun autre document ne contient « transmission » : vérifié sur la recette le 23/11, puis sur la pile de tournage le 24/11.
- **Constaté le 24/11 :** la liste se filtre pendant la frappe, après un court délai, sans touche Entrée ; l'adresse prend le paramètre `?q=`. La saisie lente suffit. (La recette du 22/11 avait relevé un filtrage après Entrée.)
- Temps d'affichage des résultats : plus de deux secondes sans changement se coupe au montage.
- Titre, date et objet du courrier ouvert en E1 et E5 : ceux de DEMO-COURRIER-01, sans nom de personne. **Constaté le 24/11 :** la date visible est la date de création des métadonnées (JJ/MM/AAAA) ; l'objet n'est lisible que dans le PDF.
- Le document s'ouvre en fiche plein écran avec l'aperçu du fichier (#607, `DocumentDetailModal.tsx`, ouverte depuis « Mes Documents »). **Constaté le 24/11 :** le PDF d'une page de `courriers-demo.md` s'affiche dans l'aperçu (adresse `blob:`). La fiche est sur main depuis le report du 24/11.
- Le texte voisin de la page promet « en deux secondes » : chronométrer de la fin de la saisie à l'ouverture du document. Si c'est plus long, changer le texte de la page (hypothèse 12 de la fiche de cadrage).
- Les colonnes de la liste ne montrent ni adresse électronique ni nom de famille d'un compte de démonstration ; sinon recadrer.

## Contrôles du scénario

- [x] La séquence porte une seule idée et répond à la douleur 2 de la fiche de cadrage.
- [x] La première image montre un résultat, pas une connexion ni un menu.
- [x] Chaque étape a un effet visible ; dans le clip court, la connexion et le menu sont coupés. Le rendu de 91 s filme la connexion (réplique `g02`).
- [x] Aucun terme interne dans les intertitres ; six mots au plus.
- [x] Les intertitres lus seuls, à la suite, racontent l'histoire.
- [x] Aucun changement de rôle.
- [x] La somme des durées (18 s) tient dans la durée cible (20 s au plus).
- [x] Chaque « état de départ requis » est produit par le jeu de données : constaté au tournage du 24/11 (la recherche ne modifie rien ; aucune remise à zéro entre deux prises).
- [x] Les libellés à relever sont relevés le 24/11 : titre du courrier, absence de compteur, texte d'invite, 8 résultats, ouverture en fiche plein écran.
