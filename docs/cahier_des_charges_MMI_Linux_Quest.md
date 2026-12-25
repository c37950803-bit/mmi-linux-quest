# Cahier des charges — MMI Linux Quest sur un vrai Linux

Version 1 du 24 décembre 2026. Aucun code n’a été modifié.

## 1. Objectif et règles non négociables

Remplacer le Linux simulé de `mmi_linux_quest_v2` par le vrai Linux de `prototype_vrai_linux` (v86), en gardant le jeu tel que l’élève le connaît. L'image Linux est dans  lib/data.js sauf si je me trompes et c'est ca qui doit etre utilisé  (16 Mo, gzip base64). Elle n'a pas de README.

1. La charte graphique reste identique. Le style du prototype n’est pas repris.
2. Le copier-coller reste identique.
3. Les commandes Linux sont exécutées par Linux. Les commandes du jeu sont traitées par la page web.
4. Une commande absente est remplacée par une vraie commande Linux, quitte à réécrire la mission.
5. Les 53 numéros de missions et leur ordre sont conservés. On change le contenu si nécéssaire, pas la numérotation.
6. Les clés `localStorage`, le format des sauvegardes (ajouts seulement) et les mots de passe ne changent pas.

**Échelle de difficulté :** 1 très facile, 2 facile, 3 moyen, 4 difficile, 5 très difficile.



## 2. Ce qui est conservé exactement

### Charte graphique

- Fichier `css/style.css` conservé ; seuls des ajouts sont permis et tu dois ajouter des effets modernes css de couleurs.
- Couleurs : fond `#0c1117`, terminal `#10161d`, texte `#d8e1ea`, vert `#57d364`, accent `#7b5cff`, et les autres variables actuelles.
- Police à chasse fixe, barre du haut, progression, chronomètre qui ne considere que les sessions ouvertes actuelles, mémo, arborescence, barre d’aide, fenêtres (connexion, mot de passe, certificat, éditeur).
- Les couleurs ANSI renvoyées par Linux sont traduites vers les classes actuelles (`c-dir`, `c-exec`, `c-error`).

### Copier-coller

| Geste | Comportement attendu |
|---|---|
| Sélection dans le terminal, le mémo, l’éditeur | Texte sélectionnable et copiable |
| Ctrl+C avec une sélection | Copie |
| Ctrl+C sans sélection | Annule la ligne ou interrompt le programme en cours |
| Ctrl+V, clic droit, glisser-déposer | Colle dans la ligne de commande et l’éditeur |
| Clic dans le terminal | Donne le focus sauf si du texte est sélectionné |

Tab, flèches haut et bas et Ctrl+L restent eux aussi en place.

## 3. Moteur de jeu retenu

Le moteur de jeu actuel (progression, sessions, sauvegarde, certificat) reste le chef d’orchestre. Seul le simulateur de Linux est remplacé par un vrai Linux (v86) caché derrière l’interface actuelle. Difficulté : 4 sur 5.

| Partie | Rôle | Difficulté |
|---|---|---|
| Saisie et `#output` actuels | Affichage, copier-coller, historique aux flèches | 2 |
| Filtre de commandes | Traite les commandes du navigateur, envoie le reste à Linux | 2 |
| Liaison série | Envoie la ligne, reçoit la sortie, le code de retour et le dossier courant | 4 |
| Vérificateur | Contrôle l’état réel par un second canal invisible | 3 |
| Missions | Données, tirages au hasard, objectifs, indices, leçons : entièrement réécrits | 4 |

## 4. Commandes du navigateur

Aucune ne porte le nom d’une commande Linux courante. Le lot 0 le confirme avec `command -v`. La barre d’aide actuelle affiche les nouveaux noms.

| Ancien nom | Nouveau nom | Rôle |
|---|---|---|
| `aide`, `help` | `aide` | Liste des commandes (`help` supprimé) |
| `mission` | `mission` | Consignes |
| `indice` | `indice` | Coup de pouce |
| `progression` | `progression` | Avancement |
| `certificat` | `certificat` | PDF |
| `export` | `sauvegarder` | Exporter la partie |
| `import` | `restaurer` | Importer une partie |
| `reset --confirm` | `recommencer --confirm` | Recommencer |
| `exit`, `logout`, `deconnexion` | `quitter` | Fermer la session |
| `reponse` | `reponse` | Répondre à un objectif |
| `man` | `lecon` | Manuels français actuels, dont `lecon tube` |
| `nano` | `editer` | Éditeur actuel de la page |
| `eastereeg` | `eastereeg` | Aide sur les jokers |
| (nouveau) | `apercu` | Affiche une page HTML dans une fenêtre de même style, scripts désactivés |

