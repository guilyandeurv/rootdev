---
sidebar: auto
date: 2026-12-15
---

# <RdIcon name="library" /> Les référentiels de sécurité du cloud
<ais />

## <RdIcon name="landmark" /> L'ENISA et les risques du cloud

### 🇪🇺 L'ENISA

L'**ENISA** *(European Union Agency for Cybersecurity)* est l'**agence de l'Union européenne pour la cybersécurité**. Créée en **2004** et installée à **Athènes**, elle diffuse les bonnes pratiques, renforce la résilience des infrastructures critiques et prépare les **schémas européens de certification** (EUCC, EUCS). Elle travaille avec les institutions européennes, les États membres et le secteur privé.

### 🎬 Le Cloud Computing Risk Assessment

En **2009**, l'ENISA publie le [**Cloud Computing Risk Assessment**](https://www.enisa.europa.eu/publications/cloud-computing-risk-assessment), un document de référence sur les risques du cloud et la manière de les gérer. Il présente :

- les **avantages** du cloud en matière de sécurité ;
- une méthode d'**analyse de risques** ;
- **35 risques**, répartis en **quatre catégories** : politiques et organisationnels, techniques, juridiques, et non spécifiques au cloud ;
- les **vulnérabilités**, propres ou non au cloud ;
- les **actifs** concernés.

Parmi les principaux risques identifiés :

| **Catégorie** | **Exemples de risques** |
| --- | --- |
| **Gouvernance et organisation** | Perte de contrôle sur les données ; **dépendance** au fournisseur *(vendor lock-in)* ; difficulté à évaluer son niveau de sécurité ; manque de visibilité sur ses pratiques |
| **Technique** | **Fuites de données** (failles, erreurs de configuration) ; **indisponibilité** du service ; défaillance de l'**isolation** entre clients ; mauvaise gestion des **identités et accès** ; sauvegardes insuffisantes |
| **Juridique** | **Non-conformité** réglementaire ; contrats imprécis menant à des **litiges** ; exposition des données à des tiers ou à des autorités |
| **Non spécifique au cloud** | **Menaces internes** et erreurs humaines ; impact **financier** des incidents |

## <RdIcon name="shield" /> La Cloud Security Alliance (CSA)

La **Cloud Security Alliance** (CSA), fondée en **2009**, est une organisation mondiale **à but non lucratif** consacrée aux bonnes pratiques de sécurité du cloud. Elle rassemble des milliers de membres (professionnels, fournisseurs, chercheurs) dans des groupes de travail.

Ses missions : **former**, élaborer des **standards**, mener des **recherches** et **promouvoir** des politiques favorables à la sécurité du cloud. Ses productions les plus connues sont le **Security Guidance**, la **Cloud Controls Matrix** et le programme **STAR**.

### 📘 Le Security Guidance

Le **Security Guidance** est le guide de bonnes pratiques de la CSA. Sa **version 5** (2024) met l'accent sur le **Zero Trust**, l'**IA générative**, les chaînes **CI/CD** et la **résilience**. Il couvre **12 domaines** :

| **N°** | **Domaine** |
| --- | --- |
| 1 | Concepts et architecture du cloud |
| 2 | Gouvernance du cloud |
| 3 | Risque, audit et conformité |
| 4 | Gestion de l'organisation |
| 5 | Gestion des identités et des accès |
| 6 | Supervision de la sécurité |
| 7 | Infrastructure et réseau |
| 8 | Sécurité des charges de travail |
| 9 | Sécurité des données |
| 10 | Sécurité des applications |
| 11 | Réponse aux incidents et résilience |
| 12 | Technologies et stratégies associées |

### 😈 Les principales menaces selon la CSA

La CSA publie régulièrement son rapport **Top Threats to Cloud Computing**. L'édition 2022, surnommée **« Pandemic Eleven »**, repose sur une enquête auprès de **700 experts**.

![Couverture du rapport Top Threats to Cloud Computing – Pandemic Eleven de la CSA](../img/csa-top-threats.png)

