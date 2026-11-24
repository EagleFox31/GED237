# Veille : canal d'envoi du code de connexion en V1.1 (#154)

- **Pour** : O, puis le PO. Innovateur, 17/11/2026, sur `main` b43e95f. Demande d'O du 17/11.
- **Question** : par quel canal le code à usage unique doit-il arriver, dans une administration camerounaise où Internet est intermittent ?
- **Niveaux** : `Vérifié` (lu dans le code, une PR ou une source citée), `Déduit` (raisonnement à partir de faits vérifiés), `À vérifier` (fait absent).

## 1. Point de départ (`Vérifié`)

- En rc.1, le code ne s'affiche que si `ENVIRONMENT=development` (`auth_service.py` l. 121 sur b43e95f). Rien n'est envoyé. Mise à jour du 24/11 : sur main dcb6cc4b, le test est à la l. 126 et exige en plus `LOGIN_DEMO_HINTS` (l. 127).
- #154 ajoute un port d'envoi (`otp_delivery.py`) et un canal `email`. Ajouter un canal, c'est une classe et une entrée de registre (corps de #154, RAIDER R).
- Le canal `email` de #154 passe par le service e-mail existant, qui appelle **Resend** (`RESEND_API_KEY`, `RESEND_FROM`). Resend est un service en ligne : **sans Internet, aucun code ne part**.
- DEC-2026-004 « Secours du TOTP obligatoire pour les comptes à privilèges » (option d, retenue par le PO le 17/11) :
  - comptes à privilèges : TOTP obligatoire, codé dans #193. Au 24/11, #193 est encore en brouillon et main ne contient aucun code TOTP : cette règle ne s'applique qu'après sa fusion ;
  - comptes ordinaires : code par e-mail, TOTP proposé sans obligation.
  - La contrainte du PO y est écrite : « une application imposée à tous sera contournée ou bloquera des comptes ».
- Le modèle `User` a déjà `email` et `phone` (`models/user.py` l. 44 et 54).

## 2. Comparaison

