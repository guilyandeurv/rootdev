---
sidebar: auto
date: 2026-12-15
---

# <RdIcon name="file-signature" /> Le contrat cloud
<ais />

## <RdIcon name="search-check" /> Six méthodes pour évaluer un fournisseur

| **Méthode** | **Principe** |
| --- | --- |
| **1. Le programme STAR de la CSA** | Consulter le registre STAR : auto-évaluation (niveau 1), certification ou attestation par un tiers (niveau 2) |
| **2. L'évaluation des risques** | Identifier les menaces sur la confidentialité, l'intégrité et la disponibilité des données, avec un cadre comme le **NIST Risk Management Framework** ou l'ISO 27005 |
| **3. Les certifications** | Vérifier les certifications (ISO 27001, SOC 2, SecNumCloud, FedRAMP…) **et leur périmètre**, lire les rapports d'audit |
| **4. Les clauses contractuelles** | S'assurer que le contrat précise les responsabilités de sécurité, la notification des incidents et la conformité |
| **5. La gouvernance et la transparence** | Exiger des rapports réguliers sur la sécurité et la gestion des incidents |
| **6. L'audit** | Auditer le fournisseur, régulièrement ou ponctuellement, selon les droits prévus au contrat |

Voir aussi [La gestion des risques dans le cloud](./risques) et [Les référentiels de sécurité](./referentiels).

## <RdIcon name="scroll-text" /> Les clauses de sécurité du contrat

### 🫴 Avant de signer

Avant de choisir un fournisseur, il faut **identifier ses besoins**, comprendre les **attentes des parties prenantes** et vérifier que l'offre correspond aux **objectifs** de l'organisation.

Sept questions à poser au fournisseur :

1. **Où** les données sont-elles stockées, et **combien de temps** ?
2. **À qui appartiennent** les données ?
3. **Comment** les services et les données sont-ils gérés ?
4. Quelles **fonctions de sécurité** sont proposées ?
5. À quelle **fréquence** les données sont-elles **sauvegardées** ?
6. Quels **SLA** sont proposés ?
7. Quelles **certifications** le fournisseur détient-il ?

### 📋 Le plan d'assurance sécurité (PAS)

Le **PAS** est un document **contractuel** dans lequel le prestataire décrit ses **engagements de sécurité** envers son client. Il répond point par point aux exigences de sécurité du client, ce qui permet de **comparer les offres**. Une fois **annexé au contrat**, il prend le pas sur les clauses génériques du prestataire. Certains éditeurs publient le leur.

Un PAS couvre notamment :

- l'**organisation** de la sécurité et le **personnel** affecté à la prestation (qualifications, formation et sensibilisation à la sécurité, règles pour les intervenants extérieurs) ;
- la **protection antivirale**, les **mises à jour** et les **correctifs** de sécurité ;
- la **sauvegarde**, la **restauration** et la **continuité d'activité** ;
- la **confidentialité** et l'**intégrité** des flux ;
- l'**imputabilité** et la **traçabilité** des actions ;
- le **marquage** des supports et des équipements sensibles ;
- la continuité des services essentiels : **énergie**, **climatisation**, **télécommunications** ;
- la protection contre l'**incendie** et les **dégâts des eaux** ;
- la **surveillance** et le **contrôle d'accès** aux locaux, en particulier aux salles d'hébergement ;
- l'encadrement des interventions des sociétés de **maintenance** et de **support**.

### ✒️ Les clauses indispensables

| **Clause** | **Contenu** |
| --- | --- |
| **Transfert du système** | Le prestataire garantit l'intégrité et la confidentialité des données pendant la migration, les sauvegardes et la reprise après incident |
| **Responsabilité** | Limites de responsabilité de chacun, risques couverts par l'**assurance responsabilité civile**, relations avec les **sous-traitants** |
| **Obligation de conseil** | Le prestataire informe le client des risques, des incidents et des actions correctives |
| **Comité de suivi** | Instance qui pilote la sécurité : conformité, droits d'accès, incidents, améliorations, audits |
| **Confidentialité** | Étendue, personnes concernées, durée de l'obligation |
| **Localisation des données** | Lieux d'hébergement autorisés, conformes aux exigences légales et de sécurité |
| **Gestion des évolutions** | Les évolutions du service respectent les exigences de sécurité et de réversibilité |
| **Réversibilité** | Conditions de récupération des données et de migration vers un autre fournisseur |
| **Résiliation** | En cas de manquement grave à la sécurité, mise en demeure de corriger dans un délai fixé, puis résiliation possible, avec pénalités |

### 🔁 Zoom sur la réversibilité

La **réversibilité** permet de **quitter un fournisseur** sans perdre ses données ni son activité. La clause doit préciser quatre éléments :

- un **format de données** exploitable, ouvert de préférence ;
- des **délais** définis ;
- une **documentation** complète ;
- la **sécurité** des données pendant le transfert.

> 💡 Depuis le **12 septembre 2025**, le **Data Act** européen impose aux fournisseurs cloud de faciliter le changement de prestataire : droit de partir avec un préavis limité, assistance à la migration, et suppression progressive des **frais de sortie**, qui doivent disparaître totalement en **janvier 2027**.