## 5. Commandes Linux autorisées sous réserve de leurs existences dans l'image

- **Se déplacer et lire :** `cd`, `pwd`, `ls`, `cat`, `head`, `tail`, `wc`.
- **Gérer les fichiers :** `mkdir`, `touch`, `cp`, `mv`, `rm`, `rmdir`, `chmod`, `find`, `tar`.
- **Traiter du texte :** `echo`, `grep`, `sort`, `uniq`, `cut`, `tr`, `rev`, `nl`, `tee`, `diff`, `awk`, `xargs`, `shuf`, `basename`.
- **Système :** `ps`, `kill`, `date`, `whoami`, `hostname`, `clear`.

**Supprimées :** `apt`, `apt-get`, `systemctl`, `service`, `sudo`, `curl`, `man`, `nano`, `tree`, `cal`, `du`, `stat`, `history`. Apache n’est plus utilisé.

L’image Linux doit fournir toute la liste autorisée. Si une commande manque, on voit si on peut complèter l’image avant d’écrire les missions a défaut si c'est trop difficille s'adapter et pas ajouter.

## 6. Pédagogie conservée

- Mêmes 53 numéros, même ordre et même progression des thèmes.
- Trois indices progressifs, jamais la réponse.
- Une commande nouvelle est expliquée par `lecon` avant d’être exigée.
- Cases d’objectifs en direct, supprimmer les valeurs aléatoires propres à chaque élève, plusieurs solutions acceptées.
- Récit SAÉ 105 conservé. Toute mention de `man`, `sudo`, `nano` ou Apache est réécrite.

## 7. Missions dont les commandes ou les objectifs changent

### Mission 9 — Installer un outil (remplace Apache et `apt`)

L’élève reçoit `~/telechargements/outil.tar.gz`.

| Objectif | Commande |
|---|---|
| Voir le contenu de l’archive | `tar -tzf outil.tar.gz` |
| L’extraire | `tar -xzf outil.tar.gz` |
| Rendre l’installateur exécutable | `chmod +x outil/installer.sh` |
| Installer | `./outil/installer.sh`, qui crée `~/outils/serveur.sh` |

### Mission 10 — Démarrer le serveur

`serveur.sh` est un programme d’entraînement : il tourne en fond et écrit un journal. Ce n’est pas un vrai serveur web.

| Objectif | Commande |
|---|---|
| Le démarrer en arrière-plan | `~/outils/serveur.sh &` |
| Vérifier qu’il tourne | `ps` |
| Lire son état | `cat ~/serveur.log` |

### Mission 11 — Publier sa page

| Objectif | Commande |
|---|---|
| Écrire la page avec un `<h1>` et « MMI » | `editer ~/site/index.html` |
| Relire le code | `cat ~/site/index.html` |
| Voir le rendu | `apercu ~/site/index.html` |

### Mission 14 — Rédiger avec l’éditeur

Mêmes objectifs (au moins 3 lignes, mention de MMI). `nano` devient `editer ~/sae105/contenus/bio.txt`.

### Mission 16 — Lire la configuration

| Objectif | Commande |
|---|---|
| Trouver la ligne `DocumentRoot` | `grep DocumentRoot ~/site.conf` |
| Noter uniquement le chemin | `echo /home/etudiant/site > ~/sae105/docroot.txt` |

### Mission 17 — La page équipe

Créer la page avec un `<h2>` (`editer ~/site/equipe.html`), puis la vérifier (`apercu ~/site/equipe.html`).

### Mission 18 — Validation finale

Rendre le script exécutable (`chmod +x ~/scripts/validation.sh`), puis le lancer (`~/scripts/validation.sh`). Il contrôle les pages et le programme lancé à la mission 10.

### Mission 38 — Le planning (remplace `cal`sous reserve de son absence dans l'image)

La leçon présente `date -d 2027-03-05 +%u`, qui donne le jour de 1 (lundi) à 7 (dimanche). Les objectifs 1, 2, 4 et 6 utilisent cette commande avec des dates tirées au hasard, puis `reponse <n°> <jour>`. L’objectif 3 garde `cut` et le 5 garde `sort -n`.

### Missions 39 à 41 — Processus réels

Les objectifs restent les mêmes avec `ps`, `kill` et `kill -9`. La page lance de vrais scripts (`encodeur`, `backup`, `traceur`, `sync_bot`, `spam`, `mineur`, `zombie`). `mineur` et `zombie` ignorent l’arrêt normal. Les PID sont lus dans la vraie sortie de `ps`.

### Mission 48 — L’astreinte

Seul le dernier objectif change : le jour de la semaine se trouve avec `date -d`.

