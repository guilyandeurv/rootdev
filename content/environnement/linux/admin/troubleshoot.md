---
sidebar: auto
date: 2026-12-15
---

# <RdIcon name="bandage" /> Troubleshooting
<ais />

## <RdIcon name="star" /> Les règles d'or du troubleshooting

- **⚖️ Ne pas agir précipitamment** : prendre le temps de comprendre le problème avant d'appliquer une solution.
- **🔍 Séparer les symptômes des causes** : l'erreur visible ne reflète pas toujours la véritable origine du problème.
- **📝 Documenter ses actions** : garder une trace évite les répétitions inutiles et facilite la collaboration.
- **🚨 Prioriser les impacts critiques** : régler d'abord ce qui affecte le plus les utilisateurs ou les services.

## <RdIcon name="compass" /> Méthode générale

### 1️⃣ Observer les symptômes

Identifier les signes visibles du problème : application qui ne répond plus, service arrêté, machine injoignable…

- *Outils* : `journalctl -xe`, `dmesg`, `ping`

### 2️⃣ Collecter des informations

Rassembler les données utiles au diagnostic : état des ressources, configuration, messages d'erreur.

- *Outils* : `top`, `htop`, `df -h`, `free -h`

### 3️⃣ Analyser les causes

Comparer les données recueillies et utiliser des outils d'analyse pour remonter à la cause.

- *Outils* : `ps aux`, `ss -tuln`, `vmstat`

### 4️⃣ Tester

Appliquer **une seule solution à la fois** et vérifier son effet avant de passer à la suivante.

- *Exemple* : `sudo systemctl restart nginx`

### 5️⃣ Valider et documenter

Confirmer que le problème est résolu, puis documenter la résolution :

```text
Problème          : ...
Cause identifiée  : ...
Solution appliquée: ...
Outils utilisés   : ...
```

## <RdIcon name="shapes" /> Catégories de problèmes sous Linux

Les problèmes se répartissent en cinq grandes catégories, même si certains demandent des solutions transversales :

1. **⚙️ Système** : défaillances matérielles, configuration, services
2. **📉 Ressources** : CPU, mémoire, espace disque
3. **🌐 Réseau** : connectivité, DNS, bande passante
4. **💻 Applications** : journaux, dépendances
5. **🔐 Sécurité** : permissions, intrusions

Pour chacune, on retrouve ci-dessous les **problèmes fréquents**, le **diagnostic**, les **outils clés** et quelques **astuces**.

## <RdIcon name="settings-2" /> Problèmes système

Ils affectent le fonctionnement global de la machine : services, matériel, disques.

### ⚡ Problèmes courants

- **Services défaillants** : SSH, Apache ou MySQL qui ne démarrent plus après une mise à jour ou une modification de configuration
- **Erreurs matérielles** : pilotes manquants ou incompatibles, défaillances signalées dans les journaux
- **Modules noyau** : support matériel manquant (RAID, systèmes de fichiers)
- **Système de fichiers** : fichiers corrompus après un incident (coupure, arrêt brutal)

**Symptômes** : services arrêtés, démarrage bloqué, matériel non détecté.

### 🩺 Diagnostic

| Cible | Commande |
| --- | --- |
| Services | `systemctl status <service>` |
| Noyau | `dmesg --level=err,warn` |
| Modules | `lsmod` |
| Disques | `fsck` *(sur une partition démontée)* |

### 🛠️ Outils

- **`journalctl`** : journaux système — `journalctl -u ssh`
- **`dmesg`** : messages du noyau — `dmesg | grep -i usb`
- **`strace`** : appels système d'un processus — `strace -p <PID>`
- **`lshw`** : inventaire matériel — `sudo lshw -short`
- **`smartctl`** : santé des disques — `sudo smartctl -a /dev/sda`

> 💡 **Astuce** : les journaux du noyau (`dmesg`) donnent souvent des indices rapides sur les problèmes matériels.

## <RdIcon name="trending-down" /> Problèmes de ressources

Ils surviennent quand le système est surchargé (CPU, mémoire, disque, I/O).