## <RdIcon name="scan-search" /> La clause d'audit

### 🕵️ En théorie

Le client doit pouvoir **vérifier régulièrement** que le prestataire respecte ses engagements de sécurité. Les audits, menés par le client ou par un tiers, suivent des modalités fixées au contrat : visites sur site, entretiens, revue documentaire.

- une visite est **annoncée à l'avance** (par exemple **15 jours**), pour que le prestataire prépare la documentation et mobilise les bonnes personnes ;
- des **cas d'urgence** sont prévus, notamment après un incident de sécurité ;
- un **test d'intrusion** exige une **charte tripartite** (client, prestataire, auditeur) ;
- le client peut faire appel à des **experts externes**.

### ⚡ En pratique

Les fournisseurs de **cloud public** proposent des **contrats standard**, non négociables, qui excluent le plus souvent les audits par le client : ils invoquent la confidentialité et la sécurité de leurs infrastructures mutualisées. Ils fournissent à la place leurs **rapports d'audit** (SOC 2, certificats ISO…), comme sur AWS Artifact.

Quelques stratégies pour négocier malgré tout :

1. **Choisir des offres personnalisables** : services **dédiés** ou cloud privé, plus souples ;
2. **Proposer un compromis** : des audits **ciblés** ou **moins fréquents** ;
3. **Recourir à des auditeurs tiers** indépendants, plus faciles à accepter pour le fournisseur ;
4. **Analyser les SLA** existants, et négocier des clauses complémentaires ;
5. **S'appuyer sur les équipes juridiques** et conformité.

## <RdIcon name="gauge" /> Les accords de niveau de service (SLA)

Le **SLA** *(Service Level Agreement)* formalise les **engagements de niveau de service** du prestataire :

- la **disponibilité** du service (par exemple 99,9 %) ;
- la **durée maximale d'indisponibilité** ;
- les **temps de réponse** et de **traitement** ;
- la **GTI** *(Garantie de Temps d'Intervention)* et la **GTR** *(Garantie de Temps de Rétablissement)* ;
- la **fiabilité** : **MTBF** *(Mean Time Between Failures, temps moyen entre deux pannes)* et taux de panne.

Ces engagements se définissent souvent pendant une **phase probatoire**, puis s'ajustent selon l'évolution du projet. Les niveaux et les pénalités se négocient au cas par cas.

| **Disponibilité** | **Indisponibilité maximale par an** | **Par mois** |
| --- | --- | --- |
| 99 % | 3 j 15 h | 7 h 18 min |
| 99,9 % | 8 h 46 min | 43 min |
| 99,95 % | 4 h 23 min | 22 min |
| 99,99 % | 53 min | 4 min 23 s |

### 🆚 Pénalités ou indemnités ?

| | **Pénalités** | **Indemnités** |
| --- | --- | --- |
| **Nature** | Sanction financière **prévue à l'avance** dans le SLA | Compensation d'un **préjudice** réellement subi |
| **Déclenchement** | **Automatique** dès qu'un engagement n'est pas tenu | Sur **demande**, en prouvant le dommage |
| **Exemple** | 200 € par dixième de point de disponibilité manqué ; avoir sur la facture | Remboursement des pertes de chiffre d'affaires causées par une panne |
| **But** | Inciter le prestataire à tenir ses engagements | Replacer la victime dans sa situation financière d'origine |

> ⚠️ **Attention :** chez les grands fournisseurs publics, la compensation se limite le plus souvent à des **avoirs** sur les factures suivantes, plafonnés à une fraction du montant mensuel. Ils ne couvrent jamais les pertes d'activité du client.

## <RdIcon name="scale" /> Le RGPD et le cloud

### 🇪🇺 Le RGPD

Le **RGPD** *(Règlement général sur la protection des données, règlement (UE) 2016/679)* encadre le traitement des données personnelles dans l'Union européenne. Il compte **99 articles** en **11 chapitres**, précédés de **173 considérants**, et s'applique depuis le **25 mai 2018**. Il renforce les droits des personnes et harmonise les règles dans toute l'UE. Texte intégral sur [EUR-Lex](https://eur-lex.europa.eu/legal-content/FR/TXT/?uri=CELEX:32016R0679).

### 🏢 Responsable de traitement et sous-traitant

| | **Le client** | **Le fournisseur cloud** |
| --- | --- | --- |
| **Rôle RGPD** | **Responsable de traitement** | **Sous-traitant** |
| **Il décide…** | des finalités et des moyens du traitement | de rien : il agit **sur instruction** du client |
| **Obligations** | Conformité de la collecte à la suppression, respect des droits des personnes, choix d'un sous-traitant offrant des garanties suffisantes | Sécurité des données, confidentialité, aide au client, notification des violations, encadrement de ses propres sous-traitants |

Les rôles et obligations de chacun doivent être fixés dans un **contrat** conforme à l'**article 28** du RGPD, et le client doit en **superviser** l'application.

### 🌍 Les transferts hors de l'Union européenne

La **localisation des données** est décisive. Un transfert de données personnelles hors de l'UE (ou de l'Espace économique européen) n'est permis que dans deux cas :

