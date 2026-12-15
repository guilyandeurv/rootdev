---
sidebar: auto
date: 2026-12-15
---

# <RdIcon name="warehouse" /> Le data center
<ais />

## <RdIcon name="boxes" /> Les composantes d'un data center

Un **data center** (centre de données) est une installation qui assure le fonctionnement des systèmes d'information. Qu'il appartienne à une entreprise ou à un fournisseur cloud, il réunit les mêmes briques :

| **Composante** | **Rôle** |
| --- | --- |
| **Serveurs** | Exécutent les applications et traitent les données |
| **Réseau** | Commutateurs, routeurs et pare-feu pour la connectivité interne et externe |
| **Stockage** | Disponibilité et sauvegarde des données |
| **Refroidissement** | Maintient une température optimale et évite la surchauffe |
| **Alimentation électrique** | Fournit une énergie fiable et continue |
| **Gestion et supervision** | Suivi des performances et de l'état des équipements |
| **Contrôle d'accès** | Sécurité physique : badges, biométrie, caméras |
| **Gestion des incidents** | Alertes et procédures de résolution |
| **Espaces physiques** | Salles sécurisées qui hébergent les équipements |
| **Politiques de sécurité** | Protection des données et conformité réglementaire |

## <RdIcon name="building-2" /> L'infrastructure physique

Un data center est un bâtiment dédié aux **baies informatiques** (*racks*). Leur disposition suit une **urbanisation** précise, qui optimise la circulation de l'air, de l'électricité et des câbles, et facilite la maintenance.

### ⚡ L'alimentation électrique

L'installation électrique doit garantir une alimentation **fiable** et **de qualité** :

- les **onduleurs** (UPS) lissent le courant et prennent le relais immédiatement en cas de coupure ;
- les **groupes électrogènes** prennent ensuite la suite, pour une autonomie de plusieurs heures ou jours.

### 💡 Le TGBT (Tableau Général Basse Tension)

Le **TGBT** est le cœur de la distribution électrique du bâtiment. Installé dès la construction et soumis à des normes strictes, il remplit cinq fonctions :

1. **Distribution** : il reçoit l'énergie et la répartit vers les équipements.
2. **Protection** : disjoncteurs et interrupteurs protègent contre les surcharges et les courts-circuits.
3. **Surveillance** : il mesure la consommation, détecte les anomalies et se pilote à distance.
4. **Redondance** : des architectures **N+1** ou **2N** assurent une alimentation sans interruption.
5. **Adaptabilité** : il suit l'évolution des besoins énergétiques du site.

> 📖 ***N+1 et 2N*** 
>
> **N** est le nombre d'équipements nécessaires pour faire tourner le site. En **N+1**, on ajoute un équipement de secours. En **2N**, on double toute la chaîne : chaque équipement a son jumeau, sur un circuit indépendant.

### ❄️ Le refroidissement

Le refroidissement est le **deuxième poste de consommation** d'un data center, juste après les équipements informatiques. Les baies sont posées sur un **faux plancher**, par lequel l'air froid est soufflé, avec des espacements calculés pour faire circuler l'air.

Les principales techniques :

- la **climatisation** classique, avec des échangeurs (air/eau, air/air, eau/eau) ou la géothermie ;
- le **refroidissement par évaporation**, via un milieu humide ou de l'air brumisé ;
- le **free cooling**, qui utilise l'air extérieur lorsqu'il est assez frais ;
- l'**immersion** des serveurs dans un fluide diélectrique, très efficace pour évacuer la chaleur.

### 🔀 La Meet Me Room

La **Meet Me Room** (MMR) est le **point d'interconnexion central** du data center : une salle sécurisée, accessible uniquement par l'hébergeur, où convergent tous les câbles cuivre et fibre. Elle relie entre eux :

- les entreprises et leurs serveurs ;
- les fournisseurs cloud ;
- les opérateurs qui relient entreprises et cloud ;
- les opérateurs d'accès VPN ;
- les opérateurs de transit, pour la connexion à Internet.