### Mission 50 — Le grand audit

| Ancien objectif | Nouvel objectif | Commande |
|---|---|---|
| Écrire l’arbre avec `tree` | Lister toute l’arborescence | `find <dossier> > res<n>.txt` |
| `sudo apt update` | Extraire une archive fournie | `tar -xzf outils.tar.gz` |
| Arrêter Apache | Arrêter le programme serveur | `ps`, puis `kill <PID>` |

Les autres objectifs gardent `cd`, `pwd`, `whoami`, `hostname`, `mkdir -p`, `touch`, `cp`, `ls -a`, `find`, `grep`, `wc`, `cut` et `sort`.

### Mission 51 — L’examen final

| Ancien objectif | Commande nouvelle |
|---|---|
| Démarrer Apache | `~/outils/serveur.sh &` |
| Tester avec `curl` | `cat ~/serveur.log > res<n>.txt` |
| Écrire avec `nano` | `editer note.txt` |
| Jour avec `cal` | `date -d` |
| Enregistrer `history` | `ls -l > res<n>.txt` |

Les autres objectifs sont inchangés.

### Mission 52 — Inspecter les rushs

Deux objectifs changent : le fichier le plus lourd se trouve avec `wc -c r<n>/*` au lieu de `du -b`, et les droits avec `ls -l` au lieu de `stat`. `nl`, `tee`, `diff` et `basename` restent.

## 8. Missions dont les commandes restent les mêmes

Leur code de vérification est réécrit. Les consignes citent `lecon` au lieu de `man`.

| Missions | Commandes |
|---|---|
| 1, 2 | `pwd`, `ls`, `ls -a`, `cd`, `cat` |
| 3 à 5 | `mkdir`, `touch`, `cp`, `mv`, `rm`, `rm -r`, `rmdir` |
| 6, 7 | `echo`, `>`, `>>`, `cat`, `grep -r` |
| 8, 15 | `ls -l`, `chmod`, `./script` |
| 12, 13 | `head`, `tail`, `wc`, `find`, `cp`, `mv` |
| 19 à 21 | `*`, `?`, `[ ]` avec `ls`, `cat`, `cp`, `mv`, `rm`, `grep`, `wc`, `chmod`, `find` |
| 22 à 24 | `sort`, `uniq`, `cut` |
| 25 à 29 | `\|` avec `cat`, `head`, `tail`, `wc`, `grep`, `cut`, `sort`, `uniq`, `tr`, `rev` |
| 30 à 37 | `sort`, `uniq`, `wc`, `grep`, `rev`, `tr`, `cut` |
| 42, 43 | `chmod`, `ls -l` |
| 44 à 47, 49 | `find`, `mv`, `rm`, `grep`, `cut`, `sort`, `uniq`, `tr`, `chmod`, `ps`, `kill` |
| 53 | `awk`, `xargs`, `shuf`, `tee` |

## 9. Validation et sauvegarde

- La vérification porte sur l’état final : fichiers, contenus, droits, processus. La ligne tapée n’est contrôlée que si la commande est l’objectif.
- Les espaces des sorties (`uniq -c`, `nl`, `wc`) sont normalisés avant comparaison.
- Le shell tourne avec l’utilisateur `etudiant`, jamais `root`.
- La page enregistre fichiers et droits dans le format de sauvegarde actuel et les recrée à la reprise.
- Un élève à la mission 14 garde son numéro, ses fichiers et son mot de passe. Ses anciennes pages web sont copiées dans `~/site`, et `serveur.sh` est recréé sans refaire les missions 9 à 11.

## 10. Lots de travail et recette

| Lot | Contenu | Terminé quand | Difficulté |
|---|---|---|---|
| 0 | Inventaire de l’image et des options utilisées | Toute la section 5 répond | 2, ou 5 si l’image est à refaire |
| 1 | Moteur dans l’interface actuelle | Missions 1 et 2 jouables | 4 |
| 2 | Commandes du navigateur, Tab, `editer`, `apercu` | Aucun conflit de nom | 3 |
| 3 | Validation et sauvegarde | Reprise à la mission 14 réussie | 4 |
| 4 | Missions 1 à 21 | Toutes terminables | 3 |
| 5 | Missions 22 à 53 | Terminables avec plusieurs tirages | 4 |
| 6 | Leçons, mémo, corrigé, tests, guide, README | Partie complète automatisée sans erreur | 3 |

**Recette :** interface identique hors ajouts prévus, copier-coller conforme à la section 2, 53 missions terminables hors ligne, anciennes sauvegardes chargées, licence MIT et crédit à Nicolas Maurin conservés.
