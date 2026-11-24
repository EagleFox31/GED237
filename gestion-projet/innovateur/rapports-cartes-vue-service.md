# Rapports : afficher les cartes de synthèse aux profils limités à leur service ?

2026-11-23 · demande du PO transmise par O · code lu sur `release/v1.0.0` à `c2ed27eb` et sur la branche de #578 · L = lu dans la source, D = déduction de ma part · chiffrage en heures de session (h-s).

## Conclusion

1. **Oui, et dès la V1.0.** Le responsable (MGR001) et l'administrateur de service (UNIT001) voient les mêmes cartes que l'administrateur, calculées sur leur seul service. Le titre dit le périmètre (« Votre service : … »). Aucun total, moyenne ou classement de l'institution n'apparaît dans leur vue.
2. **Le serveur est prêt.** Toutes les routes `/reports/*` sont déjà limitées au service, et des tests le vérifient. Le travail est seulement côté interface : les cartes lisent aujourd'hui des compteurs qui ne sont chargés que pour l'institution.
3. **Coût : environ 2,5 h-s** (B 0 ; F 1,5 ; Q 1).

## 1. Ce que font les autres

| Outil | Ce que voit un chef d'équipe ou de service | Source |
|---|---|---|
| Power BI | L : un seul rapport, chaque utilisateur ne voit que ses lignes (sécurité au niveau des lignes) | [guide RLS](https://learn.microsoft.com/power-bi/guidance/rls-guidance), mis à jour le 02/01/2026 |
| ServiceNow | L : les mêmes indicateurs, avec les filtres « groupes que je gère », « mes groupes » ou « moi » | [Personalized visuals](https://www.servicenow.com/docs/r/now-intelligence/performance-analytics/personalized-visuals.html), mise à jour du 10/09/2026 |
| Zendesk Explore | L : un seul tableau de bord, avec une restriction qui suit l'utilisateur connecté | [article 5282695803290](https://support.zendesk.com/hc/en-us/articles/5282695803290), non daté |
| Paperless-ngx | L (source secondaire) : statistiques et compteurs de la boîte de réception filtrés par les droits de l'utilisateur | [relais du forum Cloudron](https://forum.cloudron.io/post/68748) ; le journal des versions officiel a répondu 403 |
| Maarch, DocuWare, M-Files, Alfresco | Aucune documentation lue sur des tableaux de bord par périmètre | — |

- **Approche A : les mêmes cartes, filtrées sur le périmètre.** C'est la pratique des quatre outils documentés. Il n'y a qu'une seule définition par chiffre, donc un service et l'institution se comparent. Microsoft la présente comme l'approche qui évite de dupliquer les contenus (L).
- **Approche B : une vue différente par rôle.** Ses avantages : on choisit les cartes selon les décisions propres au rôle, et un tableau de bord sert une seule tâche (L, [NN/g, 18/06/2017](https://www.nngroup.com/articles/dashboards-preattentive/)). Ses risques : plusieurs versions à maintenir, et des définitions qui divergent (L, même page Microsoft).
- **Je n'ai trouvé aucune source qui réserve les cartes de synthèse à la vue de toute l'institution.**

Pièges relevés, à intégrer :
- **Petit périmètre.** Un taux de 100 % ou de 0 % sur un petit nombre de documents trompe. L'Oregon Health Authority (mars 2015) déconseille de publier un taux de 100 % (L). D : afficher le nombre brut à côté du taux, par exemple « 100 % (140 / 140) ».
- **Périmètre non dit.** D : écrire le nom du service dans le titre.
- **Fuite par comparaison.** Une part du total ou un classement révèle les chiffres des autres services quand ils sont peu nombreux (L, Microsoft). D : ni rang ni moyenne de l'institution dans la vue d'un service.

## 2. Ce que fait le code

- **Serveur.** `reports_scope.py` limite au service et à ses sous-services tout rôle autre que l'administrateur et l'auditeur, sur les quatre routes `/reports/*`. Ce comportement est testé : `test_reports_scope_roles.py:146` (administrateur de service), `:169` (responsable) et `:256`.
  - `document-activity` renvoie `total_active_documents`, `classified_documents`, `in_progress_documents`, `to_classify_documents` (#576) et `by_status`.
  - `workflow-activity` renvoie `validation_documents` et `blocked_workflows_estimated`.
- **Interface.**
  - Pour le service, `useReportsData('unit')` charge déjà ces trois routes. Il ne charge pas les compteurs de l'institution (`useReportsData.ts:49-55`).
  - Plusieurs cartes sont calculées à partir de ces compteurs de l'institution (`reportsViewModel.ts:118-156`) : « Documents suivis » (`docsTotal`), « En cours », « Documents traités » et « Taux de traitement » (`byStatus` de `documentStats`). En vue service, ces cartes vaudraient donc 0. C'est sans doute pourquoi #578 les masque (`kpis={isUnitScope ? [] : …}` et onglet « Synthèse » retiré, `ReportsPage.tsx:64`, `:315`, `:337`, `:346`).

## 3. Ce qu'il faudrait

- **F, environ 1,5 h-s.**
  1. Calculer les cartes à partir de `documentActivity` et de `workflowActivity`, pour les deux vues, afin d'avoir une seule définition. Le taux de traitement devient `classified_documents / total_active_documents` (décision du PO).
  2. En vue service, rendre l'onglet « Synthèse » avec le titre « Votre service : … ». Retirer les cartes propres à l'institution : stockage, nombre de services suivis, « Services à revoir ».
  3. Remplacer « Alerte importante » par `signals.documents_needing_review`, car les reprises de classement ne sont chargées que pour l'institution.
  4. Afficher le nombre brut à côté du taux.
  5. Mettre à jour les tests du modèle de vue, ainsi que le test visuel `reports-unit-scope` de #578.
- **B, 0 h-s.** Le serveur est prêt et testé.
- **Q, environ 1 h-s.** Rejouer la recette avec UNIT001, MGR001 et l'administrateur, puis comparer chaque carte à la réponse de l'API. Pour UNIT001, B attend 140 suivis, 140 classés et 0 en cours.

## 4. Risque pour le 24/11

- **Régression chez l'administrateur.** Changer la source des cartes modifie aussi les chiffres de l'administrateur si `documentStats` et `document-activity` ne comptent pas les mêmes documents. Q compare les valeurs de l'administrateur avant et après, sur le jeu de démo. Valeur attendue pour le taux : 349 / 351.
- **Conflit de fusion.** Ce travail touche les mêmes lignes que la PR des cartes de F et que #578. Le plus simple est que F l'intègre à sa PR des cartes, sur la base de #578.
- **Repli si le temps manque.** Garder #578 tel quel (onglet « Services » seul) et reporter les cartes en V1.1. La page de l'administrateur de service reste alors pauvre : une barre « 140 », sans contexte.

## 5. Non vérifié

- Je n'ai rien exécuté. Les valeurs de UNIT001 viennent de B.
- Je n'ai pas vérifié que `documentStats.total` et `total_active_documents` sont égaux sur le jeu de démo.
- Maarch, DocuWare, M-Files et Alfresco : aucune documentation lue sur ce point.
