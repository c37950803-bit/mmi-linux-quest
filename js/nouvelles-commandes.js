/*
 * FICHIER : js/nouvelles-commandes.js
 * CE QU'IL FAIT : Ajoute sort, uniq, cut, tr, ps, kill, reponse, etc.
 * SA FONCTION : Complète l'interpréteur JavaScript.
 */
/* Commandes ajoutées : sort, uniq, cut, tr, rev, cal, ps, kill, reponse. */
(() => {
  let graine = 4243;
  const rnd = () => (graine = graine * 48271 % 2147483647) / 2147483647;

  const node = typeof module !== 'undefined';
  const M = node ? require('./missions.js') : MISSIONS;
  const S = node ? require('./commands.js') : Shell;
  const H = '/home/etudiant';
  const n = (a, b) => a + Math.floor(rnd() * (b - a + 1));
  const pick = a => a[n(0, a.length - 1)];
  const mix = a => a.map(v => [rnd(), v]).sort((x, y) => x[0] - y[0]).map(v => v[1]);
  const mot = () => pick(['pixel', 'vecteur', 'rendu', 'montage', 'logo', 'trame', 'calque', 'studio']);
  const abs = (p, cwd) => {
    const out = [];
    p = p.replace(/^~/, H);
    for (const s of (p[0] === '/' ? p : cwd + '/' + p).split('/'))
      if (s === '..') out.pop();
      else if (s && s !== '.') out.push(s);
    return '/' + out.join('/');
  };

  /* ---------- Nouvelles commandes ---------- */
  const lignes = (c, files) => {
    let t = c.stdin || '';
    if (files.length) t = files.map(f => {
      const x = c.fs.get(abs(f, c.cwd));
      if (!x || x.type !== 'file') {
        c.sink.line(f + ' : fichier introuvable', 'error');
        return '';
      }
      return x.content;
    }).join('');
    return t.replace(/\n$/, '').split('\n');
  };
  const out = (c, a) => c.sink.push(a.join('\n') + '\n');
  const add = (name, desc, usage, run) => {
    S.COMMANDS[name] = {
      desc,
      usage,
      run
    };
  };
  add('sort', 'trie des lignes', 'sort [-n] [-r] [fichier]', (c, a) => {
    const o = a.filter(x => x[0] === '-').join('');
    const l = lignes(c, a.filter(x => x[0] !== '-')).sort(o.includes('n') ? (x, y) => parseFloat(x) - parseFloat(y) : undefined);
    out(c, o.includes('r') ? l.reverse() : l);
  });
  add('uniq', 'fusionne les doublons voisins', 'uniq [-c] [fichier]', (c, a) => {
    const r = [];
    for (const l of lignes(c, a.filter(x => x[0] !== '-')))
      if (r.length && r[r.length - 1][1] === l) r[r.length - 1][0]++;
      else r.push([1, l]);
    out(c, r.map(([k, l]) => a.includes('-c') ? `${String(k).padStart(4)} ${l}` : l));
  });
  add('cut', 'extrait des colonnes', 'cut -d, -f2 [fichier]', (c, a) => {
    let d = '\t',
      f = 1;
    const files = [];
    for (let i = 0; i < a.length; i++)
      if (a[i].startsWith('-d')) d = a[i].slice(2) || a[++i];
      else if (a[i].startsWith('-f')) f = +(a[i].slice(2) || a[++i]);
    else files.push(a[i]);
    out(c, lignes(c, files).map(l => l.split(d)[f - 1] || ''));
  });
  const jeu = s => s.replace(/\u0001/g, '*').replace(/\u0002/g, '?').replace(/(.)-(.)/g, (_, x, y) => {
    let r = '';
    for (let k = x.charCodeAt(0); k <= y.charCodeAt(0); k++) r += String.fromCharCode(k);
    return r;
  });
  add('tr', 'remplace des caractères (dans un tube)', "... | tr 'a-z' 'A-Z'", (c, a) => {
    if (a.length < 2) return c.sink.line('tr : il faut deux ensembles de caractères', 'error');
    const x = jeu(a[0]),
      y = jeu(a[1]);
    out(c, lignes(c, []).map(l => [...l].map(k => {
      const i = x.indexOf(k);
      return i < 0 ? k : y[Math.min(i, y.length - 1)];
    }).join('')));
  });
  add('rev', 'inverse chaque ligne', 'rev [fichier]', (c, a) => out(c, lignes(c, a).map(l => [...l].reverse().join(''))));
  add('cal', 'affiche un calendrier', 'cal <mois> <année>', (c, a) => {
    const [m, y] = a.map(Number);
    if (!(m >= 1 && m <= 12 && y)) return c.sink.line('Exemple : cal 3 2027', 'error');
    const first = (new Date(y, m - 1, 1).getDay() + 6) % 7,
      last = new Date(y, m, 0).getDate();
    const cells = Array(first).fill('  ').concat(Array.from({
      length: last
    }, (_, i) => String(i + 1).padStart(2)));
    const rows = [`${m}/${y}`, 'lu ma me je ve sa di'];
    for (let i = 0; i < cells.length; i += 7) rows.push(cells.slice(i, i + 7).join(' '));
    out(c, rows);
  });
  add('ps', 'liste les processus', 'ps', c => out(c, ['  PID COMMANDE'].concat((c.state.procs || []).map(p => `${String(p.pid).padStart(5)} ${p.nom}`))));
  add('kill', 'arrête un processus', 'kill [-9] <PID> ...', (c, a) => {
    for (const x of a.filter(v => v !== '-9')) {
      const p = (c.state.procs || []).find(q => q.pid === +x);
      if (!p) c.sink.line(`kill : ${x} : aucun processus de ce type`, 'error');
      else if (p.tetu && !a.includes('-9')) c.sink.line(`Le processus ${x} ignore la demande d'arrêt. Lis : man kill`, 'hint');
      else c.state.procs = c.state.procs.filter(q => q !== p);
    }
  });
  add('reponse', 'valide la réponse d’une épreuve', 'reponse <n° objectif> <valeur>', (c, a) => {
    if (a.length < 2 || !c.state.reps) return c.sink.line('Exemple : reponse 2 450  (objectif 2, valeur 450)', 'error');
    c.state.reps[+a[0] - 1] = a.slice(1).join(' ').replace(/\u0001/g, '*').trim().toLowerCase();
    const q = (c.state.p || [])[+a[0] - 1];
    if (!q || q.a === undefined) c.sink.line(`L’objectif ${+a[0]} n’attend pas de réponse : vérifie le numéro.`, 'hint');
    else if (c.state.reps[+a[0] - 1] === q.a) c.sink.line('✔ Bonne réponse !', 'success');
    else c.sink.line('✘ Pas encore. Relance ta commande, lis bien le résultat, puis réessaie. Aide : indice', 'hint');
  });

})();