### 🔐 La sécurité physique

Un data center est exposé au **vandalisme**, aux **intempéries**, aux risques liés à son fonctionnement (incendie, panne) et aux **attaques informatiques**. Pour s'en protéger :

- **périmètre** : clôtures, barrières, contrôle des véhicules ;
- **accès** : sas d'entrée, contrôle biométrique, authentification multifacteur, droits d'accès revus régulièrement ;
- **surveillance** : vidéosurveillance 24 h/24 et 7 j/7, agents de sécurité sur site en permanence ;
- **informatique** : dispositifs de protection contre les intrusions sur les systèmes eux-mêmes.

## <RdIcon name="layout-grid" /> Les quatre types de data center

1. **Data center d'entreprise** : il appartient à l'organisation qui l'utilise pour ses propres besoins, sur site ou à distance.
2. **Data center de services managés** : un prestataire (MSP, *Managed Service Provider*) fournit et maintient l'infrastructure pour ses clients.
3. **Data center partagé** (colocation) : plusieurs organisations y installent leurs propres équipements, dans des espaces loués.
4. **Data center cloud** : l'hébergement est un service par abonnement chez un fournisseur cloud (Amazon, Microsoft, Google, IBM…), qui gère tout le matériel.

Sa taille va de la simple salle serveur à l'entrepôt de plusieurs milliers de mètres carrés.

## <RdIcon name="leaf" /> L'impact environnemental

Un data center fonctionne **24 h/24 et 7 j/7**, en maintenant une température d'environ **20 °C**, une alimentation continue et un air sans poussière. Ses impacts sont multiples :

- énergie d'origine parfois **fossile** (charbon, gaz) ;
- environ **1 %** de l'électricité mondiale consommée ;
- forte consommation d'**eau** pour le refroidissement ;
- composants **chimiques** polluants ;
- **suréquipement** : 77 % des serveurs seraient surdimensionnés selon ControlUp ;
- effets sur les **écosystèmes** locaux.

En 2021, les data centers représentaient environ **2 %** des émissions mondiales de gaz à effet de serre, autant que le transport aérien.

### ↗️ Bien dimensionner

Un data center **sous-utilisé** gaspille de l'énergie : ses systèmes surdimensionnés tournent pour rien. Selon une étude de l'AGIT, seuls **12 %** des data centers dépassent 60 % de leur capacité. Les conceptions **modulaires**, qui ajoutent des ressources au fil des besoins, coûteraient jusqu'à **14 %** de moins qu'un data center traditionnel.

### 📍 Bien choisir l'emplacement

Au-delà des besoins IT, de l'accès à la fibre et à l'électricité, les bonnes pratiques recommandent :

- une région au **climat frais**, pour faciliter le refroidissement ;
- la **réutilisation de la chaleur** produite (chauffage de bureaux ou de logements) ;
- l'accès aux **énergies renouvelables**, sans nuisances pour le voisinage.

### 🏭 Allées chaudes et allées froides

L'efficacité énergétique se joue dès la conception, avec l'**urbanisation des salles**. Le principe : **séparer les flux d'air**. Les baies sont alignées face à face : leurs façades aspirent l'air frais d'une **allée froide**, et leurs arrières rejettent l'air chaud dans une **allée chaude**, d'où il est extrait vers la climatisation.

