# DEC-2026-004 — Acceptations du PO pour le tag v1.0.0-rc.1

- **Statut** : ACCEPTÉ (PO, 2026-11-24 09:00). Réponse du PO, mot pour mot : « 1 oui, 2 à 6 acceptés ».
- **Version visée** : `release/v1.0.0` au SHA final `1e055765` (fusion de #596, après #617).
- **Source** : liste de six points soumise au PO par l'orchestrateur le 24/11, préparée à partir de la grille GO/NO-GO du 23/11.

## Critères tenus sans réserve au SHA `1e055765`

- Critère 1 : #614 est dans la release.
- Critère 2 : gates du tag verts. L'uat 45351278854 donne 96 réussis et 1 sauté attendu (SC-V11-05), sans instable. La CI complète 45351244062 est verte. Le détail est dans `recette/uat-2026-11-23.md`.
- Critères 3 et 4 : la remise à zéro et les mesures C2/C3 ont été faites le 23/11. Depuis, seul le code de `frontend/services/localOrganizer/arrangement.ts` a changé (#617), avec sa spec ; le reste est de la documentation, sans effet sur les données ni sur le serveur.
- Critère 8 : #596 est fusionnée.

## Décisions du PO

| N° | Point soumis | Décision |
|---|---|---|
| 1 | Recharger le jeu de démonstration local pour jouer les écrans de la H-30 | **Oui.** 6a recharge le jeu, puis Q joue les écrans (critère 6). |
| 2 | Critère 5 : restauration prouvée sur le même poste, dans des conteneurs jetables, sans poste de secours séparé ; fichier de sauvegarde du 23/11 et non du 21/11 | **Acceptée** comme réserve. |
| 3 | Critère 6 : preuve HTTPS tenue avec le script de #469, qui n'est pas dans la release (le script de la release échoue sous Windows) | **Acceptée** comme réserve. |
| 4 | Critère 6 : images en ligne du 22/11, non reconstruites ; code vérifié par empreinte | **Acceptée** comme réserve. |
| 5 | Critère 7 : recette du PO | **Acceptation écrite.** Les recettes de F, B et Q du 21 au 23/11 valent recette du PO pour la rc.1. Le parcours de rangement est à rejouer, car il a changé avec #617. |
| 6 | Limite connue de #617 : un fichier dont le nom mêle deux thèmes peut être proposé dans le mauvais dossier, avec la mention « à vérifier » | **Acceptée.** Elle figure dans les notes de version. |

## Hors acceptation

- **Garde hors ligne** : ce n'est pas une réserve à accepter. Il est joué par le vrai preflight, et il est bloquant.

## Reste à faire avant le tag

- Écrans de la H-30 sur `1e055765`, une fois le jeu de démonstration rechargé (Q). Le résultat va dans `recette/h30-2026-11-23.md`, section « Passe sur `1e055765` ».
- Rejouer le parcours de rangement après #617.
- Vrai preflight, garde hors ligne compris.

Fait le 24/11 : écrans conformes (Q, 09:29), rangement 5/20/4 (09:29), preflight PRÊT avec rc=0 (O, 09:30). Tag `v1.0.0-rc.1` posé à 09:30 sur `1e055765`. Détail dans `recette/h30-2026-11-23.md`.