### ⚡ Problèmes courants

- **Charge CPU élevée** : processus mal optimisés, boucles infinies, attaque DDoS
- **Mémoire saturée** : fuites mémoire, swap insuffisant
- **Espace disque insuffisant** : journaux trop volumineux, dossiers `/tmp` ou `/var/log` pleins
- **I/O disque** : lectures et écritures ralenties

**Symptômes** : lenteur générale, erreurs mémoire, échecs d'écriture.

### 🩺 Diagnostic

- Processus : `top` ou `htop`
- Mémoire : `free -h`
- Disque : `df -h`, `du -sh`
- I/O : `iotop`

### 🛠️ Outils

- **`free`** : mémoire — `free -h`
- **`vmstat`** : performances en temps réel — `vmstat 1`
- **`iotop`** : I/O par processus — `sudo iotop -o`
- **`atop`** : supervision avancée — `atop -d` (statistiques disque)

> 💡 **Astuce** : un swap bien dimensionné évite les saturations mémoire brutales. Voir aussi la page [Gérer les performances](./performances).

## <RdIcon name="network" /> Problèmes réseau

Ils peuvent rendre les services inaccessibles. Il faut diagnostiquer précisément la connectivité, le DNS, le pare-feu et l'adressage IP.

### ⚡ Problèmes courants

- **Perte de connectivité** : SSH ou ping impossibles, interface mal configurée
- **DNS** : résolution des noms de domaine impossible
- **Ports** : flux bloqués par un pare-feu
- **Adressage IP** : conflits d'adresses statiques

**Symptômes** : pertes de paquets, latence, « connexion refusée ».

### 🩺 Diagnostic

- Connectivité : `ping`
- Routage : `traceroute`
- Ports en écoute : `ss -tuln`
- Trafic : `tcpdump`
- DNS : `dig`, `nslookup`

### 🛠️ Outils

- **`ping`** : test de connexion — `ping google.com`
- **`traceroute`** : localiser le point de blocage — `traceroute google.com`
- **`tcpdump`** : capture réseau — `sudo tcpdump -i eth0`
- **`dig`** : interrogation DNS — `dig google.com`
- **`netcat`** : test d'un port — `nc -zv 192.168.1.1 80`
- **`nmap`** : scan réseau — `nmap -p 80,443 192.168.1.1`

> 💡 **Astuce** : remonter les couches dans l'ordre. Si `ping 8.8.8.8` fonctionne mais pas `ping google.com`, le problème vient du **DNS**, pas du réseau.

## <RdIcon name="app-window" /> Problèmes applicatifs

Les applications peuvent souffrir d'erreurs de configuration ou de dépendances manquantes.

### ⚡ Problèmes courants

- **Plantages** : crashs avec erreurs, incompatibilités de bibliothèques
- **Configuration** : fichiers manquants ou mal configurés
- **Dépendances** : bibliothèques absentes
- **Journaux** : conflits de ports, erreurs d'accès

**Symptômes** : crashs, lenteur, fonctionnalités limitées.

### 🩺 Diagnostic

- Journaux : `/var/log/<application>/` ou `/var/log/<application>.log`
- Dépendances : `ldd`
- Fichiers ouverts : `lsof`

### 🛠️ Outils

- **`journalctl`** : journaux d'un service — `journalctl -u apache2`
- **`lsof`** : fichiers et ports ouverts — `lsof -p <PID>`, `sudo lsof -i :80`
- **`ps aux`** : processus — `ps aux | grep apache`
- **`ldd`** : bibliothèques requises — `ldd /bin/bash`
- **`strace`** : appels système — `strace -p <PID>`

## <RdIcon name="shield-alert" /> Problèmes de sécurité

Permissions incorrectes, accès non autorisés, pare-feu mal configuré : autant de problèmes qui exposent le système.

### ⚡ Problèmes courants

- **Permissions incorrectes** : droits de fichiers inadaptés, services bloqués par manque de droits
- **Accès non autorisés** : connexions SSH suspectes, tentatives de brute-force
- **Pare-feu** : blocage de ports essentiels (SSH, HTTP)
- **Mises à jour** : failles non corrigées

