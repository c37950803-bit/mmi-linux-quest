# 🐧 MMI Linux Quest

> Apprendre les commandes Linux en jouant : 53 missions dans le navigateur, avec un vrai Linux.

![Licence MIT](https://img.shields.io/badge/licence-MIT-green)

## Sommaire
Fonctionnalités · Prérequis · Installation · Utilisation · Architecture · Structure · Tests · Limites · Dépannage · Contribuer · Sécurité · Licence

## Fonctionnalités
- Vrai Linux exécuté localement par l’émulateur v86.
- Cadre de mission avec objectifs validés en direct.
- Rappels à répétition espacée (SM-2), comptés en missions.
- Profils protégés par mot de passe, sauvegarde et restauration, certificat PDF, chronomètre.

## Prérequis
- Un navigateur récent (WebAssembly et `DecompressionStream`).
- `lib/data.js`, l’image Linux (environ 16 Mo), **incluse dans le dépôt**.
- Node.js 18+ uniquement pour le serveur facultatif.

## Installation
1. Récupérez le dépôt (ou décompressez l’archive).
2. Vérifiez que `lib/data.js` est présent dans `lib/`.
3. Ouvrez `index.html`, ou lancez `node server.js` puis allez sur http://localhost:8080.

## Utilisation
Créez un profil, lisez la mission dans le cadre et tapez les commandes.

| Commande | Effet |
|---|---|
| `aide` | liste des commandes |
| `lecon ls` (ou `man ls`) | manuel d’une commande |
| `editer fichier` (ou `nano`) | éditeur |
| `indice` | coup de pouce |
| `sauvegarder` / `restaurer` | exporter / importer la partie |

## Architecture
```
Saisie → terminal.js → linux.js → Linux (v86 + data.js)
                          ↓
            vfs.js (copie des fichiers) → objectifs → panneau.js
```

## Structure
| Chemin | Rôle |
|---|---|
| `index.html` | page du jeu |
| `css/` | apparence |
| `js/` | logique ; chaque fichier commence par un préambule |
| `lib/` | émulateur et image Linux |
| `docs/` | documents du projet (certains décrivent l’ancien simulateur) |
| `tests/` | tests de la partie JavaScript et générateur de corrigé |

Détail complet dans `arborescence.txt`.

## Tests
`node tests/playthrough.js` vérifie les 53 missions sur la partie JavaScript (simulateur, missions, sauvegarde). Il ne teste pas l’exécution dans le vrai Linux (v86).
`node tests/solutions.js corrige.html` génère le corrigé enseignant.

## Limites connues
- Encore simulées en JavaScript : `sudo`, `apt`, `apt-get`, `systemctl`, `service`, `curl`, `tree`, `cal`, `stat`, `du`, `ps`, `kill`, `history`.
- La progression des rappels reste dans le navigateur et n’est pas exportée.
- Le nouveau cadre et les rappels n’ont pas encore été validés visuellement dans un navigateur.
- Les logos du certificat (`assets/logo_UM_hack26.png`, `assets/logo_mmi.jpg`) sont facultatifs : sans eux, le PDF est généré sans logos.

## Dépannage
| Problème | Solution |
|---|---|
| « Chargement de Linux… » sans fin | vérifiez `lib/data.js` et la console du navigateur (F12) |
| Partie absente | utilisez le même navigateur et la même adresse, ou restaurez une sauvegarde |

## Contribuer
Créez une branche, testez les missions modifiées dans un navigateur, commentez votre code, puis proposez une demande de fusion.

## Sécurité
Les profils et les vérifications sont côté navigateur et le mot de passe de secours est universel : ne l’utilisez pas pour un examen noté.

## Crédits
Jeu original : [Nicolas Maurin](https://github.com/nico3807) (IUT de Béziers) et contributeurs, dépôt d’origine : [nico3807/linux_learning](https://github.com/nico3807/linux_learning).

Contributeurs :
- [c37950803-bit](https://github.com/c37950803-bit) — version locale, migration vers un vrai Linux, missions 19 à 53.
- Claude (Anthropic) — contribution à la relecture et aux corrections.
- Buffy (Freebuff) — contribution à la relecture, aux corrections et à la documentation.

## Licence
Code du jeu sous licence MIT. Composants tiers sous leurs propres licences : v86 (`lib/LICENSE-v86.txt`), jsPDF (`js/vendor/jspdf.LICENSE.txt`) et les logiciels contenus dans l’image Linux (notamment le noyau et BusyBox, sous GPL v2), non couverts par la licence MIT.

```
MIT License

Copyright (c) 2026 Nicolas Maurin (nico3807)
Copyright (c) 2026 Contributeurs du projet MMI Linux Quest (c37950803-bit)

Permission is hereby granted, free of charge, to any person obtaining a copy
of this software and associated documentation files (the "Software"), to deal
in the Software without restriction, including without limitation the rights
to use, copy, modify, merge, publish, distribute, sublicense, and/or sell
copies of the Software, and to permit persons to whom the Software is
furnished to do so, subject to the following conditions:

The above copyright notice and this permission notice shall be included in all
copies or substantial portions of the Software.

THE SOFTWARE IS PROVIDED "AS IS", WITHOUT WARRANTY OF ANY KIND, EXPRESS OR
IMPLIED, INCLUDING BUT NOT LIMITED TO THE WARRANTIES OF MERCHANTABILITY,
FITNESS FOR A PARTICULAR PURPOSE AND NONINFRINGEMENT. IN NO EVENT SHALL THE
AUTHORS OR COPYRIGHT HOLDERS BE LIABLE FOR ANY CLAIM, DAMAGES OR OTHER
LIABILITY, WHETHER IN AN ACTION OF CONTRACT, TORT OR OTHERWISE, ARISING FROM,
OUT OF OR IN CONNECTION WITH THE SOFTWARE OR THE USE OR OTHER DEALINGS IN THE
SOFTWARE.
```
