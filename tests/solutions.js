/*
 * FICHIER : tests/solutions.js
 * CE QU'IL FAIT : Solutions de référence des missions.
 * SA FONCTION : Utilisé par les tests ; à ne pas donner aux élèves.
 */
/* Joue les 53 missions, vérifie chaque solution et écrit le corrigé HTML.
   Usage : node tests/solutions.js [sortie.html] */
const fs = require('fs');
const Game = require('../js/game.js');
const M = require('../js/missions.js');
let ed;
const ui = {
  print() {},
  clear() {},
  onStateChange() {},
  onGameFinished() {},
  openEditor: (path, content, w, user) => {
    ed = {
      path,
      user
    };
  }
};
const g = new Game.GameEngine(ui);
g.startForPlayer('Corrige', 'Enseignant');
const E = (contenu) => ({
  contenu
});
const page = (h) => E(`<html><body>${h}</body></html>\n`);
const base = [
  ['pwd', 'ls'],
  ['cd cours/culture_numerique', 'ls -a', 'cat .acces_labo.txt', 'cd'],
  ['mkdir sae105', 'mkdir sae105/maquettes sae105/contenus', 'touch sae105/notes.txt'],
  ['mv telechargements/logo.png sae105/maquettes', 'mv telechargements/banniere.jpg sae105/maquettes', 'mv telechargements/article.txt sae105/contenus/article_v1.txt', 'cp telechargements/interview.mp3 sae105/contenus'],
  ['rm rapport_old.txt', 'rm capture_temp.tmp', 'rmdir archives_vides', 'rm -r ancien_projet'],
  ['echo "Le multimedia autrement" > sae105/contenus/slogan.txt', 'echo "Creatif et connecte" >> sae105/contenus/slogan.txt', 'cat sae105/contenus/slogan.txt'],
  ['grep -r CODE cours', 'echo "KERNEL-42" > sae105/code_serveur.txt'],
  ['chmod +x scripts/preparation.sh', './scripts/preparation.sh'],
  ['sudo apt update', 'sudo apt install apache2'],
  ['sudo systemctl stop nginx', 'sudo systemctl start apache2', 'curl localhost', 'systemctl status apache2'],
  ['sudo nano /var/www/html/index.html', page('<h1>Portfolio MMI</h1><p>Bienvenue !</p>'), 'curl localhost'],
  ['head -n 5 sae105/stats_visites.txt', 'tail -n 3 sae105/stats_visites.txt', 'wc -l sae105/stats_visites.txt'],
  ['find projet_v2 -name "*.png"', 'mv projet_v2/exports/hd/logo_final.png sae105/maquettes'],
  ['nano sae105/contenus/bio.txt', E('Etudiante en 1re annee de BUT MMI.\nPassionnee de web design.\nFuture integratrice.\n'), 'cat sae105/contenus/bio.txt'],
  ['chmod 600 sae105/notes_jury.txt', 'chmod 755 scripts/partage.sh', 'ls -l sae105', 'ls -l scripts'],
  ['grep DocumentRoot /etc/apache2/apache2.conf', 'echo "/var/www/html" > sae105/docroot.txt'],
  ['sudo nano /var/www/html/equipe.html', page("<h2>L'equipe MMI</h2>"), 'curl localhost/equipe.html'],
  ['chmod +x scripts/validation_finale.sh', 'sudo ./scripts/validation_finale.sh'],
];
const esc = (s) => String(s).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;');
const data = [];
M.missions.forEach((m, i) => {
  if (g.state.missionIndex !== i) throw new Error('bloqué avant la mission ' + (i + 1));
  const x = {
    id: m.id,
    titre: m.titre,
    consigne: m.texte.trim(),
    etapes: []
  };
  // Traduit les solutions d'origine avec le tirage de cette partie.
  const A = g.state.alea || {};
  const cles = Object.keys(A).filter((k) => k[0] !== '#').sort((a, b) => b.length - a.length);
  const re = new RegExp(cles.map((k) => k.replace(/[.]/g, '\\.')).join('|'), 'g');
  const t = (c) => (typeof c === 'string' ? c.replace(re, (k) => A[k]) : c);
  const origine = base[i] && (i === 14 ? base[i].map((c) => c.replace('chmod 600', `chmod ${A['#a']}`).replace('chmod 755', `chmod ${A['#b']}`)) : base[i]);
  for (const [s, o] of origine ? origine.map((c) => [t(c)]) : g.state.sol.flatMap((a, k) => a.map((c) => [c, k + 1]))) {
    if (typeof s === 'string') {
      g.execute(s);
      x.etapes.push({
        type: 'commande',
        objectif: o,
        valeur: s
      });
    } else {
      g.saveFromEditor(ed.path, s.contenu, ed.user);
      x.etapes.push({
        type: 'editeur',
        valeur: s.contenu
      });
    }
  }
  data.push(x);
});
if (!g.finished) throw new Error('dernière mission non validée');
const html = `<!DOCTYPE html>
<html lang="fr"><head><meta charset="utf-8"><title>Corrigé MMI Linux Quest</title>
<style>body{font-family:sans-serif;max-width:50em;margin:auto;padding:1em}pre{background:#f4f4f4;padding:.5em;white-space:pre-wrap}</style></head><body>
<h1>Corrigé des ${data.length} missions (réservé à l’enseignant)</h1>
<p><strong>Toutes les missions :</strong> les noms et valeurs sont tirés au hasard à chaque partie. Ce corrigé montre un tirage : la méthode est la même, les valeurs changent pour chaque élève.</p>
${data.map((x) => `<article class="exercice" data-id="${x.id}">
<h2>${x.id}. ${esc(x.titre)}</h2>
<pre class="consigne">${esc(x.consigne)}</pre>
<ol class="solution">${x.etapes.map((e) => `<li data-type="${e.type}"${e.objectif ? ` data-objectif="${e.objectif}" value="${e.objectif}"` : ''}><pre>${esc(e.valeur)}</pre></li>`).join('')}</ol>
</article>`).join('\n')}
<script type="application/json" id="solutions">${JSON.stringify(data).replace(/</g, '\\u003c')}</script>
</body></html>
`;
fs.writeFileSync(process.argv[2] || 'corrige.html', html);
console.log(data.length + ' missions résolues et vérifiés');