**Symptômes** : services bloqués, erreurs dans les journaux, accès réseau limité.

### 🩺 Diagnostic

- Journaux d'authentification : `/var/log/auth.log`
- Pare-feu : `sudo iptables -L`, `sudo ufw status`
- Permissions : `ls -l`
- Connexions : `fail2ban`, `journalctl`

### 🛠️ Outils

- **`chmod`** / **`chown`** : gestion des permissions — `chmod 644 fichier.txt`
- **`fail2ban`** : protection contre le brute-force (SSH notamment)
- **`ufw`** : pare-feu simplifié — `sudo ufw allow 22/tcp`
- **`auditd`** : audit système — `sudo auditctl -w /etc/passwd -p wa`
- **`nmap`** : vérifier ce qui est exposé — `sudo nmap -sT -O 192.168.1.1`

## <RdIcon name="scroll-text" /> Focus sur les logs

### ❔ Qu'est-ce qu'un log ?

Un **log** (journal) est un fichier qui enregistre chronologiquement les événements du système ou d'une application. C'est la première source d'information lors d'un diagnostic.

### ❓ Pourquoi sont-ils importants ?

- **🔍 Diagnostic** : identifier rapidement les erreurs et dysfonctionnements
- **🔒 Sécurité** : détecter les activités suspectes
- **📊 Audit** : assurer la traçabilité pour la conformité et les analyses

### 📰 Principaux journaux

**Système** (`/var/log/`) :

- `/var/log/syslog` : messages système *(`/var/log/messages` sur Red Hat)*
- `/var/log/auth.log` : authentification *(`/var/log/secure` sur Red Hat)*
- `/var/log/dmesg` : noyau

**Applications** (sous-répertoires de `/var/log/`) :

- `/var/log/apache2/` : Apache
- `/var/log/mysql/` : MySQL

### 💡 Commandes utiles

```bash
tail -f /var/log/syslog               # suivre un journal en direct
grep -i 'error' /var/log/syslog       # rechercher un motif
journalctl --since "2025-01-01"       # filtrer par date
journalctl -p err -b                  # erreurs depuis le dernier démarrage
journalctl -u ssh -f                  # suivre les logs d'un service
```

### ✅ Bonnes pratiques

- **🛡️ Sécurité** : restreindre l'accès aux journaux
- **🔔 Alertes** : configurer des notifications sur les événements critiques
- **📦 Archivage** : conserver les journaux selon les besoins (rotation avec `logrotate`)
- **📝 Documentation** : noter les incidents majeurs

## <RdIcon name="lightbulb" /> Conseils généraux

1. **🤖 Automatiser les tâches répétitives** : scripts ou outils d'automatisation pour les diagnostics courants.
2. **💾 Sauvegarder les journaux** avant toute modification majeure, pour garder une référence.
3. **⌨️ Connaître les raccourcis des outils** :
    - `htop` : `F9` pour tuer un processus directement
    - `tail -f` : suivre les journaux en temps réel
4. **🧩 Rester méthodique** : suivre une démarche structurée pour ne rien oublier.
5. **📚 Capitaliser sur l'expérience** : tenir une base de connaissances des problèmes rencontrés et des solutions appliquées.

## <RdIcon name="clipboard-check" /> À retenir

- **Méthode** : observer → collecter → analyser → tester → valider (et documenter).
- **Commandes clés par catégorie** :
    - Système : `journalctl`, `dmesg`, `strace`, `lshw`, `smartctl`
    - Ressources : `top`, `htop`, `free`, `vmstat`, `iotop`, `atop`
    - Réseau : `ping`, `traceroute`, `tcpdump`, `dig`, `nc`, `nmap`
    - Applications : `journalctl`, `lsof`, `ps`, `ldd`, `strace`
    - Sécurité : `chmod`, `chown`, `fail2ban`, `ufw`, `auditd`, `nmap`
    - Logs : `tail`, `grep`, `journalctl`
- **Bonnes pratiques** : séparer symptômes et causes, une modification à la fois, prioriser les impacts critiques, documenter.
