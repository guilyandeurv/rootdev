---
sidebar: auto
date: 2026-12-15
---

# <RdIcon name="newspaper" /> Faits marquants du cloud
<ais />

## <RdIcon name="chart-column" /> Le marché en quelques chiffres

Au **deuxième trimestre 2023**, les dépenses mondiales en services d'infrastructure cloud atteignent **64,8 milliards de dollars**, soit 10 milliards de plus qu'un an plus tôt. Sur douze mois glissants, le marché pèse **247 milliards de dollars**.

Trois acteurs, **Amazon, Microsoft et Google**, captent les deux tiers des revenus, et les huit premiers fournisseurs contrôlent **80 %** du marché. **AWS** reste leader avec **32 %** de parts de marché, en léger recul (34 % un an plus tôt), tandis que Microsoft et Google gagnent chacun un point.

![Parts de marché des services d'infrastructure cloud au deuxième trimestre 2023](../img/parts-de-marche.svg)

## <RdIcon name="cloud-lightning" /> Pannes et incidents de sécurité

Les géants du cloud ne sont pas à l'abri des pannes ni des failles. Quelques exemples marquants :

### 🌩️ Google Cloud Platform

- **Panne du 2 juin 2019** : une modification de configuration, prévue pour quelques serveurs d'une seule région, est appliquée par erreur à plusieurs sites. La congestion réseau qui en résulte rend de nombreux services inaccessibles. L'incident est détecté vite, mais sa résolution prend du temps : les équipes d'intervention subissent elles-mêmes les problèmes de connectivité.
- **Comptes compromis détournés pour miner de la cryptomonnaie** : selon un rapport de Google, **86 %** des comptes GCP piratés servent à miner des cryptomonnaies (bitcoin, ether), pour leur puissance de calcul. Le logiciel de minage est souvent installé **dans les 22 secondes** qui suivent la compromission.

### 🌩️ Microsoft Azure

Deux failles critiques en 2021 :

1. **ChaosDB (août 2021)** : une vulnérabilité donne un accès complet aux comptes et bases **Cosmos DB** d'autres clients, avec la possibilité de lire, modifier ou supprimer leurs données.
2. **OMIGOD (septembre 2021)** : une faille de l'agent **OMI**, installé sur la plupart des machines virtuelles Linux d'Azure, permet d'obtenir un accès **root à distance** avec une simple requête.

### 🌩️ Amazon Web Services

Trois pannes majeures en **décembre 2021** :

- **7 décembre** : panne de plusieurs heures dans la région **us-east-1**, qui touche de nombreux services (EC2, DynamoDB…) et les sites qui en dépendent.
- **15 décembre** : panne de moins d'une heure dans les régions **us-west-1 et us-west-2**, qui affecte le routage, le NAT et des services externes comme Slack.
- **22 décembre** : une **coupure électrique** dans un centre de données de us-east-1 touche EC2 et EBS ; le matériel endommagé complique le redémarrage.

## <RdIcon name="flame" /> L'incendie du data center OVHcloud de Strasbourg

Dans la nuit du **10 mars 2021**, le data center **SBG2** d'OVHcloud à Strasbourg est **entièrement détruit par un incendie**, causé par un **onduleur** défectueux.

![L'incendie du data center SBG2 d'OVHcloud à Strasbourg, le 10 mars 2021](../img/ovh-incendie-sbg2.png)

Ce bâtiment de cinq étages, inauguré en 2012, hébergeait **12 000 serveurs** sur 500 m², dont l'offre *Hosted Private Cloud* (IaaS VMware) et de nombreux serveurs dédiés de sites web français.

### 🏬 Les vulnérabilités relevées

Le [rapport d'enquête du BEA-RI](https://lafibre.info/images/ovh/202205_bea-ri_rapport_enquete_incendie_datacenter_ovh_strasbourg.pdf) pointe plusieurs faiblesses du site :

1. SBG1 et SBG4 devaient être fermés ;
2. SBG4 n'avait pas d'indépendance énergétique ;
3. SBG3 n'avait pas de salle réseau dédiée ;
4. les **sauvegardes étaient stockées sur le même site** ;
5. SBG2 avait des **planchers en bois** ;
6. il n'y avait **pas d'extinction automatique** de l'incendie.

### 🏆 Certifications et sauvegardes

OVHcloud était pourtant certifié **ISO 27001** et qualifié **SecNumCloud** sur certaines offres. Il ne proposait pas de sauvegarde déportée sur un autre site avant avril 2020, et des sauvegardes stockées dans SBG1 et SBG2 ont été perdues.

> ✅ **À retenir :** une certification ne remplace pas une stratégie de sauvegarde. Les sauvegardes doivent être conservées dans des data centers **géographiquement distincts**, voire chez des **fournisseurs différents**.

### 🧑‍⚖️ Les conséquences juridiques

Le contrat d'OVHcloud limitait sa responsabilité à **six mois d'abonnement** en cas de perte de données.

- **Les pénalités** sanctionnent le non-respect des engagements de service (SLA).
- **Les indemnités** réparent le préjudice réellement subi par le client.

Les contrats cloud sont le plus souvent des **contrats d'adhésion**, aux clauses non négociables fixées à l'avance. Or, selon l'**article 1171 du Code civil**, une clause qui crée un **déséquilibre significatif** entre les parties est réputée non écrite. Deux condamnations ont déjà été prononcées :

- **100 000 €** au profit de France Bati Courtage (26 janvier 2023) ;
- **144 836 €** au profit de Bluepad (9 mars 2023).

Une action collective a aussi été engagée pour obtenir des indemnités supplémentaires. Ces questions contractuelles sont développées dans le cours [Le contrat cloud](../securite/contrat).

## <RdIcon name="clipboard-check" /> À retenir

- Le marché de l'infrastructure cloud est dominé par **AWS, Microsoft et Google** (deux tiers des revenus).
- Aucun fournisseur n'est infaillible : **erreurs de configuration**, **failles d'isolation** entre clients et **pannes électriques** touchent les plus grands.
- Les comptes cloud compromis sont rapidement détournés, notamment pour le **minage de cryptomonnaie**.
- L'**incendie d'OVHcloud** rappelle l'importance de sauvegardes **géographiquement séparées** et de clauses contractuelles bien comprises.
