# Rapports : un document déposé mais pas encore rangé compte-t-il « en cours » ?

2026-11-23 · demande du PO transmise par O · code lu sur `release/v1.0.0` à `808cb27e` (#563 fusionnée) · chiffrage en heures de session (h-s).

## Conclusion

1. **Ne pas le compter dans « en cours », et afficher un chiffre séparé « À ranger ».** « En cours » ne compte alors que les documents dans un circuit de validation, ou revenus pour correction.
2. **Aujourd'hui, le code le compte déjà**, contrairement à la description de départ. « Documents en cours » additionne les brouillons, et tout document déposé naît brouillon. Le chiffre gonfle donc avec chaque dépôt et chaque import, et il ne redescend jamais pour un document qui ne passe pas en validation.
3. **Coût de la recommandation : environ 2,5 h-s**, soit 1,5 pour B et F, et 1 pour Q. Le chiffre « À ranger » existe déjà : c'est « Non classés », dans l'onglet Documents.

## 1. Ce que fait le code aujourd'hui (`808cb27e`)

| Chiffre affiché | Ce qu'il compte | Où |
|---|---|---|
| « Documents en cours » (synthèse) | statut `draft` + `in_review` + `returned`. Infobulle : « Brouillon, revue ou correction » | `frontend/profiles/tenant-admin/pages/reports/reportsViewModel.ts:147-152`, `:284-290` |
| « en cours » par service, et total des services | les mêmes statuts | `backend/app/services/reports_service.py:40`, `:337-339`, `:411-413` |
| Services « surchargés » | tout service qui a au moins un document « en cours » ou un retard | `reports_service.py:421-426` |
| « Alerte importante » | les **reprises de classement ouvertes** (décision manuelle demandée), pas tous les documents non rangés | `reportsViewModel.ts:87-94`, `:319-330` |
| « Non classés » (onglet Documents) | `classification_status` à `pending`, `needs_review` ou `rejected` | `reports_service.py:195-201`, `ReportsDocumentPanel.tsx:412` |

- **Tout document déposé naît `draft`** : dépôt (`documents.py:829`), import (`imports.py:256`, `import_execution_service.py:107`), ingestion (`ingestion.py:400`) et reprise (`classification_review_service.py:535`).
- Il ne passe `in_review` que s'il est envoyé en circuit (`workflows.py:244`) ou si une règle de routage lui ouvre une étape (`gedrules_service.py:427`).
- **Écart avec la description de départ.** « En cours » ne compte pas seulement les documents envoyés en validation : il compte aussi chaque document déposé, rangé ou non. Un document déposé et pas encore rangé figure donc dans trois chiffres : « en cours », « Non classés », et « Alerte importante » si une reprise est ouverte.
- **Effet de bord.** Un document rangé qui ne doit jamais passer en validation (archivage simple) reste `draft`, et donc « en cours » pour toujours. Il fait aussi passer son service pour « surchargé ».

## 2. Ce que font les outils comparables

| Outil | État « reçu, pas encore rangé » | Séparé de « en cours » ? | Source |
|---|---|---|---|
| Maarch Courrier (gestion du courrier, logiciel libre français, administrations) | statut « Nouveau courrier ou document non qualifié », bannette « Courriers à qualifier » (« Plis numériques à qualifier » pour les plis reçus) | **Oui** : « Courriers à qualifier » et « Mes courriers à traiter » sont deux bannettes, avec deux filtres de statut différents | [forum, fil 593](https://community.maarch.org/t/courrier-a-qualifier-suite-a-importation-pdf/593) · [exemples de bannettes](https://community.maarch.org/t/1001-exemples-de-bannettes/433) · [doc 18.10, pli numérique](https://docs.maarch.org/gitbook/html/MaarchCourrier/18.10/guu/guu_m2m/m2m_receipt.html) |
| DocuWare (GED commerciale) | le document est dans une « bannette » (*tray*) : « not yet archived ». Il entre dans le classeur une fois indexé | **Oui** : bannette et classeur sont deux lieux. Seul le classeur archive de façon probante | [Knowledge Center, Document trays](https://knowledgecenter.docuware.com/docs/document-trays) |
| Paperless-ngx (GED libre) | étiquette « boîte de réception » posée sur chaque document à son arrivée | **Oui** : les tableaux de bord affichent « inbox » à côté du total | [widget Homepage](https://gethomepage.dev/widgets/services/paperlessngx/) · [widget Homarr](https://homarr.dev/docs/widgets/paperless-ngx) |

- **Limites.** Les sources Maarch datent de 2018 (version 18.10), et les codes de statut ne sont pas définis dans les pages lues. Pour Paperless-ngx, le compteur vient d'outils tiers qui lisent son API : je n'ai pas vérifié qu'il existe dans le tableau de bord de base.
- Aucun des trois ne range le « reçu, pas encore qualifié » sous le même libellé que le « en traitement ».

## 3. Ce que disent les normes et les guides

- **ISO 15489-1:2016.** L'article 9 traite séparément des processus « création », « capture » et « classement et indexation » (9.4), ce que confirme la [table des matières DIN](https://www.din.de/de/mitwirken/normenausschuesse/nid/veroeffentlichungen/wdc-beuth:din21:253770461/toc-2504122/download). La norme a été confirmée en 2021 ([ISO](https://www.iso.org/standard/62542.html)). Je n'ai pas pu lire le texte des définitions : la page ISO renvoie 403.
- **Référentiel général de gestion des archives (Archives de France, 2013)** : il couvre le courrier et l'enregistrement, en amont du classement ([R2GA](https://info.gouv.fr/upload/media/organization/0001/01/sites_default_files_contenu_piece-jointe_2014_07_r2ga_document_complet_201310.pdf)). Lu par titre et résumé, pas en entier.
- **Services Publics+ (engagement 4).** Toute demande écrite reçoit un accusé de réception et une réponse dans un délai annoncé ([page de l'engagement](https://www.plus.transformation.gouv.fr/engagement/4)). Le délai court donc dès la réception, avant tout classement. C'est un argument pour **rendre visible** le stock « reçu, pas encore rangé », pas pour le mélanger au « en traitement ».
- Une lecture commune ressort des sources, mais c'est une **déduction de ma part, pas une citation** : capturer, classer et traiter sont trois étapes distinctes, et chacune a son propre stock à surveiller.

## 4. Risque de lecture pour un chef de service

- **« En cours » se lit spontanément « quelqu'un travaille dessus ».** C'est le sens de « courrier en cours de traitement » dans les outils de courrier. Le chef de service y voit la charge de ses agents.
- **Avec le calcul actuel, un import en masse fausse ce chiffre.** Par exemple, 2 000 archives anciennes importées ou un lot de scans du jour s'affichent comme 2 000 dossiers « en cours ». Le chef de service peut conclure à un retard ou à une surcharge qui n'existent pas.
- **À l'inverse, cacher le « pas encore rangé » serait pire.** Un document reçu non rangé est introuvable par la recherche par activité, et le délai de réponse court déjà. Il faut donc un chiffre à part, nommé en français courant : « À ranger ».

## 5. Options et coût

| Option | Effet | Coût (h-s) |
|---|---|---|
| A. Compter (état actuel) | Aucun changement. Seule l'infobulle change pour dire « tout document non finalisé ». Le chiffre reste gonflé par les dépôts et les imports, et par l'archivage simple | 0,5 (F, texte) |
| B. Ne pas compter, sans chiffre séparé | Retire les non-rangés de « en cours ». Les brouillons **rangés** hors circuit restent comptés, donc le gonflement par l'archivage simple demeure. Le stock à ranger n'est plus visible dans la synthèse | 1,5 (B 0,5 : filtre et test ; F 0,5 : le calcul se fait aujourd'hui côté client à partir de `by_status` ; Q 0,5) |
| **C. Recommandée** : « En cours » = `in_review` + `returned`, avec une tuile « À ranger » dans la synthèse | « En cours » ne mesure plus que les circuits. « À ranger » reprend le calcul de « Non classés », déjà fait par le serveur. « Surchargé » ne s'allume plus pour un simple dépôt | 2,5 (B 0,5 : constante `IN_PROGRESS_STATUSES` et tests ; F 1 : calcul, tuile, infobulles et tests ; Q 1 : rejeu de la recette des rapports) |

- **Cas limite de C.** Un document envoyé en circuit avant d'être rangé compte dans les deux chiffres. C'est exact, et rare : je ne propose pas de l'exclure.
- **Point lié, hors de la question posée.** « Taux de traitement » divise les documents finalisés par tous les documents. Les documents en archivage simple, qui restent `draft`, font donc baisser ce taux. C'est à traiter avec la même décision si le PO retient C.

## 6. Question au PO

> Aujourd'hui, le chiffre « Documents en cours » des rapports compte tout document qui n'est pas encore finalisé, y compris ceux que l'on vient de déposer et qui ne sont pas encore rangés.
>
> Exemple : un service a 120 documents. 30 viennent d'être déposés et ne sont pas encore rangés, 50 sont rangés et ne passent pas par une validation, 25 attendent un visa, 5 sont revenus pour correction et 10 sont validés. Le rapport affiche aujourd'hui « 110 documents en cours ».
>
> Je propose d'afficher deux chiffres : « En cours : 30 » (les 25 en attente de visa et les 5 en correction) et « À ranger : 30 » (les documents déposés à classer). Les 50 documents rangés sans validation ne sont alors plus comptés comme « en cours ».
>
> Est-ce que vous retenez ces deux chiffres ?

### Décision du PO (23/11)

- **Option C retenue** : « En cours » = documents en attente de visa ou revenus pour correction (`in_review` + `returned`), avec un chiffre séparé « À ranger ».
- **Répartition (O, 23/11)** : B et F y travaillent depuis 05:00 ; Q rejouera la recette des rapports à la livraison.
- **Taux de traitement** (décision du PO du 23/11 au matin, transmise par O) :
  - tout document rangé compte comme traité, qu'il ait été validé ou non ;
  - calcul : documents classés / documents actifs, côté interface seulement (B a vérifié que le backend ne calcule aucun taux) ;
  - valeur attendue sur le jeu de démo : MINFI001, 349 / 351.
- **Menu « Rapports »** (décision du PO du 23/11, transmise par O) : l'entrée est ajoutée au menu de l'administrateur de service et de l'auditeur, en V1.0.
- **Vue de l'administrateur de service** (décision du PO du 23/11, transmise par O) : il passe en vue « service », comme le manager.

## 7. Non vérifié

- Je n'ai rien exécuté : la lecture du code porte sur `808cb27e`, sans données réelles.
- Les libellés Maarch et le compteur Paperless-ngx sont tirés de sources secondaires ou anciennes (voir § 2).
- Les définitions d'ISO 15489-1 n'ont pas été lues (page payante, erreur 403).
