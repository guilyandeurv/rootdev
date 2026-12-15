---
sidebar: auto
date: 2026-12-15
---

# <RdIcon name="shield-check" /> Les solutions de sécurité du cloud
<ais />

## <RdIcon name="eye-off" /> Le risque du shadow IT

Le **shadow IT** désigne les outils et services informatiques utilisés **sans l'accord de la DSI**. Le cloud l'a rendu très facile : une carte bancaire suffit pour souscrire un service SaaS.

On en distingue trois formes :

1. **Les développements hors DSI** : outils créés par les équipes métier (ou par des stagiaires), macros Excel ou Word, bases Access, applications **low code / no code** ;
2. **Les logiciels du marché** : abonnements à des services **SaaS** souscrits directement par les métiers ;
3. **Les automates et scripts** non référencés, même quand ils viennent de la DSI.

### 🧠 Les risques

- **Perte de visibilité** : la DSI ne sait plus où sont les données, ni qui y accède ;
- **Non-conformité** : impossible de garantir le respect du RGPD ou d'autres réglementations ;
- **Exposition aux menaces** : services mal configurés, comptes non protégés, fuites de données.

Le shadow IT pose aussi des problèmes de **qualité de service**, parce que rien n'est prévu autour de l'outil :

| **Ce qui manque** | **Conséquence** |
| --- | --- |
| **Exploitation** (supervision, continuité, gestion de l'obsolescence) | Ruptures de service, failles de sécurité |
| **Intégration** au système d'information | Inefficacité, données de mauvaise qualité |
| **Maintenance** | Pas d'évolutions, utilisateurs insatisfaits |
| **Support** | Incidents non pris en charge |
| **Gouvernance** | Système d'information incohérent, pas d'analyse d'impact |

### 🔎 Détecter, prévenir, remédier

| **Détecter** | **Prévenir** | **Remédier** |
| --- | --- | --- |
| Surveiller le **trafic réseau** vers des services cloud non autorisés | Fixer des **politiques** claires et **sensibiliser** aux risques | **Communiquer** sur les règles, encourager le signalement |
| Analyser les **journaux** (proxy, pare-feu, DNS) | **Restreindre** l'accès aux seuls services approuvés | **Évaluer** les services découverts et réduire leurs risques |
| **Auditer** les comptes créés sur des services non approuvés | **Former** régulièrement aux bonnes pratiques | **Proposer des alternatives** approuvées et sécurisées, avec du support |
| | Travailler avec les **achats** pour repérer les dépenses informatiques cachées | |
| | Exploiter les **tickets de support** qui mentionnent des outils inconnus | |

> 💡 Interdire ne suffit pas : le shadow IT naît souvent d'un **besoin métier non satisfait**. La meilleure réponse est de proposer une solution officielle aussi pratique.

## <RdIcon name="scan-eye" /> Les CASB

Un **CASB** *(Cloud Access Security Broker)* est un point de contrôle de sécurité placé entre les utilisateurs et les services cloud. Il donne une **visibilité** complète sur les applications utilisées et applique les politiques de sécurité. Il vise surtout les applications **SaaS**, rarement l'IaaS, et jamais le PaaS.

![Le CASB entre les terminaux et les applications SaaS : surveiller, analyser et alerter, appliquer les politiques](../img/casb-fonctions.svg)

### 4️⃣ Les quatre piliers du CASB

| **Pilier** | **Fonctions** |
| --- | --- |
| **Visibilité** | Inventaire des services cloud utilisés, des utilisateurs et de leurs comportements ; détection du **shadow IT** et des menaces |
| **Identité** | Authentification unifiée pour toutes les applications cloud, compatible avec les annuaires (**SSO**, **OTP**) |
| **Contrôle d'accès** | Gestion des droits par rôle (**RBAC**), selon l'appareil utilisé |
| **Protection des données** | Chiffrement adapté au cloud (sélectif, avec préservation du format), **DLP** *(Data Loss Prevention)* pour bloquer les fuites |

Ses bénéfices : une meilleure **protection des données**, la **conformité** (RGPD, HIPAA), une **surveillance continue** des menaces.

### 📍 Deux modes de déploiement

![Mode API : le CASB interroge les applications SaaS ; mode inline : tout le trafic des utilisateurs passe par le CASB](../img/casb-modes.svg)

| | **Mode inline** *(proxy)* | **Mode API** |
| --- | --- | --- |
| **Principe** | Le CASB se place **sur le chemin** du trafic, entre l'utilisateur et le service | Le CASB se connecte aux **API** des services cloud pour lire configurations et activités |
| ✅ **Avantages** | Contrôle **en temps réel**, politiques appliquées en direct, granularité fine | Déploiement **simple**, aucun impact sur le trafic ni la latence, visibilité sur les données déjà stockées |
| ❌ **Inconvénients** | **Latence** possible, risque d'**interruption** si le CASB tombe | Détection **différée**, contrôle plus limité |

En pratique, la plupart des CASB combinent les deux modes.

### 🔲 Le CASB dans le SSE

Aujourd'hui, le CASB est rarement vendu seul. Il fait partie du **SSE** *(Security Service Edge)*, une notion définie par le cabinet **Gartner**, qui regroupe dans le cloud plusieurs briques de sécurité :

- le **CASB** ;
- le **SWG** *(Secure Web Gateway)*, qui filtre la navigation web ;
- le **ZTNA** *(Zero Trust Network Access)*, qui remplace le VPN par un accès Zero Trust aux applications.

Combiné aux fonctions réseau (SD-WAN), le SSE forme le **SASE** *(Secure Access Service Edge)*.

Les **Magic Quadrants** de Gartner évaluent les acteurs d'un marché selon deux axes : la **complétude de la vision** (vertical) et la **capacité d'exécution** (horizontal). Ils les classent en quatre catégories :

1. **Leaders** : vision forte et exécution éprouvée ;
2. **Challengers** : bonne exécution, vision plus limitée ;
3. **Visionnaires** : vision forte, exécution encore à prouver ;
4. **Acteurs de niche** : centrés sur un segment de marché.

![Exemple de Magic Quadrant SSE : positionnement indicatif des principaux éditeurs dans les quatre quadrants](../img/magic-quadrant-sse.svg)

*Positionnement indicatif, d'après le Magic Quadrant SSE de Gartner de 2024. Le classement change chaque année.*

## <RdIcon name="server-cog" /> Les CWPP

Une **CWPP** *(Cloud Workload Protection Platform)* protège les **charges de travail** *(workloads)* : les VM, les conteneurs et les fonctions serverless, avec les applications et les données qu'ils hébergent.

Elle vise à garantir leur **sécurité**, leur **intégrité** et leur **disponibilité** face aux logiciels malveillants, aux vulnérabilités et aux mauvaises configurations.

| **Domaine** | **Fonctions** |
| --- | --- |
| **Protection** | Détection comportementale, surveillance continue, **gestion des correctifs** automatisée, anti-malware |
| **Politiques** | Règles d'accès, contrôle d'intégrité, chiffrement, **segmentation réseau** |
| **Automatisation** | Réponse aux incidents, correction des vulnérabilités |
| **Intégration** | Interopérabilité avec les CASB et les CSPM ; montée en charge avec l'infrastructure |

> 💡 En théorie, une CWPP couvre tous les types de charges : serveurs physiques, VM, conteneurs, serverless. **En pratique**, la grande majorité des solutions protègent surtout les **VM** et les **conteneurs**.

### 🏗️ Les modes d'intégration

1. **Agent sur l'hôte** : un agent installé sur chaque instance surveille les processus, les fichiers et le trafic. C'est la protection la plus fine.
2. **Proxy inverse** : un point de contrôle central filtre le trafic selon les politiques.
3. **API** : connexion aux services cloud natifs, **sans agent** (analyse des disques par instantanés, par exemple).
4. **Services natifs** : s'appuyer sur la sécurité intégrée du fournisseur (Amazon GuardDuty, Microsoft Defender for Cloud).

### 🧾 Exemples de solutions

- **Trend Vision One** *(ex-Trend Micro Cloud One)* : anti-malware, contrôle d'intégrité, pare-feu applicatif, sur AWS, Azure et Google Cloud ;
- **Carbon Black** (Broadcom) : détection en temps réel, protection des charges virtualisées ;
- **Check Point CloudGuard** : prévention des menaces, audit des configurations ;
- **Palo Alto Networks Cortex Cloud** *(ex-Prisma Cloud)* : protection des conteneurs, conformité ;
- **Microsoft Defender for Cloud**, **CrowdStrike Falcon Cloud Security**, **SentinelOne Singularity Cloud**.

## <RdIcon name="list-checks" /> Les CSPM

Un **CSPM** *(Cloud Security Posture Management)* surveille en continu la **configuration** des environnements cloud. Il détecte les erreurs de configuration, une cause majeure d'incidents, et vérifie la **conformité** aux référentiels.

- **Inventaire** : découverte automatique de toutes les ressources cloud, par les API des fournisseurs ;
- **Contrôle des configurations** : détection, et parfois **correction automatique**, des erreurs (bucket S3 public, port SSH ouvert à tout Internet, journalisation désactivée…) ;
- **Conformité** : comparaison avec les référentiels **CIS Benchmarks**, RGPD, HIPAA, ISO 27001, NIST 800-53, PCI DSS, SOC 2…

### 📚 Les benchmarks du CIS

Le **CIS** *(Center for Internet Security)* est une organisation américaine à but non lucratif. Avec des experts du monde entier, il publie les **CIS Benchmarks** : des guides de configuration sécurisée pour les systèmes d'exploitation, les applications et les **clouds** (AWS, Azure, Google Cloud, Kubernetes…). Il propose aussi des outils gratuits pour évaluer la conformité. La plupart des CSPM s'appuient sur ces benchmarks.

### 🧾 Exemples et intégration

| **Solution** | **Particularité** |
| --- | --- |
| **AWS Security Hub** | Vue consolidée de la sécurité d'AWS, recommandations |
| **Microsoft Defender for Cloud** *(ex-Azure Security Center)* | Surveillance continue, conformité, multicloud |
| **Google Security Command Center** | Vue unifiée de la sécurité de Google Cloud, gestion des vulnérabilités |
| **Rapid7 InsightCloudSec** *(ex-DivvyCloud)* | Multicloud, correction automatique |
| **Trend Vision One – Cloud Risk Management** *(ex-Conformity)* | Correction des erreurs de configuration sur AWS, Azure et Google Cloud |

Un CSPM s'intègre par les **API** des fournisseurs, par des **connecteurs natifs**, et se raccorde aux **SIEM**, aux outils de gestion des incidents et aux solutions **IAM**.

## <RdIcon name="app-window" /> Les SSPM

Un **SSPM** *(SaaS Security Posture Management)* applique la même logique que le CSPM aux **applications SaaS** (Microsoft 365, Google Workspace, Salesforce…) : il contrôle en continu leurs **configurations**, les **accès** et l'**activité** des utilisateurs. D'après la Cloud Security Alliance, une part importante des incidents de sécurité SaaS vient d'une **mauvaise configuration**.

- **Surveillance continue** des configurations, accès et activités ;
- **Évaluation automatisée** selon les bonnes pratiques ;
- **Détection et correction** des risques ;
- **Conformité** réglementaire.

Exemples : **Netskope**, **Skyhigh Security** *(ex-McAfee MVISION Cloud)*, **Symantec CloudSOC** (Broadcom), **Forcepoint** *(qui a racheté Bitglass)*, **AppOmni**, **Obsidian Security**. Son intégration suit les mêmes principes que le CSPM.

## <RdIcon name="puzzle" /> Des solutions complémentaires

Chaque famille couvre une partie du problème ; ensemble, elles protègent les données, les applications et l'infrastructure.

![Le CSPM surveille le plan de contrôle et la configuration des services, la CWPP protège les charges de travail du plan de données](../img/cspm-cwpp.svg)

| **Solution** | **Ce qu'elle protège** | **Question à laquelle elle répond** |
| --- | --- | --- |
| **CASB** | Les **usages** du cloud par les utilisateurs | Qui utilise quels services, et que font-ils des données ? |
| **CSPM** | La **configuration** de l'IaaS et du PaaS | Mon cloud est-il bien configuré et conforme ? |
| **SSPM** | La **configuration** des applications SaaS | Mes applications SaaS sont-elles bien paramétrées ? |
| **CWPP** | Les **charges de travail** (VM, conteneurs, serverless) | Mes serveurs et conteneurs sont-ils attaqués ou vulnérables ? |

> 💡 Le marché converge : les **CNAPP** *(Cloud-Native Application Protection Platforms)* réunissent CSPM, CWPP et d'autres fonctions (gestion des droits, analyse du code d'infrastructure) dans une seule plateforme.

## <RdIcon name="clipboard-check" /> À retenir

- Le **shadow IT** fait perdre la visibilité sur les données : il faut le **détecter**, le **prévenir** et proposer des **alternatives**.
- Le **CASB** contrôle l'usage des services **SaaS**, en mode **inline** (temps réel) ou **API** (sans latence). Il fait partie du **SSE**.
- La **CWPP** protège les **charges de travail** : VM, conteneurs, serverless.
- Le **CSPM** vérifie la **configuration** des clouds IaaS/PaaS, souvent avec les **benchmarks CIS** ; le **SSPM** fait de même pour le **SaaS**.
- Ces outils sont **complémentaires**, et convergent dans les plateformes **CNAPP**.