![Urbanisation d'une salle informatique en allées froides et allées chaudes](../img/allees-chaudes-froides.svg)

Le **confinement** d'une des allées (portes et toit) empêche l'air chaud et l'air froid de se mélanger. Il est particulièrement adapté aux salles d'une densité d'au moins **1 kW/m²**. La **simulation numérique des fluides** (CFD, *Computational Fluid Dynamics*) permet d'optimiser les flux d'air et les températures avant même de construire.

### ⛄ Refroidir plus sobrement

- organiser la salle en **allées chaudes et froides** ;
- recourir au **free cooling** dans les régions qui s'y prêtent ;
- utiliser des systèmes de **refroidissement à l'air libre** ;
- **immerger** les serveurs dans un liquide diélectrique, jusqu'à **80 %** d'économie d'énergie sur le refroidissement.

### 🔋 Écoconcevoir les services numériques

Le logiciel compte aussi. Un service numérique combine des équipements de stockage et de calcul, des infrastructures d'hébergement et de réseau, des couches logicielles et des services tiers : optimiser le code et les architectures réduit la charge sur toute la chaîne.

### 🤖 L'apport de l'IA

L'intelligence artificielle automatise la gestion énergétique du data center :

1. **Répartition des charges** en temps réel, pour utiliser au mieux chaque serveur ;
2. **Gestion thermique** : refroidissement ajusté aux besoins réels ;
3. **Prévision** des pics d'activité ;
4. **Alimentation dynamique** des serveurs selon leur utilisation ;
5. **Maintenance prédictive** : détection précoce des anomalies ;
6. **Placement** intelligent des charges selon les conditions de la salle ;
7. **Ajustement** continu des équipements par apprentissage automatique ;
8. **Prévention des pannes** énergétiques.

## <RdIcon name="award" /> Les certifications de l'Uptime Institute

L'**Uptime Institute** certifie la disponibilité et la fiabilité des data centers. Ses certifications couvrent tout le cycle de vie :

1. **TCDD** *(Tier Certification of Design Documents)* : la conception ;
2. **TCCF** *(Tier Certification of Constructed Facility)* : la conformité de la construction à la conception ;
3. **TCOS** *(Tier Certification of Operational Sustainability)* : les pratiques d'exploitation et de maintenance dans la durée ;
4. **M&O** *(Management & Operations)* : l'efficacité de l'exploitation au quotidien.

### 🏅 Les niveaux Tier

Le classement **Tier** mesure la tolérance aux pannes d'un data center :

| | **Tier I** | **Tier II** | **Tier III** | **Tier IV** |
| --- | --- | --- | --- | --- |
| **Principe** | Basique | Redondance partielle | Maintenable sans interruption | Tolérant aux pannes |
| **Disponibilité** | 99,671 % | 99,741 % | 99,982 % | 99,995 % |
| **Indisponibilité / an** | ≈ 28,8 h | ≈ 22 h | ≈ 1,6 h | ≈ 26 min |
| **Capacité minimale** | N | N+1 | N+1 | N, même après une panne |
| **Chemins de distribution électrique** | 1 | 1 | 1 actif + 1 de secours | 2 actifs simultanément |
| **Distribution de l'alimentation critique** | 1 | 1 | 2 actives | 2 actives |
| **Maintenance sans interruption** | Non | Non | Oui | Oui |
| **Tolérance aux pannes** | Non | Non | Non | Oui |
| **Compartimentage** | Non | Non | Non | Oui |
| **Refroidissement continu** | Non | Non | Non | Oui |

Le niveau à viser dépend des besoins en disponibilité, du budget et de la complexité acceptable.

## <RdIcon name="clipboard-check" /> À retenir

- Un data center réunit **serveurs, réseau, stockage, énergie, refroidissement et sécurité physique**.
- L'énergie est sécurisée par les **onduleurs**, les **groupes électrogènes** et un **TGBT** redondant (**N+1**, **2N**).
- La **Meet Me Room** est le point d'interconnexion entre clients, fournisseurs cloud et opérateurs.
- Le refroidissement, deuxième poste de consommation, s'optimise avec les **allées chaudes et froides**, le **free cooling** et l'**immersion**.
- Les data centers pèsent environ **1 %** de l'électricité et **2 %** des émissions mondiales : dimensionnement, emplacement et écoconception comptent.
- La classification **Tier** de l'Uptime Institute va du **Tier I** (aucune redondance, 99,671 %) au **Tier IV** (tolérant aux pannes, 99,995 %).