1. le pays destinataire bénéficie d'une **décision d'adéquation** de la Commission européenne ;
2. le transfert est encadré par des **garanties appropriées**.

Une décision d'adéquation repose sur l'**état de droit**, l'**accès à la justice**, le **respect des droits humains** et des **lois** de sécurité nationale **proportionnées**. La [carte de la CNIL](https://www.cnil.fr/fr/la-protection-des-donnees-dans-le-monde) montre le niveau de protection pays par pays.

Sans décision d'adéquation, les **garanties appropriées** possibles sont :

| **Garantie** | **Principe** |
| --- | --- |
| **Instrument juridiquement contraignant** | Accord entre autorités publiques |
| **BCR** *(Binding Corporate Rules)* | Règles internes contraignantes d'un groupe multinational, approuvées par une autorité de protection |
| **CCT** *(Clauses contractuelles types)* | Clauses adoptées par la Commission européenne, à intégrer au contrat |
| **Code de conduite** | Règles volontaires approuvées par une autorité de contrôle |
| **Certification** | Validation par un organisme tiers |

> 💡 Les **États-Unis** ont fait l'objet de deux décisions d'adéquation **annulées** par la Cour de justice de l'UE : le **Safe Harbor** (arrêt Schrems I, 2015) et le **Privacy Shield** (arrêt Schrems II, 2020). Depuis **juillet 2023**, le **Data Privacy Framework** permet de nouveau les transferts vers les entreprises américaines **qui y adhèrent**. Il a été confirmé par le Tribunal de l'UE en 2025, mais reste contesté.

## <RdIcon name="flag" /> Les lois américaines et le cloud européen

Plusieurs lois américaines permettent aux autorités des États-Unis d'**accéder à des données** détenues par des entreprises américaines, y compris des données européennes.

| **Loi** | **Année** | **Principe** |
| --- | --- | --- |
| **FISA** *(Foreign Intelligence Surveillance Act)* | 1978 | Collecte de renseignements sur des personnes **non américaines**, pour la sécurité nationale. Sa **section 702** (ajoutée en 2008) vise les fournisseurs de services électroniques, dont les clouds. Procédure peu transparente |
| **Freedom Act** | 2015 | **Encadre** la surveillance de masse héritée du **Patriot Act** (2001), notamment la collecte des métadonnées téléphoniques par la NSA |
| **Cloud Act** *(Clarifying Lawful Overseas Use of Data Act)* | 2018 | Oblige les entreprises américaines à fournir aux autorités les données **sous leur contrôle**, **quel que soit le lieu** où elles sont stockées |

Le **Cloud Act** couvre tout type de données : personnelles, **métadonnées** et contenus, données **métier**, **industrielles**… Il soulève de fortes questions de **souveraineté** et de compatibilité avec le RGPD.

![Le Cloud Act](../img/cloud-act.png)

### 🎯 Qui est concerné par le Cloud Act ?

| ✅ **Concerné** | ❌ **Non concerné** |
| --- | --- |
| Un fournisseur dont le **siège est aux États-Unis** | Un fournisseur **non américain**, sans aucun lien avec les États-Unis |
| La **filiale américaine** d'un fournisseur non américain | La **filiale non américaine** d'un fournisseur non américain |
| La **filiale non américaine** d'un fournisseur américain (par exemple, une filiale européenne) | |

> ⚠️ **Attention :** héberger ses données **en Europe** chez un fournisseur **américain**, ou chez sa filiale européenne, **ne protège pas** du Cloud Act. Seuls un fournisseur **sans lien** avec les États-Unis (ce qu'exige **SecNumCloud 3.2**) ou un **chiffrement** dont le client garde seul les clés écartent ce risque.

### 🛡️ L'impact pour l'Europe

Les entreprises européennes doivent **évaluer le risque** d'héberger leurs données chez un fournisseur américain, selon leur sensibilité, et garantir leur conformité au RGPD dans ce contexte. La matrice de risque aide à prioriser :

![Matrice des risques, pour positionner le risque d'accès par une autorité étrangère selon sa gravité et sa vraisemblance](../img/matrice-risque.svg)

## <RdIcon name="clipboard-check" /> À retenir

- On évalue un fournisseur par **STAR**, l'**analyse de risques**, les **certifications**, le **contrat**, la **transparence** et l'**audit**.
- Le **PAS** formalise les engagements de sécurité du prestataire ; annexé au contrat, il prime sur les clauses génériques.
- Clauses clés : **responsabilité**, **confidentialité**, **localisation**, **réversibilité**, **résiliation**, **audit**.
- Le **SLA** fixe disponibilité, GTI, GTR et pénalités ; une **pénalité** est automatique, une **indemnité** répare un préjudice prouvé.
- Au sens du RGPD, le client est **responsable de traitement**, le fournisseur **sous-traitant**.
- Un transfert hors UE exige une **décision d'adéquation** ou des **garanties appropriées** (CCT, BCR…).
- Le **Cloud Act** s'applique à toute entreprise **américaine** et à ses **filiales**, où que soient les données.
