---
sidebar: auto
date: 2026-12-15
---

# <RdIcon name="brand-gcp" /> Google Cloud Platform
<ais />

## <RdIcon name="globe" /> Présentation

**Google Cloud Platform** (GCP), aujourd'hui commercialisé sous le nom **Google Cloud**, est la suite de services cloud de Google : calcul, stockage, bases de données, analyse de données et intelligence artificielle. Elle repose sur la même infrastructure que les services grand public de Google (Search, YouTube, Gmail).

Tout commence en **2008** avec **Google App Engine**, un service PaaS. L'offre prend le nom de Google Cloud Platform au début des années 2010, avec l'arrivée de Compute Engine en 2013.

Ses points forts :

- **Facturation fine** : les VM sont facturées **à la seconde** (avec un minimum d'une minute), avec des **remises automatiques pour usage prolongé** et des remises sur engagement ;
- **Migration à chaud** : les VM sont déplacées d'un serveur physique à un autre pendant la maintenance, sans redémarrage ;
- **Automatisation** : correctifs appliqués en arrière-plan, disques redimensionnables sans interruption ;
- **Données et IA** : BigQuery, Vertex AI et les modèles Gemini sont des références du marché ;
- **Réseau mondial** : un réseau privé de fibres qui relie toutes les régions.

## <RdIcon name="map" /> Régions et zones

GCP organise ses ressources en deux niveaux :

- une **région** est une zone géographique qui contient plusieurs zones, pour la redondance. *Exemples : `europe-west9` (Paris), `us-central1` (Iowa).*
- une **zone** est une unité de déploiement autonome à l'intérieur d'une région. *Exemples : `europe-west9-a`, `europe-west9-b`, `europe-west9-c`.*

Certaines ressources sont **zonales** (une VM, un disque), d'autres **régionales** (un sous-réseau, un bucket régional) ou **mondiales** (un réseau VPC, une image). Contrairement à AWS et Azure, un **réseau VPC** de GCP est **mondial** : ses sous-réseaux peuvent se trouver dans des régions différentes.

Le choix de la région dépend de la **haute disponibilité** recherchée, de la **latence** (être proche des utilisateurs) et des **services disponibles**. Voir [les emplacements Google Cloud](https://cloud.google.com/about/locations?hl=fr).

## <RdIcon name="cpu" /> Le calcul

### 👨‍💻 Compute Engine

**Google Compute Engine** (GCE) est le service **IaaS** de GCP : il fournit des **machines virtuelles**.

- un large choix de **types de machines** (usage général, calcul, mémoire, GPU), et même des **types personnalisés**, où l'on choisit soi-même le nombre de vCPU et la mémoire ;
- des **disques persistants** (standard ou SSD) et des SSD locaux ;
- la gestion du réseau par logiciel, l'isolation dans des réseaux VPC, le contrôle d'accès par **IAM** ;
- des **images** publiques (Linux, Windows) ou personnalisées ;
- une gestion par la **console web** ou la ligne de commande **gcloud**.

Usages : hébergement d'applications, calcul haute performance (analyse de données, rendu graphique), environnements de développement.

### 📱 App Engine

**Google App Engine** (GAE) est le service **PaaS** historique de GCP. On y déploie une application web sans gérer l'infrastructure :

- **mise à l'échelle automatique** selon la demande, jusqu'à zéro instance ;
- **langages** : Python, Java, Node.js, Go, PHP, Ruby… ;
- intégration aux bases de données managées (Firestore, Cloud SQL) et aux services d'authentification ;
- **gestion des versions** : plusieurs versions coexistent, avec répartition du trafic et retour arrière simplifié ;
- environnements isolés et HTTPS natif.

> 💡 Pour les nouveaux projets, Google met aujourd'hui en avant **Cloud Run**, qui exécute des conteneurs en mode serverless, et **Cloud Run functions** pour les fonctions.

### ⛴️ Google Kubernetes Engine

**GKE** est le service **Kubernetes managé** de GCP. Ce n'est pas un hasard : Kubernetes est né chez Google, qui l'a rendu open source en 2014.

- création de **clusters** en quelques minutes, pour différents environnements ;
- **mise à l'échelle automatique** des pods et des nœuds, mises à jour automatiques ;
- le mode **Autopilot**, où Google gère aussi les nœuds : on ne paie que les ressources des pods ;
- intégration à Cloud Storage, Pub/Sub, BigQuery, et supervision par **Cloud Monitoring** et **Cloud Logging** *(anciennement Stackdriver)* ;
- isolation des nœuds, chiffrement, sauvegarde et restauration avec **Backup for GKE**.

Usages : architectures en **micro-services**, applications à charge variable, environnements **multi-clusters**.

## <RdIcon name="hard-drive" /> Le stockage : Cloud Storage

**Google Cloud Storage** (GCS) est le service de **stockage objet** de GCP, l'équivalent d'Amazon S3 et d'Azure Blob Storage.

- capacité quasi illimitée, buckets **régionaux**, **birégionaux** ou **multirégionaux** ;
- durabilité assurée par la **réplication** des données ;
- **IAM** et **chiffrement** automatique au repos ;
- compatibilité avec les outils S3, et intégration native aux autres services GCP (notamment comme source pour BigQuery).

| **Classe** | **Fréquence d'accès visée** | **Durée minimale de stockage** |
| --- | --- | --- |
| **Standard** | Fréquente | Aucune |
| **Nearline** | Environ une fois par mois | 30 jours |
| **Coldline** | Environ une fois par trimestre | 90 jours |
| **Archive** | Moins d'une fois par an | 365 jours |

Plus la classe est « froide », plus le stockage est **bon marché**, mais plus la **récupération** des données coûte cher. Pour importer de gros volumes, on utilise **Storage Transfer Service** (en ligne) ou **Transfer Appliance** (un boîtier physique expédié par Google).

## <RdIcon name="database" /> Les bases de données

| **Service** | **Type** | **Points forts** | **Usages** |
| --- | --- | --- | --- |
| **Cloud SQL** | Relationnel managé (MySQL, PostgreSQL, SQL Server) | Sauvegardes, correctifs et haute disponibilité automatiques ; réplicas en lecture | Applications web et mobiles, applications d'entreprise |
| **Cloud Spanner** | Relationnel **distribué mondialement** | Transactions cohérentes à l'échelle de la planète, mise à l'échelle horizontale, SQL | Services financiers, e-commerce mondial |
| **Firestore** | NoSQL **documents** (famille Firebase) | Documents JSON en collections, **synchronisation en temps réel**, indexation automatique | Messageries, tableaux de bord en direct, applications mobiles |
| **Bigtable** | NoSQL **colonnes larges** | Très hautes performances, faible latence sur des pétaoctets, compatible API HBase | Séries temporelles, IoT, analyse à grande échelle |

> 💡 **Spanner** est souvent cité comme exemple rare : une base **relationnelle**, avec des transactions fortement cohérentes, qui se répartit pourtant sur plusieurs continents. Google s'appuie pour cela sur des horloges atomiques et GPS dans ses data centers (TrueTime).

## <RdIcon name="chart-column" /> L'analyse de données

### 🔍 BigQuery

**BigQuery** est l'**entrepôt de données** *(data warehouse)* **serverless** de Google. Il analyse des **pétaoctets** de données en SQL, sans aucune infrastructure à gérer, et se met à l'échelle automatiquement.

- import et export avec Cloud Storage ;
- connexion aux outils de visualisation, comme **Looker Studio** *(anciennement Data Studio)* ;
- contrôle d'accès IAM et chiffrement.

Usages : analyse en temps réel, tableaux de bord, explorations ponctuelles *(ad hoc)*.

### 💽 Dataflow et Dataprep

- **Dataflow** exécute des **pipelines de traitement de données**, en **temps réel** *(streaming)* comme par **lots** *(batch)*. Il s'appuie sur **Apache Beam**, un modèle de programmation portable, et ajuste automatiquement ses ressources. Il est souvent utilisé pour des chaînes **ETL** entre Pub/Sub, Cloud Storage et BigQuery.
- **Dataprep** est un outil **visuel** de préparation des données : on explore, nettoie et transforme des jeux de données **sans écrire de code**, avant de les exporter vers BigQuery ou Cloud Storage.

## <RdIcon name="brain" /> L'intelligence artificielle

### 🧠 Vertex AI

**Vertex AI** *(qui a succédé à AI Platform en 2021)* est la plateforme unifiée de Google Cloud pour le **machine learning** et l'**IA générative** :

- tout le cycle de vie d'un modèle : préparation, **entraînement** (distribué sur GPU ou TPU), optimisation des hyperparamètres, **déploiement**, **supervision** ;
- compatible avec TensorFlow, PyTorch, scikit-learn ;
- des **notebooks** managés (Vertex AI Workbench, Colab Enterprise) ;
- l'accès aux modèles de fondation, dont **Gemini**, via le **Model Garden**.

### 👓 Cloud Vision

**Cloud Vision** *(Vision AI)* analyse des **images** à l'aide de modèles pré-entraînés :

- **détection d'objets** et classification en catégories ;
- **reconnaissance de texte** (OCR), imprimé ou manuscrit ;
- **détection de contenu inapproprié** ;
- **détection de visages** et de leurs expressions (sans identification des personnes) ;
- reconnaissance de logos et de lieux connus.

Usages : lecture automatique de documents et d'étiquettes, modération de contenu, recherche d'images.

## <RdIcon name="wallet" /> Tarification et support

### 💳 La tarification

GCP facture **à l'usage**. Le coût dépend de quatre postes :

- le **calcul** (Compute Engine, GKE, Cloud Run…) ;
- le **stockage** (Cloud Storage, disques, bases de données) ;
- le **réseau**, surtout les données **sortantes** ;
- les **services spécifiques** (requêtes BigQuery, appels aux API d'IA…).

Le [calculateur de prix Google Cloud](https://cloud.google.com/products/calculator?hl=fr) estime le coût d'une architecture. Des réductions existent : **remises pour usage prolongé** (automatiques), **remises sur engagement** de 1 ou 3 ans, et **VM Spot**, jusqu'à 90 % moins chères mais interruptibles.

### 🆘 Le support

| **Offre** | **Contenu** |
| --- | --- |
| **Basic** | Gratuit : documentation, forums, support facturation |
| **Standard** | Support technique en heures ouvrées |
| **Enhanced** | Support 24 h/24 et 7 j/7, réponse rapide pour les incidents critiques |
| **Premium** | Interlocuteur technique dédié, accompagnement proactif |

## <RdIcon name="graduation-cap" /> Les certifications Google Cloud

Les certifications Google Cloud valident l'expertise cloud, donnent un avantage sur le marché de l'emploi et comptent pour le statut de partenaire Google Cloud.

| **Niveau** | **Exemples** |
| --- | --- |
| **Fondamental** | Cloud Digital Leader, Generative AI Leader |
| **Associé** | Associate Cloud Engineer, Associate Data Practitioner |
| **Professionnel** | Cloud Architect, Data Engineer, Cloud Security Engineer, Cloud Network Engineer, Machine Learning Engineer, Cloud DevOps Engineer, Cloud Developer |

![Panorama des certifications Google Cloud](../img/gcp-certifications.png)

Pour se préparer : parcours de formation en ligne, laboratoires pratiques et examens d'entraînement, sur [la page des certifications](https://cloud.google.com/learn/certification?hl=fr). Les certifications sont valables **2 ou 3 ans** selon le niveau, puis se renouvellent en repassant un examen.

## <RdIcon name="clipboard-check" /> À retenir

- Google Cloud est né avec **App Engine** en 2008 ; c'est le **troisième fournisseur** cloud mondial.
- Points forts : facturation **à la seconde**, **migration à chaud**, réseau mondial, **données et IA**.
- Une **région** contient plusieurs **zones** ; un réseau **VPC est mondial**.
- **Calcul** : Compute Engine (IaaS), App Engine et Cloud Run (PaaS / serverless), GKE (Kubernetes).
- **Stockage** : Cloud Storage, avec les classes Standard, Nearline, Coldline et Archive.
- **Bases de données** : Cloud SQL, Spanner (relationnel mondial), Firestore (documents), Bigtable (colonnes).
- **Données et IA** : BigQuery, Dataflow, Dataprep, **Vertex AI**, Cloud Vision.
