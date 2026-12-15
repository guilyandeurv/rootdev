---
sidebar: auto
date: 2026-12-15
---

# <RdIcon name="save" /> Sauvegarde et restauration
<ais />

## <RdIcon name="shield-check" /> Pourquoi sauvegarder ?

La sauvegarde des données est essentielle dans l'administration d'un système Linux. Elle garantit la **sécurité** et l'**intégrité** des données, protège les informations sensibles et assure la **continuité des activités** de l'organisation.

### ⚠️ Les risques de perte de données

- **Défaillance matérielle** : panne de disque ou de serveur, souvent sans avertissement
- **Erreur humaine** : suppression accidentelle, modification non intentionnelle
- **Cyberattaque** : rançongiciel (*ransomware*) ou autre menace qui chiffre ou détruit les données
- **Catastrophe naturelle** : inondation, incendie touchant l'infrastructure

### ✅ Les bénéfices d'une stratégie de sauvegarde

- **Protection des données** : récupération rapide et sûre
- **Continuité des opérations** : temps d'arrêt réduit au minimum
- **Conformité légale** : respect des obligations de conservation des données
- **Sérénité** : les équipes peuvent se concentrer sur leurs tâches principales

## <RdIcon name="copy" /> Les types de sauvegardes

### 📦 Sauvegarde complète

Copie **intégrale** de toutes les données sélectionnées.

- **Avantages** : restauration simple et rapide (une seule sauvegarde à restaurer), gestion facile
- **Inconvénients** : longue et volumineuse, donc impossible à faire très souvent

### ➕ Sauvegarde incrémentielle

Copie uniquement ce qui a changé **depuis la dernière sauvegarde, quelle qu'elle soit**.

- **Avantages** : rapide et économe, permet des sauvegardes fréquentes
- **Inconvénients** : restauration plus complexe (il faut la complète **et toutes** les incrémentielles suivantes) ; si un maillon de la chaîne est corrompu, la suite est inutilisable

### 📊 Sauvegarde différentielle

Copie ce qui a changé **depuis la dernière sauvegarde complète**.

- **Avantages** : restauration simple avec **deux** sauvegardes seulement (la complète + la dernière différentielle), moins de risque d'échec
- **Inconvénients** : chaque différentielle grossit jusqu'à la complète suivante, et prend donc de plus en plus de temps

> 📖 ***Exemple : complète le dimanche, puis une sauvegarde chaque jour***
>
> - **Incrémentielle** : le mardi ne contient que les changements depuis lundi. Pour restaurer jeudi : dimanche + lundi + mardi + mercredi + jeudi.
> - **Différentielle** : le mardi contient tous les changements depuis dimanche. Pour restaurer jeudi : dimanche + jeudi.

## <RdIcon name="wrench" /> Les outils de sauvegarde sous Linux

| Outil | Description | Points forts |
| --- | --- | --- |
| **`rsync`** | Synchronisation de fichiers en local ou à distance, avec compression et passage par SSH | Ne copie que les différences ; facile à automatiser avec `cron` |
| **`tar`** | Création d'archives (éventuellement compressées) de fichiers et répertoires | Natif, simple ; conserve l'arborescence et les permissions |
| **Bacula** | Solution complète de sauvegarde pour parc de serveurs, avec interface web | Gestion centralisée, sauvegardes locales et distantes, adapté aux réseaux complexes |
| **Duplicity** | Sauvegardes **chiffrées** et incrémentielles vers FTP, SSH ou le cloud | Économe en espace, sécurité renforcée |
| **Clonezilla** | Clonage complet de disques et partitions | Reprise après sinistre, déploiement de plusieurs machines |

### 🗃️ Exemples avec `tar`

```bash
# Créer une archive compressée (c = créer, z = gzip, v = verbeux, f = fichier)
tar -czvf sauvegarde-$(date +%F).tar.gz /home/user/documents

# Lister le contenu d'une archive sans l'extraire
tar -tzvf sauvegarde-2025-04-18.tar.gz

# Extraire (x) dans un répertoire donné
tar -xzvf sauvegarde-2025-04-18.tar.gz -C /tmp/restauration
```

### 🚀 Exemples avec `rsync`

```bash
# Sauvegarde locale
rsync -av /home/user/documents/ /backup/documents/

# Sauvegarde vers un serveur distant, via SSH, avec compression (-z)
rsync -avz -e ssh /home/user/documents/ user@serveur:/backup/documents/
```

::: info 🔍 Le `/` final compte
Avec `rsync`, `documents/` (avec slash) copie le **contenu** du dossier, alors que `documents` (sans slash) copie le **dossier lui-même** dans la destination.

L'option `--delete` supprime de la destination les fichiers qui n'existent plus dans la source : pratique pour un miroir exact, mais une suppression accidentelle dans la source sera alors répercutée sur la sauvegarde.
:::

## <RdIcon name="calendar-clock" /> Mettre en place une stratégie de sauvegarde

### 📅 Fréquence

La fréquence dépend de la criticité et du volume des données :

