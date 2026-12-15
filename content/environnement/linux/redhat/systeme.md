---
sidebar: auto
date: 2026-12-15
---

# <RdIcon name="settings" /> Système et services
<ais />

## <RdIcon name="cog" /> systemd

**systemd** est le premier processus lancé par le noyau (**PID 1**). Il démarre le système, gère les services, les montages, les tâches planifiées et les journaux.

### 🧩 Les units

Tout ce que gère systemd est une **unit**, décrite par un fichier texte :

| Type | Rôle | Exemple |
| --- | --- | --- |
| `.service` | Un service (démon ou tâche ponctuelle) | `sshd.service` |
| `.socket` | Un socket qui démarre un service à la première connexion | `cockpit.socket` |
| `.target` | Un groupe d'units, équivalent des anciens *runlevels* | `multi-user.target` |
| `.timer` | Une planification, alternative à cron | `dnf-makecache.timer` |
| `.mount` / `.automount` | Un point de montage | `home.mount` |
| `.path` | Une surveillance de fichier | `cups.path` |
| `.slice` | Un groupe de ressources (cgroups) | `user.slice` |

Les fichiers d'units viennent de deux endroits :

| Emplacement | Contenu | Priorité |
| --- | --- | --- |
| `/usr/lib/systemd/system/` | Units fournies par les paquets : **ne jamais modifier** | Basse |
| `/etc/systemd/system/` | Units et surcharges de l'administrateur | **Haute** |

### 🎛️ `systemctl`

```bash
systemctl status sshd            # état, PID, dernières lignes de journal
systemctl start | stop | restart sshd
systemctl reload sshd            # relire la configuration sans couper les connexions
systemctl enable --now httpd     # activer au démarrage ET démarrer tout de suite
systemctl disable --now httpd
systemctl is-active httpd ; systemctl is-enabled httpd
systemctl mask httpd             # interdire tout démarrage (lien vers /dev/null)
systemctl unmask httpd

systemctl list-units --type=service --state=failed   # services en échec
systemctl list-unit-files --type=service             # activés ou non
systemctl cat sshd                                   # contenu de l'unit et de ses surcharges
systemctl list-dependencies multi-user.target
systemctl daemon-reload          # après toute modification d'un fichier d'unit
```

### 🎯 Les targets

| Target | Équivalent runlevel | État du système |
| --- | --- | --- |
| `poweroff.target` | 0 | Arrêt |
| `rescue.target` | 1 | Mode secours : root seul, systèmes de fichiers montés, pas de réseau |
| `multi-user.target` | 3 | Serveur multi-utilisateur, sans interface graphique |
| `graphical.target` | 5 | Avec interface graphique |
| `reboot.target` | 6 | Redémarrage |
| `emergency.target` | — | Urgence : shell root, `/` monté en lecture seule, rien d'autre |

```bash
systemctl get-default
systemctl set-default multi-user.target   # cible par défaut au démarrage
systemctl isolate rescue.target           # basculer immédiatement
```

### ✍️ Écrire un service

```ini
# /etc/systemd/system/monapp.service
[Unit]
Description=Mon application
After=network-online.target
Wants=network-online.target

[Service]
Type=simple
User=monapp
ExecStart=/opt/monapp/bin/monapp --config /etc/monapp.conf
Restart=on-failure
RestartSec=5

[Install]
WantedBy=multi-user.target
```

```bash
systemctl daemon-reload
systemctl enable --now monapp
```

