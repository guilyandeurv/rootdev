---
sidebar: auto
date: 2026-12-15
---

# <RdIcon name="brand-podman" /> Conteneurs avec Podman
<ais />

> 📖 ***Rappel*** 
>
> La différence entre machine virtuelle et conteneur, et les mécanismes d'isolation du noyau (namespaces, cgroups), sont présentés dans le cours [LXC](/environnement/linux/virtualisation/lxc). LXC exécute des **systèmes** complets ; Podman exécute des **applications**, au format des conteneurs **OCI** (le même que Docker).

## <RdIcon name="compass" /> Podman et ses outils

Sur RHEL, Docker n'est pas fourni : Red Hat propose **Podman** et deux outils complémentaires.

| Outil | Rôle |
| --- | --- |
| **Podman** | Exécuter et gérer des conteneurs et des **pods** (ligne de commande compatible avec `docker`) |
| **Buildah** | Construire des images |
| **Skopeo** | Inspecter, copier et synchroniser des images entre registres, **sans les télécharger** localement |

```bash
dnf install container-tools     # podman, buildah, skopeo et leurs dépendances
```

### 🆚 Podman et Docker

| | Docker | Podman |
| --- | --- | --- |
| Architecture | Un **démon** (`dockerd`) en root, par lequel tout passe | **Sans démon** : chaque conteneur est un processus enfant de la commande |
| Sans root | Possible, mais ajouté après coup | **Natif** et recommandé |
| Intégration systemd | Limitée | **Quadlet** : un conteneur devient un service systemd |
| Pods | Non (Compose) | Oui, comme dans **Kubernetes** |
| Commandes | `docker run …` | `podman run …` (mêmes options) |

L'absence de démon root réduit la surface d'attaque : un conteneur compromis n'obtient que les droits de l'utilisateur qui l'a lancé.

## <RdIcon name="user" /> Podman sans root

### 🚀 Lancer un conteneur

```bash
podman run -d --name web -p 8080:8080 registry.access.redhat.com/ubi9/httpd-24
podman ps                          # conteneurs en marche (-a : tous)
podman logs -f web
podman exec -it web /bin/bash      # shell dans le conteneur
podman stop web && podman rm web
podman run --rm -it registry.access.redhat.com/ubi9/ubi bash   # jetable
```

Un utilisateur **sans privilèges** lance ses conteneurs sans `sudo`. Chaque utilisateur a ses **propres** images et conteneurs (dans `~/.local/share/containers/`).

### 🪪 Les UID décalés

Dans le conteneur, le processus peut être `root` (UID 0) ; sur l'hôte, il correspond à l'UID de l'utilisateur, ou à un UID **sans privilèges** pris dans la plage de `/etc/subuid`.

```bash
grep alice /etc/subuid           # alice:100000:65536 → UID 100000 à 165535 réservés à alice
podman unshare cat /proc/self/uid_map
podman top web user huser        # utilisateur dans le conteneur / sur l'hôte
```

Conséquences d'un conteneur sans root :

- il ne peut pas publier un port **inférieur à 1024** (sauf réglage `net.ipv4.ip_unprivileged_port_start`) ;
- les fichiers qu'il crée dans un volume appartiennent à des UID décalés (`podman unshare chown` pour les gérer).

### 💾 Volumes et SELinux

```bash
mkdir -p ~/web/html && echo "Bonjour" > ~/web/html/index.html
podman run -d --name web -p 8080:8080 \
  -v ~/web/html:/var/www/html:Z \
  registry.access.redhat.com/ubi9/httpd-24
curl http://localhost:8080
```

| Suffixe | Effet sur le contexte SELinux du dossier monté |
| --- | --- |
| `:Z` | Étiquette **privée** : réservé à ce conteneur |
| `:z` | Étiquette **partagée** entre plusieurs conteneurs |

> ⚠️ **Attention :** sans `:Z` ou `:z`, SELinux empêche le conteneur de lire le dossier (refus AVC). On n'utilise **jamais** ces options sur un dossier système comme `/home` ou `/etc` : elles changeraient son contexte.

Les **volumes nommés** sont gérés par Podman : `podman volume create donnees`, puis `-v donnees:/var/lib/pgsql/data`.

## <RdIcon name="images" /> Images et registres

### 🗃️ Les images

```bash
podman search httpd
podman pull registry.access.redhat.com/ubi9/ubi-minimal
podman images
podman inspect ubi9/ubi-minimal
podman rmi ubi9/ubi-minimal
podman image prune               # images inutilisées
```

Les **UBI** (*Universal Base Images*) sont les images de base de Red Hat : construites à partir de RHEL, **librement redistribuables**, et supportées lorsqu'elles tournent sur RHEL ou OpenShift.

| Image | Contenu |
| --- | --- |
| `ubi9/ubi` | Base complète, avec `dnf` |
| `ubi9/ubi-minimal` | Base réduite, avec `microdnf` |
| `ubi9/ubi-micro` | Le strict minimum, sans gestionnaire de paquets |
| `ubi9/ubi-init` | Avec systemd, pour plusieurs services |

