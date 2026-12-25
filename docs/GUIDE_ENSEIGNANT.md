# 👩‍🏫 Guide enseignant — MMI Linux Quest

> ⚠️ **Document réservé à l'encadrement** : il contient les solutions
> complètes des missions 1 à 18. Ne pas le diffuser aux étudiants.
> Le corrigé des 53 missions se génère avec `node tests/solutions.js corrige.html`.
> (Un étudiant curieux peut toujours lire le code source du jeu — c'est
> d'ailleurs un excellent signe : le code est ouvert et commenté.)

## Vue d'ensemble

- **Public** : BUT MMI 1re année (aucun prérequis Linux).
- **Parcours** : 53 missions — les 18 premières sont guidées, les 35 suivantes sont à objectifs avec des valeurs tirées au hasard.
- **Durée** : environ 8 à 10 h au total, découpable en séances de 2 h (voir ci-dessous).
- **Matériel** : un navigateur par étudiant. Rien à installer.
- **Identification** : chaque étudiant saisit **prénom + nom en début de
  session**. Sa partie est enregistrée à son nom sur le poste : plusieurs
  étudiants (TP en demi-groupes, postes partagés) peuvent se succéder sur
  le même ordinateur sans se marcher dessus. L'écran d'accueil liste les
  parties du poste avec leur avancement : l'étudiant clique sur son nom
  pour reprendre. En fin de passage : bouton « 👤 changer d'étudiant » ou
  commande `exit`.
- **Sauvegarde** : automatique et nominative. Par défaut dans le navigateur
  (`localStorage`) : la partie reprend **sur le même poste et le même
  navigateur**. Deux compléments :
  - **En ligne (optionnel)** : lancer `node server.js` sur un poste de la
    salle et donner aux étudiants l'adresse réseau affichée au démarrage
    (ex. `http://192.168.1.20:8080`). Les parties sont enregistrées dans
    `data/sauvegardes.json` et suivent l'étudiant d'un poste à l'autre.
  - **Export / import** : la commande `export` télécharge un fichier JSON ;
    sur un autre poste, le bouton « 📥 Importer une sauvegarde » de l'écran
    d'identification le restaure.
  Un profil réseau/nettoyage des postes efface les sauvegardes locales :
  faire éditer l'attestation en fin de séance par précaution.
- **Traçabilité** : à tout moment, le bouton « 📜 certificat » (barre du
  bas) génère un PDF : « Attestation de parcours — NON TERMINÉ » en cours
  de jeu, « Certificat de réussite » après la mission 53. Le PDF liste
  **toutes les commandes saisies** : très utile pour évaluer la démarche
  de l'étudiant (essais, erreurs, autonomie).

### Découpage conseillé

| Séance | Missions | Contenu |
|--------|----------|---------|
| 1 (2 h) | 1 → 11 | navigation, fichiers, redirections, recherche, droits, sudo, apt, Apache, page web |
| 2 (2 h) | 12 → 18 | consultation de fichiers, `find`, `nano`, droits numériques, configuration, validation |
| Suite | 19 → 53 | jokers, tubes, `sort`, `uniq`, `cut`, `rev`, `tr`, `cal`, `ps`, `kill`, `chmod`, synthèse, examen final, post-production |

En fin de séance 1 et de séance 2 : faire générer l'attestation « Non terminé » et
ramasser les PDF (dépôt Moodle par exemple).

### Aides intégrées (à rappeler aux étudiants)

`aide` (liste des commandes) · `mission` (rappel des consignes) ·
`indice` (3 niveaux, jamais la réponse) · `progression` · `man <cmd>` ·
Tab (complétion) · ↑↓ (historique) · `reset --confirm` (tout recommencer).

---

## Solutions mission par mission

Les chemins sont donnés depuis `~` (le jeu accepte les variantes :
chemins absolus, `cd` préalable, etc.).

### Mission 1 — Premiers pas
```bash
cat missions/mission_01.txt
pwd
ls
```
Validation : `pwd` **et** `ls` utilisés.

### Mission 2 — Se déplacer / fichier caché
```bash
cd cours/culture_numerique
ls -a                      # révèle .acces_labo.txt
cat .acces_labo.txt
cd                         # ou cd ~
```
Validation : lecture du fichier caché **et** retour dans `~`.
Blocage fréquent : oubli du `.` au début du nom du fichier.

### Mission 3 — Créer l'espace projet
```bash
mkdir sae105
mkdir sae105/maquettes sae105/contenus
touch sae105/notes.txt
```
(Variante acceptée : `mkdir -p sae105/maquettes` etc.)

### Mission 4 — Ranger (mv / cp)
```bash
mv telechargements/logo.png sae105/maquettes
mv telechargements/banniere.jpg sae105/maquettes
mv telechargements/article.txt sae105/contenus/article_v1.txt
cp telechargements/interview.mp3 sae105/contenus
```
Piège pédagogique : le mp3 doit être **copié** (l'original doit rester).

### Mission 5 — Supprimer
```bash
rm rapport_old.txt
rm capture_temp.tmp
rmdir archives_vides
rm -r ancien_projet
```
`rmdir` sur `ancien_projet` échoue (non vide) : c'est voulu, pour amener
l'option `-r`.

### Mission 6 — Redirections
```bash
echo "Mon slogan" > sae105/contenus/slogan.txt
echo "Deuxième ligne" >> sae105/contenus/slogan.txt
cat sae105/contenus/slogan.txt
```
Validation : fichier d'au moins 2 lignes, usage réel de `>>` **et**
affichage du fichier (`cat`) après la dernière écriture (deux `>`
successifs écrasent : le jeu ne valide pas, c'est le piège).

> Règle commune aux missions 6, 11, 14, 15 et 17 : la vérification
> demandée (`cat`, `curl`, `ls -l`) n'est prise en compte que si elle a
> lieu **après** la dernière modification. Une mission ne se valide donc
> jamais à l'enregistrement dans `nano`.

### Mission 7 — grep
```bash
grep -r CODE cours          # → cours/culture_numerique/serveurs.txt
cat cours/culture_numerique/serveurs.txt
echo "KERNEL-42" > sae105/code_serveur.txt
```
Le code à retrouver est `KERNEL-42` (défini dans `js/missions.js`).

### Mission 8 — Droits et exécution
```bash
ls -l scripts
chmod +x scripts/preparation.sh
./scripts/preparation.sh
```

### Mission 9 — sudo & apt
```bash
sudo apt update
sudo apt install apache2
```
Sans `sudo` : refus. `install` avant `update` : refus (liste périmée).

### Mission 10 — Démarrer le serveur (diagnostic de panne)
Au début de la mission, un serveur **nginx** « laissé par un ancien
stagiaire » occupe déjà le port 80 : Apache refuse de démarrer.
```bash
sudo systemctl start apache2    # → Job for apache2.service failed...
systemctl status apache2        # → failed : Address already in use (port 80)
curl localhost                  # → « Welcome to nginx! » : le coupable
systemctl status nginx          # (facultatif) nginx est actif
sudo systemctl stop nginx
sudo systemctl start apache2
systemctl status apache2        # → active (running)
curl localhost                  # → page par défaut d'Apache
```
Validation : Apache actif, **état vérifié** (`status` affichant
`active (running)`) **et** page d'Apache récupérée avec `curl`.
Démarche visée : lire un message d'erreur, consulter l'état d'un service,
comprendre qu'un port ne sert qu'un seul serveur à la fois.

### Mission 11 — Page web personnelle
```bash
sudo nano /var/www/html/index.html
# → remplacer le contenu, avec au minimum : <h1>Portfolio MMI</h1>
# → Enregistrer (Ctrl+O), Quitter (Ctrl+X)
curl localhost
```
Validation : la page contient `<h1>` et « MMI », n'est plus la page par
défaut, et a été re-testée avec `curl`. `nano` sans `sudo` ouvre en
lecture seule : c'est le piège.

### Mission 12 — head, tail, wc
```bash
head -n 5 sae105/stats_visites.txt
tail -n 3 sae105/stats_visites.txt
wc -l sae105/stats_visites.txt
```
Validation : usage des trois commandes. Bonus à montrer :
`cat sae105/stats_visites.txt | wc -l`.

### Mission 13 — find
```bash
find projet_v2 -name "*.png"
mv projet_v2/exports/hd/logo_final.png sae105/maquettes
```

### Mission 14 — nano (local)
```bash
nano sae105/contenus/bio.txt
# → au moins 3 lignes non vides, dont le mot MMI quelque part
cat sae105/contenus/bio.txt
```
Validation : bio conforme **et** affichée avec `cat` après le dernier
enregistrement.

### Mission 15 — Droits numériques
```bash
chmod 600 sae105/notes_jury.txt
chmod 755 scripts/partage.sh
ls -l sae105 scripts
```
Validation : droits 600 et 755 **et** contrôlés avec `ls -l` après les
`chmod`. Les consignes ne donnent plus les chiffres : l'étudiant les
calcule avec le tableau r=4, w=2, x=1.

### Mission 16 — Configuration Apache
```bash
grep DocumentRoot /etc/apache2/apache2.conf
echo "/var/www/html" > sae105/docroot.txt
```

### Mission 17 — Page équipe
```bash
sudo nano /var/www/html/equipe.html
# → au minimum : <h2>L'équipe MMI</h2>
curl localhost/equipe.html
```
`curl` sur un nom de fichier erroné renvoie une 404 pédagogique.
Validation : la page contient `<h2>` **et** a été récupérée avec `curl`
après le dernier enregistrement (idem mission 11 pour l'accueil).

### Mission 18 — Validation finale (révision)
```bash
chmod +x scripts/validation_finale.sh
sudo ./scripts/validation_finale.sh
```
→ certificat dans le terminal + pop-up du certificat PDF.

### Missions 19 à 53
Trente-cinq missions à objectifs, aux valeurs aléatoires, sans essais guidés :
3 missions sur les jokers (19 à 21), puis 32 missions d'application (22 à 53).
Corrigé : `node tests/solutions.js corrige.html` (ne pas publier ce fichier).

## Points de vigilance en salle

- **Rien ne sort du navigateur** : aucune vraie commande n'est exécutée,
  aucun risque pour les postes.
- **Mémo des commandes** : le bouton « 📋 Commandes » (barre du haut) liste
  les commandes du jeu avec leur rôle et leurs options, sans indiquer
  la mission où les utiliser (ni nginx, ni les droits 600 / 755).
- **Arborescence Linux** : le bouton « 🌳 Arborescence » (barre du haut)
  affiche le schéma de l'arborescence (`assets/arborescence_linux.svg`,
  à remplacer par un autre schéma du même nom si besoin).
- **Copier-coller libre** : le texte du terminal, du mémo et de l'éditeur
  est sélectionnable et copiable (Ctrl+C, clic droit). Le collage
  (Ctrl+V, clic droit, glisser-déposer) fonctionne dans la ligne de
  commande et dans l'éditeur. L'historique (flèches ↑↓) et la complétion
  Tab restent disponibles.
- Un étudiant bloqué doit épuiser ses 3 `indice` avant d'appeler : pour
  les missions 1 à 18, ni les consignes ni les indices ne nomment la
  commande à utiliser. Les indices renvoient vers `aide` (ce que fait
  chaque commande) et `man` (ses options) ; le 3ᵉ décrit la démarche la
  plus précise. À partir de la mission 19, les consignes renvoient vers
  `man` pour la nouvelle commande.
- Les messages d'erreur contiennent souvent un 💡 : apprendre aux
  étudiants à LIRE les erreurs, c'est l'objectif caché du jeu.
- Le nombre d'indices utilisés figure sur le certificat : il peut servir
  de critère d'autonomie (sans le pénaliser trop — demander de l'aide est
  aussi une compétence).
- `reset --confirm` efface la partie de l'étudiant **connecté** (pas
  celles des autres) : à connaître, à ne pas laisser traîner sur l'écran
  d'un voisin farceur.
- Le certificat PDF est établi au nom saisi à l'identification : faire
  vérifier l'orthographe au démarrage (elle figure sur le document remis).
- Le mot de passe universel `ADMIN` permet de reprendre, de supprimer ou
  de réinitialiser le mot de passe d'un profil.

## Personnalisation rapide

- **Logos du certificat** : remplacer `assets/logo_UM_hack26.png`
  (gauche) et `assets/logo_mmi.jpg` (droite) — mêmes noms de fichiers,
  aucun code à modifier.
- **Code secret de la mission 7** : constante `SECRET_CODE` en tête de
  `js/missions.js`.
- **Ajouter/modifier des missions** : voir la section « Ajouter ou
  modifier une mission » du `README.md` (`js/missions.js` pour 1 à 18,
  `js/jokers.js` pour 19 à 21, `js/epreuves.js` pour 22 à 53).
- Après toute modification : `node tests/playthrough.js` doit rester
  100 % vert (le déploiement GitHub Pages est bloqué sinon).

## Missions 19 à 21 : les jokers

| Mission | Joker | Commandes travaillées |
|---|---|---|
| 19 | `*` | ls, cat, cp, mv, rm, grep, wc |
| 20 | `?` | ls, rm, mv, cp, cat, chmod |
| 21 | `[ ]` et combinaisons | rm, mv, ls, cp, find |

Un objectif n'est validé que si la commande demandée contient le joker visé. Les anciennes missions 19 à 48 sont désormais numérotées 22 à 51 ; les missions 52 et 53 ont été ajoutées ensuite.

## Missions 22 à 53 : progression

| Missions | Thème | Commandes |
|---|---|---|
| 22 à 24 | Apprentissage guidé | `sort`, `uniq`, `cut` |
| 25 à 29 | Tubes `\|` | `cat`, `head`, `tail`, `wc`, `grep`, `cut`, `sort`, `uniq`, `tr` |
| 30 à 34 | Tri, doublons, classements, texte à l'envers | `sort`, `uniq`, `wc`, `rev` |
| 35 à 38 | Substitution, colonnes, calendrier | `tr`, `cut`, `cal` |
| 39 à 41 | Processus | `ps`, `kill` |
| 42 et 43 | Droits symboliques et numériques | `chmod` |
| 44 à 46 | Jokers, recherche, synthèse | `find`, `rm`, `mv`, `cp`, `grep` |
| 47 à 49 | Mise en production | toutes |
| 50 et 51 | Grand audit et examen final | toutes |
| 52 et 53 | Post-production : rushs et montage automatisé | `awk`, `wc`, `sort`, `find`, … |

Pour les missions 19 à 53, les données (noms, nombres, fichiers) changent à chaque partie : le corrigé HTML montre un tirage, la méthode reste la même.