| **Rang** | **Menace** | **En bref** |
| --- | --- | --- |
| 1 | **Gestion insuffisante des identités et des accès** | Les systèmes IAM demandent une maintenance et une surveillance rigoureuses |
| 2 | **Interfaces et API non sécurisées** | Mauvaises configurations, pratiques de codage fragiles |
| 3 | **Mauvaise configuration** et contrôle des changements insuffisant | Ressources exposées par erreur |
| 4 | **Absence de stratégie de sécurité cloud** | Déploiements incohérents |
| 5 | **Développement logiciel non sécurisé** | Applications cloud de plus en plus complexes |
| 6 | **Ressources tierces non sécurisées** | Failles dans la chaîne d'approvisionnement |
| 7 | **Vulnérabilités système** | Failles dans les composants et services |
| 8 | **Divulgation accidentelle de données** | Manque de gouvernance et de contrôles |
| 9 | **Mauvaise configuration des charges serverless et conteneurs** | Nouvelles architectures, nouveaux risques |
| 10 | **Crime organisé et APT** | Attaquants avancés et persistants |
| 11 | **Exfiltration de données** depuis le stockage cloud | Vol d'informations sensibles |

Le [rapport complet](https://cloudsecurityalliance.org/artifacts/top-threats-to-cloud-computing-pandemic-eleven) détaille chaque menace. Dans l'édition **2024**, la **mauvaise configuration** passe en tête, devant l'IAM et les API : les mêmes menaces dominent, dans un ordre différent.

> ✅ **À retenir :** les trois premières menaces relèvent de la **responsabilité du client** : identités, API, configuration. Les failles du fournisseur sont bien plus rares que les erreurs de ses clients.

### 🛠️ La CCM et le questionnaire CAIQ

La **Cloud Controls Matrix** (CCM) est le catalogue de **mesures de sécurité** de la CSA, propre au cloud. Sa version 4 compte **197 mesures**, réparties en **17 domaines**. Elle est alignée sur les grands référentiels (ISO 27001/27002, PCI DSS, NIST, COBIT…).

Elle se présente sous la forme d'un **tableur**, où chaque mesure est classée selon :

- la **couche d'architecture** concernée : physique, réseau, calcul, stockage, application, données ;
- le **modèle de service** : IaaS, PaaS, SaaS ;
- la **responsabilité** : fournisseur, client, ou partagée.

Le **CAIQ** *(Consensus Assessments Initiative Questionnaire)* est le questionnaire associé : **261 questions** fermées (oui / non), alignées sur la CCM, que les clients et les auditeurs posent aux fournisseurs pour évaluer leurs mesures de sécurité. Il est compatible avec ISO 27001:2022, NIST 800-53, PCI DSS, FedRAMP, COBIT…

Les deux outils sont téléchargeables gratuitement sur [le site de la CSA](https://cloudsecurityalliance.org/research/cloud-controls-matrix).

### 🌟 Le programme STAR

Le **STAR** *(Security, Trust, Assurance and Risk)* est le programme d'assurance de la CSA. Il repose sur l'**Open Certification Framework** et propose deux niveaux :

| | **Niveau 1 : auto-évaluation** | **Niveau 2 : audit par un tiers** |
| --- | --- | --- |
| **Principe** | Le fournisseur remplit le **CAIQ** (et une auto-évaluation RGPD) | Un auditeur indépendant évalue le fournisseur, en s'appuyant sur une certification existante |
| **Formes** | Auto-évaluation publiée | **STAR Certification** (sur la base d'ISO 27001), **STAR Attestation** (sur la base de SOC 2) |
| **Pour qui ?** | Environnements à **faible risque**, démarche économique de transparence | Environnements à **risque moyen ou élevé** |
| **Coût** | Gratuit | Payant (réductions pour les membres) |

Les résultats sont publiés dans le [**registre STAR**](https://cloudsecurityalliance.org/star/registry/), un annuaire public des évaluations des fournisseurs.

Les **CSA Trusted Cloud Providers** sont des membres de la CSA qui remplissent des critères supplémentaires : être inscrit au registre STAR, compter au moins un employé certifié **CCSK**, et contribuer chaque année aux travaux de la CSA.

## <RdIcon name="graduation-cap" /> Les certifications professionnelles : CCSK et CCSP

Le **CCSK** *(Certificate of Cloud Security Knowledge)* est la certification de la **CSA**. Elle repose sur le **Security Guidance**, la **CCM** et le rapport de l'**ENISA**. Le **CCSK Plus** ajoute des exercices pratiques sur des environnements cloud. Plus d'informations sur [le site de la CSA](https://cloudsecurityalliance.org/education/ccsk).

Le **CCSP** *(Certified Cloud Security Professional)*, créé par l'**(ISC)²** avec la CSA, est plus exigeant. Il couvre **six domaines** : architecture cloud, sécurité des données, sécurité des plateformes et de l'infrastructure, sécurité des applications, exploitation de la sécurité, et juridique, risques et conformité. Voir [le programme officiel](https://www.isc2.org/certifications/ccsp).

| | **CCSK** | **CCSP** |
| --- | --- | --- |
| **Organisme** | CSA | (ISC)² |
| **Contenu** | 100 % cloud | Environ 20 % cybersécurité générale, 80 % cloud |
| **Examen** | En ligne, à livre ouvert | En centre agréé Pearson VUE |
| **Questions** | 60 | 125 |
| **Durée** | 1 h 30 | 3 h |
| **Score requis** | 80 % | 70 % |
| **Prix** | Environ 400 € (deux tentatives) | Environ 550 € |
| **Validité** | Illimitée | 3 ans, avec des crédits de formation continue (CPE) |
| **Cotisation annuelle** | Aucune | Environ 125 $ |
| **Prérequis** | Aucun | 5 ans d'expérience (ou être titulaire du CISSP) |

*Chiffres indicatifs : vérifiez-les sur les sites officiels avant de vous inscrire.*

Une certification générale comme le CCSK ou le CCSP gagne à être complétée par une certification **propre à un fournisseur** :

![Les certifications de sécurité du cloud : généraliste (CISSP), indépendantes des fournisseurs (CCSK, CCSP) et spécifiques à un fournisseur (AWS, Azure, Google Cloud)](../img/certifications-securite-cloud.svg)

## <RdIcon name="flag" /> Le référentiel SecNumCloud de l'ANSSI

### 🥖 Présentation

**SecNumCloud** est le référentiel de **qualification** des services cloud de l'**ANSSI**. Il fixe des exigences pour le **prestataire**, pour son **personnel** et pour la **prestation** elle-même. Il s'applique aux offres **SaaS, PaaS, CaaS et IaaS**, et constitue le socle du **cloud de confiance** voulu par l'État.

La qualification atteste la **compétence** du prestataire, la **qualité** de son service et la **confiance** qu'on peut lui accorder : robustesse face aux cyberattaques, rigueur des processus. Le référentiel est téléchargeable sur [cyber.gouv.fr](https://cyber.gouv.fr/secnumcloud-pour-les-fournisseurs-de-services-cloud).

Il protège aussi contre le **droit extra-européen**, par trois types de mesures :

- **techniques** : l'étanchéité des systèmes d'information ;
- **opérationnelles** : le contrôle exclusif du service par le prestataire ;
- **juridiques** : l'application exclusive du droit européen.

### 📖 Les versions

![Historique des versions du référentiel SecNumCloud, de la 1.3 à la 3.2](../img/secnumcloud-versions.png)

| **Version** | **Date** | **Évolution** |
| --- | --- | --- |
| 1.3 | Juillet 2014 | Deux niveaux : élémentaire et standard |
| 2.0 | Mars 2015 | Version expérimentale, non publiée |
| 3.0 | Décembre 2016 | Niveaux « essentiel » et « avancé » séparés |
| 3.1 | Juin 2018 | Prise en compte du RGPD, suppression du niveau avancé |
| **3.2** | **Mars 2022** | **Protection contre le droit extra-européen** (Cloud Act, FISA) |

### 🎚️ Les domaines du référentiel

La version 3.1 comprend **233 exigences**, réparties en **15 domaines** :

| **Domaine** | **Exigences** | **Domaine** | **Exigences** |
| --- | --- | --- | --- |
| Politiques de sécurité et gestion du risque | 13 | Communications | 8 |
| Organisation de la sécurité | 10 | Développement et maintenance | 12 |
| Ressources humaines | 10 | Relations avec les tiers | 9 |
| Gestion des actifs | 8 | Gestion des incidents | 13 |
| Contrôle d'accès et identités | 32 | Continuité d'activité | 5 |
| Cryptologie | 14 | Conformité | 9 |
| Sécurité physique | 33 | Exigences supplémentaires | 25 |
| Exploitation | 32 | | |

Le référentiel contient aussi **7 recommandations** à destination des **commanditaires**, en annexe.

### 🆙 L'apport de la version 3.2

La version 3.2 ajoute des règles sur la **gouvernance** du prestataire. Des entités **non européennes** ne peuvent pas :

- détenir plus de **24 %** du capital ou des droits de vote **individuellement**, ni plus de **39 % collectivement** ;
- disposer d'un **droit de veto** ;
- nommer la **majorité des dirigeants**.

Conséquence : **AWS, Microsoft ou Google ne peuvent pas obtenir la qualification SecNumCloud en leur nom propre**, même en respectant toutes les autres exigences. C'est pourquoi leurs technologies sont proposées en France par des coentreprises à capitaux européens, comme **Bleu** ou **S3NS** (voir [l'introduction](./intro)).

### 🎓 Les prestataires qualifiés

La liste des offres qualifiées est publiée sur le [catalogue de l'ANSSI](https://cyber.gouv.fr/produits-services-qualifies). On y trouve notamment des offres d'OVHcloud, d'Outscale (Dassault Systèmes), de Cloud Temple ou d'Oodrive.

> ⚠️ **Attention :** la qualification ne vaut que pour le **périmètre** précisé, c'est-à-dire une offre donnée, pas l'ensemble du catalogue du prestataire.

### 💶 Une aide pour les petits fournisseurs

Pour aider les petits fournisseurs cloud à se qualifier, l'État a mis en place une **aide financière**, versée **par module**. L'accompagnement est assuré par des prestataires qualifiés par l'ANSSI (**PASSI** pour l'audit, **PACS** pour le conseil), qui valide chaque module avant le suivant :

| **Module** | **Plafond de l'aide** |
| --- | --- |
| M1 – Audit initial | 40 000 € |
| M2 – Transformation | 60 000 € |
| M3 – Conformité | 40 000 € |
| M4 – Qualification | 40 000 € |
| **Total** | **180 000 €** |

L'aide couvre jusqu'à **100 % des coûts de conseil**. L'entreprise finance elle-même ses coûts internes et l'audit de qualification. Vérifiez sur le site de l'ANSSI que le dispositif est toujours ouvert.

## <RdIcon name="clipboard-check" /> À retenir

- L'**ENISA** a publié dès 2009 une analyse de **35 risques** du cloud, en quatre catégories.
- La **CSA** produit le **Security Guidance** (v5, 12 domaines), la **CCM** (197 mesures, 17 domaines), le questionnaire **CAIQ** et le registre **STAR**.
- Les principales menaces cloud viennent des **identités**, des **API** et des **mauvaises configurations**.
- **CCSK** (CSA) et **CCSP** ((ISC)²) sont les certifications de référence en sécurité cloud, à compléter par une certification de fournisseur.
- **SecNumCloud 3.2** (ANSSI) impose une **immunité au droit extra-européen**, ce qui exclut les fournisseurs américains en direct.