### 🏛️ Les registres

```bash
podman login registry.redhat.io          # registre authentifié de Red Hat (compte du portail client)
podman login registry.example.com
```

Les registres autorisés et l'ordre de recherche des noms **courts** sont dans **`/etc/containers/registries.conf`** :

```toml
unqualified-search-registries = ["registry.access.redhat.com", "registry.redhat.io", "docker.io"]
```

> 💡 On utilise de préférence des **noms complets** (`registry.access.redhat.com/ubi9/ubi`) : un nom court peut être résolu vers un registre inattendu et récupérer une image malveillante portant le même nom.

### 🏗️ Construire une image

```text
# Containerfile
FROM registry.access.redhat.com/ubi9/ubi-minimal
RUN microdnf install -y python3 && microdnf clean all
WORKDIR /app
COPY app.py .
USER 1001
EXPOSE 8000
CMD ["python3", "app.py"]
```

```bash
podman build -t registry.example.com/equipe/app:1.0 .
podman run -d -p 8000:8000 registry.example.com/equipe/app:1.0
podman push registry.example.com/equipe/app:1.0
```

## <RdIcon name="cog" /> Quadlet : des conteneurs gérés par systemd

Un conteneur lancé à la main ne redémarre ni en cas de plantage ni au démarrage de la machine. **Quadlet** (RHEL 9.2 et plus) décrit un conteneur dans un fichier, que systemd transforme en **service**.

| Emplacement | Pour |
| --- | --- |
| `/etc/containers/systemd/` | Conteneurs **système** (root) |
| `~/.config/containers/systemd/` | Conteneurs d'un **utilisateur** |

```ini
# ~/.config/containers/systemd/web.container
[Unit]
Description=Serveur web en conteneur

[Container]
Image=registry.access.redhat.com/ubi9/httpd-24
ContainerName=web
PublishPort=8080:8080
Volume=%h/web/html:/var/www/html:Z
AutoUpdate=registry

[Service]
Restart=always

[Install]
WantedBy=default.target
```

```bash
systemctl --user daemon-reload          # Quadlet génère web.service
systemctl --user start web.service
systemctl --user status web.service
journalctl --user -u web.service
loginctl enable-linger alice            # garder les services de alice actifs sans session ouverte
```

- Le service est **généré** : on ne l'active pas avec `enable`, la section `[Install]` suffit.
- `AutoUpdate=registry` + `podman auto-update` (ou son timer `podman-auto-update.timer`) mettent à jour le conteneur quand une nouvelle image est publiée, avec retour arrière si le service ne redémarre pas.
- Quadlet gère aussi les volumes (`.volume`), réseaux (`.network`), pods (`.pod`) et déploiements Kubernetes (`.kube`).

> 📖 ***Bon à savoir*** 
>
> L'ancienne méthode `podman generate systemd` est **dépréciée** au profit de Quadlet.

## <RdIcon name="hammer" /> Buildah et Skopeo

### 🧱 Buildah

`podman build` utilise Buildah en interne. Buildah s'utilise aussi seul, notamment pour construire une image **pas à pas**, sans Containerfile, depuis un script :

```bash
ctr=$(buildah from registry.access.redhat.com/ubi9/ubi-minimal)
buildah run "$ctr" -- microdnf install -y nginx
buildah copy "$ctr" ./site /usr/share/nginx/html
buildah config --port 80 --cmd "nginx -g 'daemon off;'" "$ctr"
buildah commit "$ctr" registry.example.com/equipe/site:1.0
buildah rm "$ctr"
buildah build -t monimage:1.0 .        # ou à partir d'un Containerfile
```

### 🔭 Skopeo

Skopeo travaille **directement** sur les registres :

```bash
skopeo inspect docker://registry.access.redhat.com/ubi9/ubi    # métadonnées, sans téléchargement
skopeo list-tags docker://registry.access.redhat.com/ubi9/ubi
skopeo copy docker://registry.access.redhat.com/ubi9/ubi:latest \
            docker://registry.example.com/miroir/ubi9:latest    # copier entre registres
skopeo copy docker://registry.access.redhat.com/ubi9/ubi oci-archive:ubi9.tar   # exporter dans un fichier
skopeo sync --src docker --dest dir registry.access.redhat.com/ubi9 /srv/miroir  # synchroniser
```

Usage typique : alimenter le **registre interne** d'un réseau isolé, ou vérifier une image avant de la déployer.

## <RdIcon name="clipboard-check" /> À retenir

- RHEL fournit **Podman** (exécuter), **Buildah** (construire) et **Skopeo** (copier, inspecter) : paquet `container-tools`.
- Podman est **sans démon** et fonctionne **sans root** ; les UID sont décalés grâce à `/etc/subuid`.
- Volumes : `:Z` (privé) ou `:z` (partagé) pour SELinux.
- Images de base **UBI** ; registres dans `/etc/containers/registries.conf` ; noms d'images **complets**.
- **Quadlet** (`.container` dans `~/.config/containers/systemd/`) transforme un conteneur en service systemd ; `loginctl enable-linger` pour un utilisateur.