- **`[Unit]`** : description et dépendances (`After=` règle l'ordre, `Wants=` / `Requires=` le besoin).
- **`[Service]`** : comment lancer et relancer le processus.
- **`[Install]`** : à quelle target le rattacher avec `enable`.

### 🩹 Les drop-ins : surcharger sans modifier

Pour modifier une unit fournie par un paquet, on ne touche pas au fichier d'origine : on crée une **surcharge** (*drop-in*), qui survit aux mises à jour.

```bash
systemctl edit httpd
```

Cette commande ouvre un éditeur et enregistre `/etc/systemd/system/httpd.service.d/override.conf`, puis recharge systemd :

```ini
[Service]
Restart=always
LimitNOFILE=65536
```

Pour **remplacer** une directive qui accepte plusieurs valeurs (comme `ExecStart=`), on la vide d'abord :

```ini
[Service]
ExecStart=
ExecStart=/usr/sbin/httpd -DFOREGROUND -f /etc/httpd/conf/custom.conf
```

`systemctl edit --full httpd` copie l'unit complète dans `/etc/systemd/system/` (à éviter : elle ne suivra plus les mises à jour). `systemd-delta` liste toutes les surcharges du système.

## <RdIcon name="scroll-text" /> Les journaux

Deux systèmes cohabitent sur RHEL :

- **journald** (`systemd-journald`) collecte tout : noyau, services, sorties standard, en format binaire indexé ;
- **rsyslog** reçoit une copie et écrit les fichiers texte classiques de `/var/log/` (`messages`, `secure`, `cron`, `maillog`).

### 🔎 `journalctl`

```bash
journalctl -u sshd                 # journal d'un service
journalctl -u sshd -f              # en continu (comme tail -f)
journalctl -b                      # depuis le dernier démarrage
journalctl -b -1                   # démarrage précédent (journal persistant requis)
journalctl -p err                  # priorité err et plus grave
journalctl --since "2026-12-15 08:00" --until "1 hour ago"
journalctl -k                      # messages du noyau (comme dmesg)
journalctl _PID=1234               # par champ
journalctl _UID=1000 -o verbose    # tous les champs
journalctl -xe                     # fin du journal avec explications
journalctl --list-boots
```

| Priorité | Valeur |
| --- | --- |
| `emerg` | 0 |
| `alert` | 1 |
| `crit` | 2 |
| `err` | 3 |
| `warning` | 4 |
| `notice` | 5 |
| `info` | 6 |
| `debug` | 7 |

### 💾 Le journal persistant

Sur RHEL 9, le journal est stocké par défaut dans **`/run/log/journal/`**, en mémoire : **il est perdu au redémarrage** (`Storage=auto` et `/var/log/journal` absent).

Pour le conserver :

```bash
mkdir -p /etc/systemd/journald.conf.d
cat > /etc/systemd/journald.conf.d/persistant.conf <<'EOF'
[Journal]
Storage=persistent
SystemMaxUse=1G
EOF
systemctl restart systemd-journald
```

```bash
journalctl --disk-usage
journalctl --vacuum-size=500M      # réduire à 500 Mo
journalctl --vacuum-time=30d       # supprimer ce qui a plus de 30 jours
```

### 📜 rsyslog

Les règles de `/etc/rsyslog.conf` et `/etc/rsyslog.d/*.conf` associent un **sélecteur** (`origine.priorité`) à une **destination** :

```text
# /etc/rsyslog.conf (extrait)
*.info;mail.none;authpriv.none;cron.none    /var/log/messages
authpriv.*                                  /var/log/secure
cron.*                                      /var/log/cron
```

Envoyer tous les journaux à un serveur central (TCP, port 514) :

```text
# /etc/rsyslog.d/90-central.conf
*.* @@logs.example.com:514
```

Un seul `@` envoie en UDP, deux `@@` en TCP. On recharge avec `systemctl restart rsyslog`, et on teste avec `logger -p user.warning "test"`.

### 🔄 logrotate

**logrotate** archive et supprime les anciens journaux texte. Il est lancé chaque jour par `logrotate.timer`.

```text
# /etc/logrotate.d/monapp
/var/log/monapp/*.log {
    daily
    rotate 14
    compress
    delaycompress
    missingok
    notifempty
    create 0640 monapp monapp
    postrotate
        systemctl reload monapp > /dev/null 2>&1 || true
    endscript
}
```

```bash
logrotate -d /etc/logrotate.d/monapp    # simulation
logrotate -f /etc/logrotate.d/monapp    # forcer une rotation
```

## <RdIcon name="power" /> Le démarrage

### 🥾 Les étapes

1. Le **firmware** (UEFI ou BIOS) trouve le chargeur de démarrage.
2. **GRUB2** affiche le menu et charge le **noyau** et l'**initramfs**.
3. L'**initramfs** (généré par `dracut`) charge les pilotes nécessaires et monte la racine sur `/sysroot`.
4. **systemd** prend la main et atteint la target par défaut.

### 🧰 GRUB2 et `grubby`

RHEL utilise la spécification **BootLoaderSpec** : chaque noyau a son fichier dans `/boot/loader/entries/`. On ne modifie pas `grub.cfg` à la main ; on utilise **`grubby`** :

```bash
grubby --default-kernel
grubby --info=ALL
grubby --update-kernel=ALL --args="console=ttyS0"      # ajouter un paramètre à tous les noyaux
grubby --update-kernel=ALL --remove-args="rhgb quiet"  # en retirer
grubby --set-default /boot/vmlinuz-5.14.0-503.el9.x86_64
```

Les réglages du menu (délai, terminal) sont dans `/etc/default/grub`. Après modification, on régénère :

```bash
grub2-mkconfig -o /boot/grub2/grub.cfg
```

> 📖 ***Bon à savoir*** 
>
> Depuis RHEL 9, ce même chemin `/boot/grub2/grub.cfg` sert en BIOS **et** en UEFI : le fichier de la partition EFI ne fait que le charger.

Si l'initramfs est corrompu, ou après l'ajout d'un pilote : `dracut -f` (noyau courant) ou `dracut -f --regenerate-all`.

### 🚑 Mode rescue et mode emergency

Au menu GRUB, on sélectionne une entrée, on appuie sur **`e`**, on ajoute à la ligne qui commence par `linux` :

- `systemd.unit=rescue.target` : mode secours (mot de passe root demandé) ;
- `systemd.unit=emergency.target` : mode urgence, `/` en lecture seule (`mount -o remount,rw /` pour corriger).

On valide avec **`Ctrl+x`**. Le cas typique : une ligne erronée dans `/etc/fstab` bloque le démarrage en mode emergency.

### 🔑 Réinitialiser le mot de passe root

Si le mot de passe root est perdu, on interrompt le démarrage **dans l'initramfs**, avant que la racine soit montée normalement :

1. Au menu GRUB, **`e`** sur l'entrée du noyau.
2. À la fin de la ligne `linux`, ajouter **`rd.break`**, puis **`Ctrl+x`**.
3. Dans le shell de l'initramfs :

```bash
mount -o remount,rw /sysroot     # la racine réelle est montée en lecture seule
chroot /sysroot
passwd root
touch /.autorelabel              # indispensable avec SELinux
exit
exit
```

> ⚠️ **Attention :** sans `touch /.autorelabel`, le nouveau `/etc/shadow` n'a pas le bon **contexte SELinux** et plus personne ne peut se connecter. Le réétiquetage complet au démarrage suivant peut prendre plusieurs minutes.

Sur une VM ou un système chiffré, on peut aussi démarrer sur le **média d'installation** en mode *Troubleshooting → Rescue*, qui monte le système sous `/mnt/sysroot`.

> 💡 Cette procédure montre qu'un accès physique (ou à la console) donne le contrôle de la machine. On protège GRUB par un mot de passe (`grub2-setpassword`) et on chiffre les disques (voir [LUKS](./stockage)).

## <RdIcon name="calendar-clock" /> La planification

### ⏰ cron

Le fonctionnement de cron est détaillé dans [Gestion des programmes](/environnement/linux/intro/gestion-programmes). Sur RHEL, le service s'appelle **`crond`**, et on ajoute de préférence les tâches système dans `/etc/cron.d/` :

```text
# /etc/cron.d/purge
# min heure jour mois jour_semaine utilisateur commande
30 2 * * * root /usr/local/bin/purge.sh
```

### 1️⃣ `at` : une exécution unique

```bash
dnf install at && systemctl enable --now atd
echo "systemctl restart httpd" | at 23:00
at now + 30 minutes            # puis saisir les commandes, terminer par Ctrl+d
atq                            # file d'attente
atrm 3                         # supprimer la tâche 3
```

### ⏲️ Les timers systemd

Un **timer** déclenche un service. Avantages sur cron : journal dans `journalctl`, dépendances, rattrapage des exécutions manquées (`Persistent=true`), délai aléatoire pour étaler la charge.

```ini
# /etc/systemd/system/sauvegarde.service
[Unit]
Description=Sauvegarde quotidienne

[Service]
Type=oneshot
ExecStart=/usr/local/bin/sauvegarde.sh
```

```ini
# /etc/systemd/system/sauvegarde.timer
[Unit]
Description=Lance la sauvegarde chaque nuit

[Timer]
OnCalendar=*-*-* 02:00:00
Persistent=true
RandomizedDelaySec=15min

[Install]
WantedBy=timers.target
```

```bash
systemctl daemon-reload
systemctl enable --now sauvegarde.timer      # on active le timer, pas le service
systemctl list-timers
systemd-analyze calendar "Mon..Fri 08:00"    # vérifier une expression
```

| Expression `OnCalendar=` | Signification |
| --- | --- |
| `hourly`, `daily`, `weekly` | Raccourcis |
| `*-*-* 02:00:00` | Chaque jour à 2 h |
| `Mon..Fri 08:00` | Du lundi au vendredi à 8 h |
| `*-*-01 00:00:00` | Le 1er de chaque mois |
| `*:0/15` | Toutes les 15 minutes |

`OnBootSec=10min` et `OnUnitActiveSec=1h` planifient relativement au démarrage ou à la dernière exécution.

## <RdIcon name="cpu" /> Processus et réglages

Les processus, `ps` et `top` sont présentés dans [Gestion des programmes](/environnement/linux/intro/gestion-programmes), et `nice` / `renice` dans [Gérer les performances](/environnement/linux/admin/performances).

### 📡 Les signaux

| Signal | Numéro | Effet |
| --- | --- | --- |
| `SIGHUP` | 1 | Souvent : relire la configuration |
| `SIGINT` | 2 | Interruption (`Ctrl+c`) |
| `SIGKILL` | 9 | Arrêt immédiat, **impossible à intercepter** |
| `SIGTERM` | 15 | Arrêt propre (défaut de `kill`) |
| `SIGCONT` | 18 | Reprendre |
| `SIGSTOP` | 19 | Suspendre, impossible à intercepter |
| `SIGTSTP` | 20 | Suspendre (`Ctrl+z`) |

```bash
kill -l                     # liste des signaux
kill 1234                   # SIGTERM
kill -9 1234                # en dernier recours
pkill -u bob                # tous les processus de bob
pkill -HUP rsyslogd
killall httpd
systemctl kill --signal=SIGHUP monapp   # signal à tous les processus d'un service
```

### ⚙️ `tuned`

**tuned** applique des **profils** de réglages du noyau (ordonnanceur, énergie, disques, réseau) selon l'usage de la machine. Il est installé et actif par défaut sur RHEL.

```bash
tuned-adm active
tuned-adm list
tuned-adm recommend
tuned-adm profile virtual-host
```

| Profil | Usage |
| --- | --- |
| `balanced` | Compromis performances / énergie |
| `throughput-performance` | Serveur : débit maximal |
| `latency-performance` | Faible latence |
| `virtual-host` | **Hôte KVM** |
| `virtual-guest` | Machine virtuelle |
| `powersave` | Économie d'énergie |

## <RdIcon name="clipboard-check" /> À retenir

- systemd gère tout sous forme d'**units** ; les fichiers des paquets sont dans `/usr/lib/systemd/system`, ceux de l'admin dans `/etc/systemd/system`.
- `systemctl enable --now`, `systemctl edit` (drop-in), `systemctl daemon-reload` après modification.
- Le journal est **volatile** par défaut sur RHEL 9 : `Storage=persistent` pour le garder.
- `grubby` modifie les paramètres du noyau ; `rd.break` + `chroot /sysroot` + `passwd` + **`touch /.autorelabel`** réinitialise le mot de passe root.
- Les **timers systemd** remplacent avantageusement cron ; `at` sert aux exécutions uniques.
- `tuned-adm profile virtual-host` sur un hôte KVM.