| Option | Prérequis | Coût | Sans Internet | Effort (h-s) | Risque principal |
|---|---|---|---|---|---|
| **1. Relais SMTP local** (sur site ou au ministère) | Un serveur de messagerie joignable depuis le serveur E-Dossier, et une adresse sur chaque compte. Côté code : un transport SMTP à côté de Resend, derrière le service e-mail. | Aucune licence si le ministère a déjà un serveur de messagerie ; sinon un petit serveur à héberger (`À vérifier`). | **Oui**, si les boîtes des agents sont sur ce serveur interne. **Non**, si elles sont chez Gmail ou Yahoo : le relais garde le message en file, mais le code expire au bout de 5 min (`Déduit`). | ≈ 2,5 h-s : transport SMTP et tests (≈ 1,5), section d'installation et contrôle de l'adresse des comptes (≈ 1). | Boîtes personnelles hors du réseau : le canal tombe avec Internet. Sécurité égale à celle de la boîte (OWASP, cité dans DEC-2026-004). |
| **2. Passerelle SMS d'un opérateur local** | Contrat, nom d'expéditeur (enregistrement préalable chez MTN), numéro vérifié sur chaque compte. Soit API HTTP de l'opérateur, soit modem GSM sur le serveur (Gammu). | Orange, API SMS Cameroun : de 22 FCFA par SMS (1 000 SMS = 22 000 FCFA) à 17 FCFA (10 000 = 170 000 FCFA). 200 agents × 22 jours × 1 connexion ≈ 4 400 SMS par mois, soit ≈ 75 000 à 97 000 FCFA par mois. Modem : matériel plus forfait SIM (`À vérifier`). | **API : non**, elle passe par Internet. **Modem GSM : oui**, il n'a besoin que du réseau mobile (`Déduit` de l'architecture de Gammu). | API ≈ 3,5 h-s (adaptateur, format +237, vérification du numéro). Modem ≈ 5 h-s, plus le matériel et le passage USB dans Docker, sous Linux seulement. | Coût récurrent. Orange marque son API SMS Cameroun « deprecated ». Le NIST classe le SMS comme authentificateur « restreint » (échange de SIM, portabilité). Les numéros sont confiés à un tiers (loi 2024/017). |
| **3. Application TOTP pour tous** | Un smartphone par agent et une heure juste sur le serveur. Enrôlement de chacun, réinitialisation en personne (DEC-2026-004). Le code est écrit dans #193, encore en brouillon et absent de main au 24/11. | 0 FCFA de service : applications gratuites. Le coût est le smartphone, que GSMA désigne comme le premier frein en Afrique subsaharienne. | **Oui, totalement** : le code est calculé sur le téléphone (RFC 6238), sans réseau. | ≈ 1,5 h-s : étendre la règle « TOTP obligatoire » de #193 à tous les rôles, et l'écran d'enrôlement. Plus le temps d'enrôler chaque agent, et la charge de réinitialisation pour l'administrateur. | Contraire à la contrainte du PO (DEC-2026-004). Agents sans smartphone bloqués. Téléphones perdus : réinitialisations en personne. |

## 3. Recommandation

**Retenir le relais SMTP local (option 1) pour les comptes ordinaires, avec le TOTP obligatoire pour les administrateurs et proposé aux autres une fois #193 fusionnée. Écarter le SMS en V1.1.**

1. **#154 doit recevoir un transport SMTP** à côté de Resend, choisi par configuration (≈ 2,5 h-s). Sans lui, le canal `email` dépend d'Internet, alors que l'installation tient hors ligne (`installation.md` § 9).
2. **Le TOTP sert de voie de secours hors ligne, une fois #193 fusionnée**, sans être imposé :
   - #193 rend le TOTP obligatoire pour les administrateurs. Elle est encore en brouillon au 24/11 : **d'ici sa fusion, aucun compte n'a de voie de connexion hors ligne** ;
   - après la fusion, pendant une coupure, tout agent qui l'a enrôlé de lui-même se connecte encore ;
   - cela respecte DEC-2026-004 « Secours du TOTP obligatoire pour les comptes à privilèges », sans rien ajouter à #193.
3. **Le SMS est écarté** :
   - il coûte chaque mois (≈ 75 000 à 97 000 FCFA pour 200 agents) ;
   - l'API dépend d'Internet, sauf avec un modem, qui ajoute du matériel et de l'exploitation ;
   - le NIST le classe « restreint » ;
   - l'API d'Orange est marquée « deprecated ».
   À rouvrir en V1.2 seulement si la question ci-dessous montre que les agents n'ont pas de boîte interne. Dans ce cas, seule la variante modem GSM a un intérêt hors ligne.

**Question au PO avant le 30/11, qui décide de tout le reste** : les agents ont-ils une adresse sur un serveur de messagerie du ministère, joignable sans Internet ?

- **Si oui** : option 1, telle quelle.
- **Si non** : option 1 quand même, car le code arrive dès qu'Internet revient. Il faut alors **dire au PO** que, pendant une coupure, seuls les comptes TOTP se connectent, et seulement après la fusion de #193.

**Pourquoi ce choix tient** : la coupure n'est pas une hypothèse d'école. En 2017, Internet a été suspendu 93 à 94 jours dans les régions du Nord-Ouest et du Sud-Ouest (Access Now, Africanews). Un canal qui dépend d'Internet aurait bloqué toute connexion pendant ces trois mois.

## 4. Sources

| Source | Date | Ce qu'on en retient |
|---|---|---|
| NIST SP 800-63B-4, [pages.nist.gov/800-63-4/sp800-63b.html](https://pages.nist.gov/800-63-4/sp800-63b.html) | page datée du 26/08/2025, consultée le 17/11/2026 | § 3.1.3.3 : l'usage du réseau téléphonique (SMS, voix) est « restricted », avec prise en compte de l'échange de SIM et de la portabilité. § 3.1.4 : le TOTP a une durée de vie fixée selon la dérive d'horloge, et « OTP authentication is not phishing-resistant ». |
| Orange Developer, API SMS Cameroun, tarifs : [developer.orange.com/apis/sms-cm/pricing](https://developer.orange.com/apis/sms-cm/pricing) | consultée le 17/11/2026 | Forfaits de 100 SMS (2 200 FCFA) à 10 000 SMS (170 000 FCFA), payés avec une SIM Orange. Mention « API deprecated ». Plafond d'achat de 100 000 FCFA par jour et par SIM. |
| sent.dm, « Cameroon SMS pricing » : [sent.dm/fr/resources/sms-pricing/cameroon-sms-pricing](https://sent.dm/fr/resources/sms-pricing/cameroon-sms-pricing) | consultée le 17/11/2026 | MTN exige l'enregistrement préalable du nom d'expéditeur. Source tierce, à confirmer auprès de l'opérateur. |
| Gammu SMSD, page de manuel : [mankier.com/1/gammu-smsd](https://www.mankier.com/1/gammu-smsd) | consultée le 17/11/2026 | Le démon envoie par un modem GSM branché en local et met les messages en file. Aucune dépendance à Internet n'est décrite. |
| IETF RFC 6238, TOTP : [rfc-editor.org/rfc/rfc6238](https://www.rfc-editor.org/rfc/rfc6238) | mai 2011 | Le code est calculé à partir d'un secret partagé et de l'heure, sans échange réseau. |
| GSMA, Mobile Economy Sub-Saharan Africa : [gsma.com/mobileeconomy/sub-saharan-africa](https://www.gsma.com/mobileeconomy/sub-saharan-africa/) | rapport 2025, consulté le 17/11/2026 | Le prix du smartphone est le premier frein à l'Internet mobile. Aucun chiffre propre au Cameroun n'a été trouvé (`À vérifier`). |
| Access Now, « Victory in Cameroon: after 94 days, the internet is back on » : [accessnow.org/victory-cameroon-94-days-internet-back](https://www.accessnow.org/victory-cameroon-94-days-internet-back/) ; Africanews, 20/04/2017 | avril 2017 | Coupure de 93 à 94 jours (janvier à avril 2017) dans deux régions, puis nouvelles restrictions en septembre 2017. |
| Loi n° 2024/017 du 23/12/2024 sur les données personnelles, entrée en vigueur selon [droitmediasfinance.com](https://droitmediasfinance.com/index.php/actualites/droit-tech-fintech/1297-cameroun-la-loi-sur-la-protection-des-donnees-a-caractere-personnel-entre-en-vigueur-ce-23-juin-2026) | article consulté le 17/11/2026 | En vigueur le 23/06/2026, avec un moratoire de 18 mois. Elle crée l'APDP. Confier les numéros à un opérateur est un traitement à déclarer (`À vérifier` sur le texte officiel). |
| Dépôt : PR #154 et #193 (corps et fichiers), DEC-2026-004, `auth_service.py`, `models/user.py` | 17/11/2026 | Faits du § 1. |

## 5. Limites de cette veille

- Aucun devis MTN ni Orange entreprise. Le tarif cité est le tarif public d'Orange Developer.
- Le volume de 200 agents est une hypothèse de calcul. Le coût se recalcule au prorata : ≈ 22 FCFA par connexion.
- Les efforts sont estimés sans lecture complète du diff de #154 (851 lignes ajoutées) ni de #193 (3 477 lignes ajoutées).