- **Quotidienne** : données souvent modifiées (bases de données, serveurs de fichiers)
- **Hebdomadaire ou mensuelle** : données qui évoluent peu
- **En temps réel** (réplication) : applications critiques

### 📀 Supports de stockage

| Support | Caractéristiques |
| --- | --- |
| **Disque dur externe** | Simple, mais vulnérable aux dommages et au vol |
| **NAS** | Stockage centralisé sur le réseau |
| **Cloud** | Flexible et hors site ; nécessite un chiffrement |
| **Bande magnétique** | Fiable et économique pour l'archivage long terme |

> 💡 ***La règle 3-2-1*** : garder **3** copies des données, sur **2** supports différents, dont **1** hors site. Une copie hors ligne ou immuable protège en plus contre les rançongiciels, qui ciblent aussi les sauvegardes accessibles en réseau.

### 🗓️ Planification et automatisation

- **Automatiser** les sauvegardes avec `cron`.
- **Tester** régulièrement l'intégrité des sauvegardes.
- **Documenter** les procédures pour que toute l'équipe puisse les appliquer.

📟 **Exemple** : sauvegarde tous les jours à 2 h du matin, avec `sudo crontab -e` :

```bash
# min heure jour mois jour_semaine  commande
0 2 * * * rsync -a /home/user/documents/ /backup/documents/ >> /var/log/backup.log 2>&1
```

## <RdIcon name="rotate-ccw" /> Restaurer les données

Restaurer vite et sûrement est le but même de la sauvegarde : une sauvegarde qu'on ne sait pas restaurer ne sert à rien.

### 🔄 Processus de restauration

1. **Évaluer le besoin** : quels fichiers restaurer, et à partir de quel type de sauvegarde.
2. **Choisir l'outil** : celui qui a servi à la sauvegarde (`rsync`, `tar`…).
3. **Restaurer**, selon le type :
    - **Complète** : restaurer la dernière sauvegarde complète
    - **Incrémentielle** : la complète, puis **toutes** les incrémentielles dans l'ordre chronologique
    - **Différentielle** : la complète, puis la **dernière** différentielle
4. **Vérifier** l'intégrité et l'utilisabilité des fichiers restaurés.

### 🧰 Outils de restauration

- **`tar`** : extraction avec `tar -xvf`
- **`rsync`** : copie depuis la sauvegarde vers l'emplacement d'origine
- **Bacula** : interface graphique ou ligne de commande (`bconsole`)
- **Duplicity** : restauration et déchiffrement des fichiers

### 🧪 Tester les restaurations

Des tests réguliers permettent de :

- **Détecter les problèmes** tôt (sauvegarde incomplète, corrompue, illisible)
- **Valider** le processus de bout en bout
- **Former** l'équipe aux situations d'urgence

## <RdIcon name="flask-conical" /> Cas pratique : sauvegarde et restauration avec `rsync`

**Objectif** : créer une sauvegarde d'un répertoire, la mettre à jour de façon incrémentielle, puis restaurer un fichier supprimé.

### 1️⃣ Préparer les répertoires

```bash
mkdir -p /home/user/documents
echo "Document important" > /home/user/documents/file1.txt
echo "Document secondaire" > /home/user/documents/file2.txt

sudo mkdir -p /backup/documents
sudo chown $USER: /backup/documents
```

### 2️⃣ Sauvegarde initiale

```bash
rsync -av --progress /home/user/documents/ /backup/documents/
```

- `-a` : mode archive (récursif, conserve permissions, dates, propriétaires et liens)
- `-v` : mode verbeux
- `--progress` : affiche la progression

Vérification :

```bash
ls -l /backup/documents
```

### 3️⃣ Sauvegarde incrémentielle

```bash
echo "Nouveau document" > /home/user/documents/file3.txt
rsync -av --progress /home/user/documents/ /backup/documents/
```

Seul `file3.txt` est transféré : `rsync` ne copie que ce qui a changé.

### 4️⃣ Restauration

```bash
# Simuler une perte
rm /home/user/documents/file1.txt

# Restaurer depuis la sauvegarde
rsync -av /backup/documents/ /home/user/documents/

# Vérifier
ls -l /home/user/documents
cat /home/user/documents/file1.txt
```

## <RdIcon name="clipboard-check" /> À retenir

- **Risques** : défaillance matérielle, erreur humaine, cyberattaque, catastrophe naturelle.
- **Types** : complète, incrémentielle (depuis la dernière sauvegarde), différentielle (depuis la dernière complète).
- **Outils** : `rsync`, `tar`, Bacula, Duplicity, Clonezilla.
- **Commandes clés** : `rsync -av source/ destination/`, `tar -czvf archive.tar.gz source`, `tar -xzvf archive.tar.gz`, `cron` pour automatiser.
- **Stratégie** : fréquence adaptée aux données, supports diversifiés (règle 3-2-1), automatisation, documentation.
- **Restauration** : savoir restaurer selon le type de sauvegarde, et **tester régulièrement**.
