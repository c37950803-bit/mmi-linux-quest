/*
 * FICHIER : js/suivi.js
 * CE QU'IL FAIT : Suit les objectifs des missions 1 à 18.
 * SA FONCTION : Décide quelles cases passent au vert.
 */
/* Missions 1 à 18 : suivi des objectifs et valeurs fixes. */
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

  /* Missions 1 à 18 : une case par objectif, cochée dès qu'il est atteint. */
  const h = p => `${H}/${p}`;
  const used = (...c) => s => c.every(x => s.used.has(x));
  const file = p => (s, f) => f.isFile(h(p));
  const dir = p => (s, f) => f.isDir(h(p));
  const gone = p => (s, f) => !f.exists(h(p));
  const lu = (f, p) => {
    const x = f.get(p);
    return x && x.type === 'file' ? x.content : '';
  };
  const contient = (p, re) => (s, f) => re.test(lu(f, p[0] === '/' ? p : h(p)));
  const droits = (p, m) => (s, f) => {
    const x = f.get(h(p));
    return !!x && x.perms === m;
  };
  const vu = (s, k, p) => s.verif && s.verif[k] ? s.verif[k][p] : undefined;
  const web = '/var/www/html/index.html',
    equipe = '/var/www/html/equipe.html';
  const SUIVI = [
    [
      ['Chemin du dossier affiché', used('pwd')],
      ['Contenu listé', used('ls')]
    ],
    [
      ['Entrer dans culture_numerique', (s, f, c) => c.cwd === h('cours/culture_numerique')],
      ['Voir les fichiers cachés', used('ls -a caché')],
      ['Lire le fichier caché', s => s.catted.has(h('cours/culture_numerique/.acces_labo.txt'))],
      ['Revenir au dossier personnel', (s, f, c) => s.faits[2] && c.cwd === H]
    ],
    [
      ['Dossier sae105', dir('sae105')],
      ['Dossier maquettes', dir('sae105/maquettes')],
      ['Dossier contenus', dir('sae105/contenus')],
      ['Fichier notes.txt', file('sae105/notes.txt')]
    ],
    [
      ['Les deux images déplacées', (s, f) => ['logo.png', 'banniere.jpg'].every(x => f.isFile(h('sae105/maquettes/' + x)) && !f.exists(h('telechargements/' + x)))],
      ['article_v1.txt déplacé', file('sae105/contenus/article_v1.txt')],
      ['interview.mp3 copié', file('sae105/contenus/interview.mp3')]
    ],
    [
      ['rapport_old.txt supprimé', gone('rapport_old.txt')],
      ['capture_temp.tmp supprimé', gone('capture_temp.tmp')],
      ['archives_vides supprimé', gone('archives_vides')],
      ['ancien_projet supprimé', gone('ancien_projet')]
    ],
    [
      ['Première ligne écrite', contient('sae105/contenus/slogan.txt', /\S/)],
      ['Deuxième ligne ajoutée avec >>', s => !!s.usedAppend],
      ['Résultat vérifié', (s, f) => {
        const t = lu(f, h('sae105/contenus/slogan.txt'));
        return t.trim().split('\n').length >= 2 && vu(s, 'cat', h('sae105/contenus/slogan.txt')) === t;
      }]
    ],
    [
      ['Recherche lancée', used('grep')],
      ['Fichier lu', used('cat')],
      ['Code enregistré', contient('sae105/code_serveur.txt', new RegExp(M.SECRET_CODE))]
    ],
    [
      ['Droits consultés', used('ls -l')],
      ['Script rendu exécutable', (s, f) => {
        const x = f.get(h('scripts/preparation.sh'));
        return !!x && +x.perms[0] % 2 === 1;
      }],
      ['Script exécuté', s => !!s.flags.prepScriptDone]
    ],
    [
      ['Liste des paquets à jour', s => !!s.flags.aptUpdated],
      ['apache2 installé', s => !!s.flags.apacheInstalled]
    ],
    [
      ['apache2 démarré', s => s.services.apache2 === 'running'],
      ['État vérifié', s => !!s.flags.apacheStatusOk],
      ['Page testée', s => vu(s, 'curl', web) !== undefined]
    ],
    [
      ['Éditeur ouvert', used('nano')],
      ['Page avec <h1> et MMI', (s, f) => /<h1[\s>]/i.test(lu(f, web)) && /mmi/i.test(lu(f, web))],
      ['Page testée', (s, f) => s.faits[1] && vu(s, 'curl', web) === lu(f, web)]
    ],
    [
      ['5 premières lignes', used('head')],
      ['3 dernières lignes', used('tail')],
      ['Lignes comptées', used('wc')]
    ],
    [
      ['Recherche des .png', used('find')],
      ['logo_final.png rangé', file('sae105/maquettes/logo_final.png')]
    ],
    [
      ['Éditeur ouvert', used('nano')],
      ['3 lignes avec MMI', (s, f) => {
        const t = lu(f, h('sae105/contenus/bio.txt'));
        return t.trim().split('\n').length >= 3 && /mmi/i.test(t);
      }],
      ['Bio relue', (s, f) => s.faits[1] && vu(s, 'cat', h('sae105/contenus/bio.txt')) === lu(f, h('sae105/contenus/bio.txt'))]
    ],
    [
      ['notes_jury.txt aux bons droits', droits('sae105/notes_jury.txt', '600')],
      ['partage.sh aux bons droits', droits('scripts/partage.sh', '755')],
      ['Droits contrôlés', s => s.faits[0] && s.faits[1] && vu(s, 'perms', h('sae105/notes_jury.txt')) === '600' && vu(s, 'perms', h('scripts/partage.sh')) === '755']
    ],
    [
      ['DocumentRoot cherché', used('grep')],
      ['Chemin enregistré', contient('sae105/docroot.txt', /\/var\/www\/html/)]
    ],
    [
      ['Page avec <h2>', contient(equipe, /<h2[\s>]/i)],
      ['Page testée', (s, f) => s.faits[0] && vu(s, 'curl', equipe) === lu(f, equipe)]
    ],
    [
      ['Script rendu exécutable', (s, f) => {
        const x = f.get(h('scripts/validation_finale.sh'));
        return !!x && +x.perms[0] % 2 === 1;
      }],
      ['Lancé en administrateur', s => !!s.flags.finalScriptDone]
    ],
  ];
  M.missions.slice(0, 18).forEach((m, i) => {
    const base = m.texte,
      setup = m.setup,
      check = m.check,
      items = SUIVI[i];
    const texte = s => `${base}\n  SUIVI :\n${items.map(([t], k) => `  ${k + 1}. ${t}  ${s.faits[k] ? '✅' : '☐'}`).join('\n')}\n`;
    m.setup = ctx => {
      if (setup) setup(ctx);
      ctx.state.faits = [];
      ctx.state.faitsMission = m.id;
      m.texte = texte(ctx.state);
    };
    m.check = c => {
      const s = c.state;
      if (s.faitsMission !== m.id) {
        s.faits = [];
        s.faitsMission = m.id;
      }
      items.forEach(([t, ok], k) => {
        if (s.faits[k] || !ok(s, c.fs, c)) return;
        s.faits[k] = true;
        void t;
        c.fs.writeFile(m.fichier, texte(s), 'etudiant');
      });
      return check(c);
    };
  });

  /* ---------- Tirage propre à chaque partie (missions 1 à 18) ---------- */
  M.tirage = () => {
    graine = 4243;
    const nom = (liste, ext = '') => pick(liste) + n(2, 99) + ext;
    return {
      'sae105': 'sae' + n(201, 699),
      'culture_numerique': nom(['culture_web', 'medias', 'numerique']),
      '.acces_labo.txt': nom(['.badge', '.cle', '.pass'], '.txt'),
      'KERNEL-42': pick(['PIXEL', 'CODEC', 'VECTEUR', 'TRAME']) + '-' + n(100, 999),
      'logo.png': nom(['embleme', 'visuel', 'icone'], '.png'),
      'logo_final.png': nom(['rendu', 'export', 'master'], '.png'),
      'banniere.jpg': nom(['entete', 'couverture', 'bandeau'], '.jpg'),
      'article_v1.txt': 'billet_v' + n(2, 9) + '.txt',
      'article.txt': nom(['edito', 'reportage', 'chronique'], '.txt'),
      'interview.mp3': nom(['podcast', 'entretien', 'micro'], '.mp3'),
      'rapport_old.txt': nom(['bilan_old', 'note_old'], '.txt'),
      'capture_temp.tmp': nom(['essai', 'cache'], '.tmp'),
      'archives_vides': nom(['boite_vide', 'stock_vide']),
      'ancien_projet': nom(['maquette_abandonnee', 'vieux_site']),
      'slogan.txt': nom(['devise', 'accroche'], '.txt'),
      'notes_jury.txt': nom(['avis_jury', 'deliberation'], '.txt'),
      'code_serveur.txt': nom(['activation', 'jeton'], '.txt'),
      'docroot.txt': nom(['racine_web', 'chemin_site'], '.txt'),
      'bio.txt': nom(['profil', 'portrait'], '.txt'),
      'stats_visites.txt': nom(['audience', 'frequentation'], '.txt'),
      'projet_v2': 'projet_v' + n(3, 99),
      '#a': pick(['600', '640', '400']),
      '#b': pick(['755', '750', '775']),
    };
  };
  const remplacer = (texte, paires) => {
    const cles = Object.keys(paires).filter(k => k[0] !== '#').sort((a, b) => b.length - a.length);
    if (!cles.length || typeof texte !== 'string') return texte;
    const re = new RegExp(cles.map(k => k.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')).join('|'), 'g');
    return texte.replace(re, k => paires[k]);
  };
  const ROLE = {
    '600': 'toi seul(e) : lire et écrire',
    '640': 'toi : lire et écrire ; ton groupe : lire ; les autres : rien',
    '400': 'toi seul(e) : lire, sans pouvoir écrire',
    '755': 'tous : lire et exécuter ; toi seul(e) : écrire',
    '750': 'toi : tout ; ton groupe : lire et exécuter ; les autres : rien',
    '775': 'toi et ton groupe : tout ; les autres : lire et exécuter'
  };

  M.missions.slice(0, 18).forEach(m => {
    const setup = m.setup,
      check = m.check,
      indices = m.indices,
      bravo = m.bravo;
    /* Les missions raisonnent sur les noms d'origine ; cette vue traduit vers les noms tirés. */
    const vue = (fs, state) => {
      const A = state.alea || {};
      const inverse = Object.fromEntries(Object.entries(A).filter(([k]) => k[0] !== '#').map(([k, v]) => [v, k]));
      const t = x => remplacer(x, A),
        u = x => remplacer(x, inverse);
      const droits = (p, v) => {
        const attendu = p.endsWith('notes_jury.txt') ? A['#a'] : p.endsWith('partage.sh') ? A['#b'] : null;
        if (!attendu) return v;
        const canon = p.endsWith('partage.sh') ? '755' : '600';
        return v === attendu ? canon : 'autre';
      };
      const view = new Proxy(fs, {
        get: (o, k) => typeof o[k] !== 'function' ? o[k] : (p, ...r) => {
          if (k === 'writeFile') r[0] = t(r[0]);
          const res = o[k](typeof p === 'string' ? t(p) : p, ...r);
          if (k !== 'get' || !res) return res;
          return {
            ...res,
            content: u(res.content),
            perms: droits(p, res.perms)
          };
        }
      });
      const st = new Proxy(state, {
        set: (o, k, val) => {
          o[k] = val;
          return true;
        },
        get: (o, k) => {
          if (k === 'catted') return {
            has: p => o.catted.has(t(p))
          };
          if (k === 'verif' && o.verif) return Object.fromEntries(Object.entries(o.verif).map(([g, val]) => [g, new Proxy(val, {
            get: (w, p) => g === 'perms' ? droits(p, w[t(p)]) : u(w[t(p)])
          })]));
          return o[k];
        }
      });
      return {
        fs: view,
        state: st,
        t,
        u,
        A
      };
    };
    const habiller = (v) => {
      m.indices = indices.map(v.t);
      m.bravo = v.t(bravo);
    };
    const enonce = (texte, v) => {
      if (m.id === 15 && v.A['#a']) texte = texte.replace(/→ CONFIDENTIEL[\s\S]*?les autres\n/, `→ ${ROLE[v.A['#a']]}\n`).replace(/→ script à partager[\s\S]*?l'écrire\n/, `→ ${ROLE[v.A['#b']]}\n`);
      return v.t(texte);
    };
    m.setup = ctx => {
      const v = vue(ctx.fs, ctx.state);
      setup({
        fs: v.fs,
        state: ctx.state
      });
      m.texte = enonce(m.texte, v);
      habiller(v);
    };
    m.check = c => {
      const v = vue(c.fs, c.state);
      const fsm = new Proxy(v.fs, {
        get: (o, k) => k !== 'writeFile' ? o[k] : (p, texte, qui) => c.fs.writeFile(p, enonce(texte, v), qui)
      });
      habiller(v);
      const ok = check({
        fs: fsm,
        state: v.state,
        cwd: v.u(c.cwd)
      });
      if (c.state.annonce) c.state.annonce = c.state.annonce.map(v.t);
      return ok;
    };
  });

})();
