/*
 * FICHIER : js/epreuves.js
 * CE QU'IL FAIT : Missions 19 à 53, progressives, aux valeurs fixes.
 * SA FONCTION : Génère les fichiers d'exercice et contrôle les résultats.
 */
/* Missions 19 à 53 : progressives, valeurs fixes. */
(() => {
  const node = typeof module !== 'undefined';
  const M = node ? require('./missions.js') : MISSIONS;
  const S = node ? require('./commands.js') : Shell;
  const H = '/home/etudiant';
  let graine = 1;
  const rnd = () => (graine = graine * 48271 % 2147483647) / 2147483647;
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

  if (node) {
    require('./nouvelles-commandes.js');
    require('./commandes-avancees.js');
    require('./manuels.js');
  }

  /* ---------- Fabriques d'objectifs : (dossier, créer, ctx, n°) ---------- */
  const norm = s => String(s ?? '').trim().split('\n').map(l => l.trim().replace(/\s+/g, ' ').replace(/(^| )[^ :]*\//, '$1')).join('\n');
  const L = a => a.join('\n') + '\n';
  const P = d => d.replace('~', H);
  const has = (c, p) => c.fs.isFile(P(p));
  const txt = (c, p) => has(c, p) ? c.fs.get(P(p)).content.trim() : null;
  const mode = (c, p, m) => !!c.fs.get(P(p)) && c.fs.get(P(p)).perms === m;
  const gens = () => mix(['alice', 'boris', 'chloe', 'diane', 'emma', 'farid', 'gael', 'hana']);
  const vals = () => [...new Set([...Array(n(10, 16))].map(() => n(1, 99999)))];
  const cadre = t => `╔${'═'.repeat(58)}╗\n  ${t}\n╚${'═'.repeat(58)}╝`;
  /* question : la réponse attendue est data.a */
  const Q = (hint, gen) => [(d, f, c, k) => {
    const [texte, cmd, a] = gen(d, f, c, k);
    return [texte, [cmd, `reponse ${k} ${a}`], {
      a: String(a).toLowerCase()
    }];
  }, hint, (c, p, d, k) => c.state.reps[k - 1] === p.a];
  /* fichier à produire */
  const W = (hint, gen) => [(d, f, c, k) => {
    const out = `res${k}.txt`,
      [texte, cmd, t] = gen(d, f, c, k);
    return [`${texte} Résultat attendu dans ${out}.`, [`${cmd} > ${d}/${out}`], {
      t
    }];
  }, hint, (c, p, d, k) => norm(txt(c, `${d}/res${k}.txt`)) === norm(p.t)];
  const liste = (f, k, a) => {
    f(`l${k}.txt`, L(a));
    return `l${k}.txt`;
  };

  const tri = () => W('sort', (d, f, c, k) => {
    const u = gens(),
      x = liste(f, k, u);
    return [`Range ${x} par ordre alphabétique.`, `sort ${d}/${x}`, [...u].sort().join('\n')];
  });
  const triNum = inv => W(inv ? 'sort -n -r' : 'sort -n', (d, f, c, k) => {
    const v = vals(),
      x = liste(f, k, v);
    return [`Range les nombres de ${x} ${inv ? 'du plus grand au plus petit' : 'du plus petit au plus grand'}.`, `sort -n ${inv ? '-r ' : ''}${d}/${x}`, [...v].sort((a, b) => inv ? b - a : a - b).join('\n')];
  });
  const extreme = max => Q('sort -n', (d, f, c, k) => {
    const v = vals(),
      x = liste(f, k, v);
    return [`Quelle est la plus ${max ? 'grande' : 'petite'} valeur de ${x} ?`, `sort -n ${d}/${x} | ${max ? 'tail' : 'head'} -n 1`, Math[max ? 'max' : 'min'](...v)];
  });
  const sansDoublon = () => W('sort | uniq', (d, f, c, k) => {
    const u = gens().slice(0, n(3, 6)),
      x = liste(f, k, mix(u.concat(u)));
    return [`Garde chaque nom de ${x} une seule fois, triés.`, `sort ${d}/${x} | uniq`, [...u].sort().join('\n')];
  });
  const distincts = () => Q('sort | uniq | wc -l', (d, f, c, k) => {
    const u = gens().slice(0, n(2, 8)),
      x = liste(f, k, mix(u.concat(u.slice(0, 2))));
    return [`Combien de noms différents dans ${x} ?`, `sort ${d}/${x} | uniq | wc -l`, u.length];
  });
  const favori = () => Q('uniq -c', (d, f, c, k) => {
    const u = gens(),
      x = liste(f, k, mix(Array(n(12, 20)).fill(u[0]).concat(Array(n(5, 11)).fill(u[1]), Array(n(1, 4)).fill(u[2]))));
    return [`Quel nom revient le plus dans ${x} ?`, `sort ${d}/${x} | uniq -c | sort -n`, u[0]];
  });
  const envers = () => Q('tr', (d, f, c, k) => {
    const m = mot() + n(10, 999),
      x = liste(f, k, [
        [...m].join('_')
      ]);
    return [`Le message de ${x} est brouillé par des « _ ». Que dit-il ?`, `tr -d '_' < ${d}/${x}`, m];
  });
  const maj = () => W('tr', (d, f, c, k) => {
    const m = `${mot()} ${mot()}`,
      x = liste(f, k, [m]);
    return [`Mets le texte de ${x} en majuscules.`, `cat ${d}/${x} | tr 'a-z' 'A-Z'`, m.toUpperCase()];
  });
  const souligne = () => W('tr', (d, f, c, k) => {
    const a = mot(),
      b = mot() + n(2, 9),
      x = liste(f, k, [`${a} ${b}`]);
    return [`Dans ${x}, remplace l’espace par _.`, `cat ${d}/${x} | tr ' ' '_'`, `${a}_${b}`];
  });
  const cesar = () => Q('tr', (d, f, c, k) => {
    const s = n(2, 6),
      az = 'abcdefghijklmnopqrstuvwxyz',
      m = mot(),
      x = liste(f, k, [
        [...m].map(y => az[(az.indexOf(y) + s) % 26]).join('')
      ]);
    return [`Le mot de ${x} est décalé de ${s} lettres. Quel est-il ?`, `cat ${d}/${x} | tr '${az[s]}-za-${az[s - 1]}' 'a-z'`, m];
  });
  const colonne = (sep, col) => W('cut', (d, f, c, k) => {
    const u = gens(),
      rows = u.map(x => [x, mot(), 'v' + n(1, 99)]),
      x = liste(f, k, rows.map(r => r.join(sep)));
    return [`Extrais la colonne ${col} de ${x}.`, `cut -d'${sep}' -f${col} ${d}/${x}`, rows.map(r => r[col - 1]).join('\n')];
  });
  const jour = () => Q('cal', () => {
    const j = n(1, 28),
      m = n(1, 12),
      s = ['dimanche', 'lundi', 'mardi', 'mercredi', 'jeudi', 'vendredi', 'samedi'][new Date(2027, m - 1, j).getDay()];
    return [`Quel jour de la semaine tombe le ${j}/${m}/2027 ?`, `cal ${m} 2027`, s];
  });
  const pid = nom => Q('ps', (d, f, c) => [`Quel est le PID du processus ${nom} ?`, 'ps', c.state.procs.find(p => p.nom === nom).pid]);
  const psFichier = () => [(d, f, c, k) => [`Enregistre la liste des processus dans res${k}.txt.`, [`ps > ${d}/res${k}.txt`], {}], 'ps >', (c, p, d, k) => (txt(c, `${d}/res${k}.txt`) || '').includes('PID')];
  const stop = (nom, force) => [(d, f, c) => [force ? `${nom} refuse de s’arrêter normalement : force-le.` : `Arrête ${nom === 'spam' ? 'tous les processus spam' : 'le processus ' + nom}.`, [`kill ${force ? '-9 ' : ''}${c.state.procs.filter(p => p.nom === nom).map(p => p.pid).join(' ')}`], {}], force ? 'kill -9' : 'kill', c => !c.state.procs.some(p => p.nom === nom)];
  const droit = (depart, attendu, consigne, mo) => [(d, f, c, k) => {
    const x = `s${k}.sh`;
    f(x, 'echo ok\n');
    c.fs.chmod(P(`${d}/${x}`), depart, 'etudiant');
    return [`${x} : ${consigne}.`, [`chmod ${mo} ${d}/${x}`], {}];
  }, 'chmod', (c, p, d, k) => mode(c, `${d}/s${k}.sh`, attendu)];
  const lireDroit = () => Q('ls -l', (d, f, c, k) => {
    const m = `${pick([4, 5, 6, 7])}${pick([0, 1, 4, 5, 6, 7])}${pick([0, 1, 4, 5])}`;
    f(`s${k}.sh`, 'x\n');
    c.fs.chmod(P(`${d}/s${k}.sh`), m, 'etudiant');
    return [`Quel est le code à 3 chiffres des droits de s${k}.sh ?`, `ls -l ${d}`, m];
  });
  const range = ext => [(d, f, c, k) => {
    [1, 2, 3].forEach(i => f(`f${k}_${i}.${ext}`, 'x\n'));
    f(`dos${k}/.keep`, '');
    return [`Déplace tous les fichiers .${ext} dans dos${k}/.`, [`mv ${d}/*.${ext} ${d}/dos${k}`], {
      ext
    }];
  }, 'mv et *', (c, p, d, k) => [1, 2, 3].every(i => has(c, `${d}/dos${k}/f${k}_${i}.${p.ext}`) && !has(c, `${d}/f${k}_${i}.${p.ext}`))];
  const purge = () => [(d, f, c, k) => {
    ['a', 'b', 'c'].forEach(i => f(`tmp${k}_${i}`, 'x\n'));
    f(`garde${k}`, 'x\n');
    return [`Supprime les fichiers tmp${k}_ et garde garde${k}.`, [`rm ${d}/tmp${k}_*`], {}];
  }, 'rm et *', (c, p, d, k) => has(c, `${d}/garde${k}`) && ['a', 'b', 'c'].every(i => !has(c, `${d}/tmp${k}_${i}`))];
  const trouve = () => Q('find -name', (d, f, c, k) => {
    const s = mot() + k;
    f(`sous/${s}/cible${k}.dat`, 'x\n');
    return [`Dans quel dossier se cache cible${k}.dat (nom seul) ?`, `find ${d} -name "cible${k}.dat"`, s];
  });
  const compte = () => Q('grep | wc -l', (d, f, c, k) => {
    const q = n(3, 40),
      x = liste(f, k, mix(Array(q).fill('erreur disque').concat(Array(8).fill('ok'))));
    return [`Combien de lignes de ${x} contiennent erreur ?`, `grep erreur ${d}/${x} | wc -l`, q];
  });

  /* ---------- 20 missions : [titre, récit, objectifs] ---------- */
  /* Journal aléatoire : chaque personne a un nombre d’erreurs différent (pas d’égalité). */
  const journal = (f, k) => {
    const u = gens().slice(0, 5),
      nb = mix([...Array(14)].map((_, i) => i + 2)).slice(0, 5);
    const lignes = mix(u.flatMap((x, i) => [...Array(nb[i])].map(() => `${x};erreur;${pick(['web', 'son', 'video'])}`).concat([...Array(n(3, 20))].map(() => `${x};ok;${pick(['web', 'son', 'video'])}`))));
    f(`j${k}.csv`, L(lignes));
    return {
      x: `j${k}.csv`,
      lignes,
      top: u.map((x, i) => [x, nb[i]]).sort((a, b) => b[1] - a[1])
    };
  };
  const compter = a => [...new Set(a)].sort().map(v => `${String(a.filter(y => y === v).length).padStart(4)} ${v}`);
  /* Exercices sur journal : sortie attendue calculée à partir des données. */
  const TQ = (consigne, etapes, calc) => Q('| (man tube)', (d, f, c, k) => {
    const j = journal(f, k);
    return [consigne.replace('%', j.x), etapes.replace('%', `${d}/${j.x}`), calc(j)];
  });
  const TW = (consigne, etapes, calc) => W('| (man tube)', (d, f, c, k) => {
    const j = journal(f, k);
    return [consigne.replace('%', j.x), etapes.replace('%', `${d}/${j.x}`), calc(j).join('\n').trim()];
  });
  const err = j => j.lignes.filter(l => l.includes('erreur'));
  const col = (a, i) => a.map(l => l.split(';')[i]);

  /* Prérequis des tubes : sort, uniq, cut, une commande à la fois. */
  const doublons = () => {
    const u = gens().slice(0, n(4, 7)).sort();
    return u.map(x => [x, n(1, 9)]);
  };
  const deplier = d => d.flatMap(([x, q]) => Array(q).fill(x));
  const U = (consigne, opt, calc) => W(`uniq${opt}`, (d, f, c, k) => {
    const t = doublons(),
      x = liste(f, k, deplier(t));
    return [consigne.replace('%', x), `uniq${opt} ${d}/${x}`, calc(t)];
  });
  const fiches = (f, k, sep) => {
    const rows = gens().slice(0, n(5, 8)).map(x => [x, pick(['web', 'son', 'video']) + n(1, 9), String(n(100, 999))]);
    return {
      x: liste(f, k, rows.map(r => r.join(sep))),
      rows
    };
  };
  const C = (sep, col) => W('cut', (d, f, c, k) => {
    const t = fiches(f, k, sep);
    return [`${t.x} est découpé par « ${sep} ». Garde seulement la colonne ${col}.`, `cut -d'${sep}' -f${col} ${d}/${t.x}`, t.rows.map(r => r[col - 1]).join('\n')];
  });

  /* ---------- Missions 52 et 53 ---------- */
  const tape = (c, cmd) => c.state.history.slice(c.state.h0).some(l => new RegExp(`(^|\\|)\\s*${cmd}(\\s|$)`).test(l));
  const avec = (cmd, [gen, hint, ok]) => [gen, hint, (c, p, d, k) => tape(c, cmd) && ok(c, p, d, k)];
  const choix = (c, p) => has(c, p) ? txt(c, p).split('\n') : [];
  const parmi = (l, src, nb) => l.length === nb && new Set(l).size === nb && l.every(x => src.includes(x));
  const clips = (f, k) => {
    const u = gens().slice(0, 6),
      t = mix([10, 15, 20, 45, 50, 60]);
    f(`c${k}.csv`, L(u.map((x, i) => `${x};${t[i]}`)));
    return {
      x: `c${k}.csv`,
      noms: u,
      longs: u.filter((_, i) => t[i] > 30)
    };
  };
  const numeroter = () => avec('nl', W('nl', (d, f, c, k) => {
    const u = gens(),
      x = liste(f, k, u);
    return [`Numérote les lignes du script ${x}.`, `nl ${d}/${x}`, u.map((v, i) => `${String(i + 1).padStart(6)}\t${v}`).join('\n').trim()];
  }));
  const garder = () => avec('tee', [(d, f, c, k) => {
    const u = gens(),
      x = liste(f, k, u);
    return [`Affiche ${x} trié et enregistre-le en même temps dans res${k}.txt.`, [`sort ${d}/${x} | tee ${d}/res${k}.txt`], {
      t: [...u].sort().join('\n')
    }];
  }, 'tee', (c, p, d, k) => txt(c, `${d}/res${k}.txt`) === p.t]);
  const comparer = () => avec('diff', Q('diff', (d, f, c, k) => {
    const u = gens(),
      v = [...u];
    v[n(0, 7)] = 'igor';
    f(`v1_${k}.txt`, L(u));
    f(`v2_${k}.txt`, L(v));
    return [`Quel nom est nouveau dans v2_${k}.txt par rapport à v1_${k}.txt ?`, `diff ${d}/v1_${k}.txt ${d}/v2_${k}.txt`, 'igor'];
  }));
  const peser = () => avec('du', Q('du -b', (d, f, c, k) => {
    const u = gens().slice(0, 4),
      t = mix([20, 40, 80, 160]);
    u.forEach((x, i) => f(`r${k}/${x}.raw`, 'x'.repeat(t[i])));
    return [`Quel fichier de r${k} est le plus lourd (nom complet) ?`, `du -b ${d}/r${k}/*`, u[t.indexOf(160)] + '.raw'];
  }));
  const inspecter = () => avec('stat', Q('stat', (d, f, c, k) => {
    const m = pick(['600', '640', '755']);
    f(`m${k}.sh`, 'x\n');
    c.fs.chmod(P(`${d}/m${k}.sh`), m, 'etudiant');
    return [`Quels sont les droits de m${k}.sh (3 chiffres) ?`, `stat ${d}/m${k}.sh`, m];
  }));
  const nommer = () => avec('basename', Q('basename', (d, f, c, k) => {
    const m = mot() + k;
    f(`p${k}/${m}.mp4`, 'x\n');
    return [`Avec basename, retire le chemin et l’extension de p${k}/${m}.mp4. Quel nom reste-t-il ?`, `basename ${d}/p${k}/${m}.mp4 .mp4`, m];
  }));
  const colonneAwk = () => avec('awk', W('awk', (d, f, c, k) => {
    const j = clips(f, k);
    return [`Extrais les noms (colonne 1) de ${j.x}.`, `awk -F';' '{print $1}' ${d}/${j.x}`, j.noms.join('\n')];
  }));
  const seuil = () => avec('awk', W('awk', (d, f, c, k) => {
    const j = clips(f, k);
    return [`Dans ${j.x}, garde les noms dont la durée (colonne 2) dépasse 30.`, `awk -F';' '$2 > 30 {print $1}' ${d}/${j.x}`, j.longs.join('\n')];
  }));
  const nettoyer = () => avec('xargs', [(d, f, c, k) => {
    const t = ['a', 'b', 'c'].map(i => `${P(d)}/old${k}_${i}`);
    [...t, `${P(d)}/bon${k}`].forEach(p => f(p.slice(P(d).length + 1), 'x\n'));
    f(`jeter${k}.txt`, L(t));
    return [`Supprime les fichiers listés dans jeter${k}.txt avec xargs.`, [`cat ${d}/jeter${k}.txt | xargs rm`], {
      t
    }];
  }, 'xargs', (c, p, d, k) => p.t.every(x => !c.fs.exists(x)) && has(c, `${d}/bon${k}`)]);
  const tirer = () => avec('head', [(d, f, c, k) => {
    const u = gens(),
      x = liste(f, k, u);
    return [`Garde les 3 premiers noms de ${x} dans res${k}.txt.`, [`head -n 3 ${d}/${x} > ${d}/res${k}.txt`], {
      u
    }];
  }, 'head -n', (c, p, d, k) => parmi(choix(c, `${d}/res${k}.txt`), p.u, 3)]);
  const enchainer = () => avec('tee', avec('sort', avec('awk', [(d, f, c, k) => {
    const j = clips(f, k);
    return [`Garde les noms de ${j.x} de durée supérieure à 30, range-les, puis affiche et enregistre dans res${k}.txt.`, [`awk -F';' '$2 > 30 {print $1}' ${d}/${j.x} | sort | tee ${d}/res${k}.txt`], {
      l: j.longs
    }];
  }, "| (awk, sort, tee)", (c, p, d, k) => parmi(choix(c, `${d}/res${k}.txt`), p.l, p.l.length)])));

  const MISSIONS20 = [
    ...(node ? require('./jokers.js') : JOKERS_MISSIONS),
    ['Apprendre sort', 'Première commande à maîtriser avant les tubes : sort. Lis man sort, puis avance objectif par objectif.', [
      tri(), triNum(), triNum(true), extreme(true),
      W('sort -r', (d, f, c, k) => {
        const u = gens(),
          x = liste(f, k, u);
        return [`Range ${x} dans l’ordre alphabétique inverse.`, `sort -r ${d}/${x}`, [...u].sort().reverse().join('\n')];
      }),
      extreme(false),
    ]],
    ['Apprendre uniq', 'uniq retire les lignes identiques voisines. Ici les fichiers sont déjà triés, sauf au dernier objectif. Lis man uniq.', [
      U('Garde chaque nom de % une seule fois.', '', t => t.map(r => r[0]).join('\n')),
      U('Compte combien de fois chaque nom apparaît dans %.', ' -c', t => t.map(([x, q]) => `${String(q).padStart(4)} ${x}`).join('\n').trim()),
      U('Garde la liste sans doublon de %.', '', t => t.map(r => r[0]).join('\n')),
      Q('uniq -c', (d, f, c, k) => {
        const t = doublons();
        t[n(0, t.length - 1)][1] = n(12, 20);
        const x = liste(f, k, deplier(t));
        return [`Quel nom est le plus répété dans ${x} ?`, `uniq -c ${d}/${x}`, t.reduce((a, b) => b[1] > a[1] ? b : a)[0]];
      }),
      [(d, f, c, k) => {
        const u = gens().slice(0, n(3, 6)),
          x = liste(f, k, mix(u.concat(u)));
        return [`${x} n’est PAS trié. Trie-le dans t${k}.txt, puis mets les noms sans doublon dans res${k}.txt.`, [`sort ${d}/${x} > ${d}/t${k}.txt`, `uniq ${d}/t${k}.txt > ${d}/res${k}.txt`], {
          t: [...u].sort().join('\n')
        }];
      }, 'sort puis uniq', (c, p, d, k) => txt(c, `${d}/res${k}.txt`) === p.t],
    ]],
    ['Apprendre cut', 'cut garde une colonne. -d indique le séparateur, -f le numéro de colonne. Lis man cut.', [
      C(',', 1), C(',', 2), C(';', 3), C(':', 2),
      Q('cut', (d, f, c, k) => {
        const t = fiches(f, k, ','),
          i = n(0, t.rows.length - 1);
        return [`Dans ${t.x}, quel est le numéro (colonne 3) de ${t.rows[i][0]} ?`, `cut -d, -f3 ${d}/${t.x}`, t.rows[i][2]];
      }),
      [(d, f, c, k) => {
        const t = fiches(f, k, ';');
        return [`Extrais les noms (colonne 1) de ${t.x} dans t${k}.txt, puis trie-les dans res${k}.txt.`, [`cut -d';' -f1 ${d}/${t.x} > ${d}/t${k}.txt`, `sort ${d}/t${k}.txt > ${d}/res${k}.txt`], {
          t: t.rows.map(r => r[0]).sort().join('\n')
        }];
      }, 'cut puis sort', (c, p, d, k) => txt(c, `${d}/res${k}.txt`) === p.t],
    ]],
    ['Premier tuyau', 'Tu débutes avec le symbole |. Commence par lire : man tube. Ici, deux commandes suffisent.', [
      TQ('Combien de lignes compte % ?', 'cat % | wc -l', j => j.lignes.length),
      TQ('Quelle est la première ligne de % une fois triée ?', 'sort % | head -n 1', j => [...j.lignes].sort()[0]),
      TQ('Quelle est la dernière ligne de % une fois triée ?', 'sort % | tail -n 1', j => [...j.lignes].sort().pop()),
      TW('Garde les 3 premières lignes de % triées.', 'sort % | head -n 3', j => [...j.lignes].sort().slice(0, 3)),
      TQ('Quelle est la ligne 7 de % ?', 'head -n 7 % | tail -n 1', j => j.lignes[6]),
    ]],
    ['Filtrer puis agir', 'grep garde certaines lignes ; le tube les transmet à la suite.', [
      TQ('Combien de lignes de % contiennent erreur ?', 'grep erreur % | wc -l', j => err(j).length),
      TQ('Combien de lignes de % contiennent ok ?', 'grep ok % | wc -l', j => j.lignes.length - err(j).length),
      TW('Garde les lignes erreur de %, triées.', 'grep erreur % | sort', j => err(j).sort()),
      TW('Garde les 4 dernières lignes erreur de %.', 'grep erreur % | tail -n 4', j => err(j).slice(-4)),
      TQ('Combien de lignes de % contiennent à la fois erreur et web ?', 'grep erreur % | grep web | wc -l', j => err(j).filter(l => l.includes('web')).length),
    ]],
    ['Colonnes en chaîne', 'Les journaux ont trois colonnes séparées par ; : nom, statut, service. Découpe, puis trie.', [
      TW('Liste chaque nom de % une seule fois.', "cut -d';' -f1 % | sort | uniq", j => [...new Set(col(j.lignes, 0))].sort()),
      TW('Liste chaque service de % une seule fois.', "cut -d';' -f3 % | sort | uniq", j => [...new Set(col(j.lignes, 2))].sort()),
      TQ('Combien de services différents dans % ?', "cut -d';' -f3 % | sort | uniq | wc -l", j => new Set(col(j.lignes, 2)).size),
      TW('Pour chaque statut de %, affiche le nombre de lignes puis le statut.', "cut -d';' -f2 % | sort | uniq -c", j => compter(col(j.lignes, 2 - 1))),
      TW('Écris les noms de %, sans doublon, en majuscules.', "cut -d';' -f1 % | sort | uniq | tr 'a-z' 'A-Z'", j => [...new Set(col(j.lignes, 0))].sort().map(x => x.toUpperCase())),
    ]],
    ['Les classements', 'Compter puis classer : c’est l’enchaînement le plus utile. Avance étape par étape.', [
      TQ('Dans %, qui a le plus de lignes erreur ?', "grep erreur % | cut -d';' -f1 | sort | uniq -c | sort -n | tail -n 1", j => j.top[0][0]),
      TQ('Dans %, qui a le moins de lignes erreur ?', "grep erreur % | cut -d';' -f1 | sort | uniq -c | sort -n | head -n 1", j => j.top[4][0]),
      TQ('Dans %, qui est deuxième pour le nombre d’erreurs ?', "grep erreur % | cut -d';' -f1 | sort | uniq -c | sort -n -r | head -n 2 | tail -n 1", j => j.top[1][0]),
      TW('Fais le podium de % : les 3 personnes ayant le plus d’erreurs, avec leur nombre, en ordre décroissant.', "grep erreur % | cut -d';' -f1 | sort | uniq -c | sort -n -r | head -n 3", j => j.top.slice(0, 3).map(([x, q]) => `${String(q).padStart(4)} ${x}`)),
      TQ('Combien de personnes différentes ont une erreur dans % ?', "grep erreur % | cut -d';' -f1 | sort | uniq | wc -l", () => 5),
    ]],
    ['Maître des tubes', 'Dernière étape : à toi de choisir les commandes et leur ordre.', [
      TQ('Écris en majuscules le nom de la personne qui a le plus d’erreurs dans %.', "grep erreur % | cut -d';' -f1 | sort | uniq -c | sort -n | tail -n 1 | tr 'a-z' 'A-Z'", j => j.top[0][0].toUpperCase()),
      TW('Noms ayant une erreur dans %, en majuscules, sans doublon, ordre inverse.', "grep erreur % | cut -d';' -f1 | sort -r | uniq | tr 'a-z' 'A-Z'", j => [...new Set(col(err(j), 0))].sort().reverse().map(x => x.toUpperCase())),
      TQ('Dans %, quel service compte le plus de lignes ? (en cas d’égalité, le dernier du classement)', "cut -d';' -f3 % | sort | uniq -c | sort -n | tail -n 1", j => compter(col(j.lignes, 2)).sort((a, b) => parseFloat(a) - parseFloat(b)).pop().trim().split(' ')[1]),
      TW('Les 2 personnes ayant le moins d’erreurs dans %, avec leur nombre, en ordre croissant.', "grep erreur % | cut -d';' -f1 | sort | uniq -c | sort -n | head -n 2", j => j.top.slice(3).reverse().map(([x, q]) => `${String(q).padStart(4)} ${x}`)),
      TQ('Combien de lignes de % concernent une erreur de video ou de son, sans web ?', 'grep erreur % | grep -v web | wc -l', j => err(j).filter(l => !l.includes('web')).length),
    ]],
    ['Le registre du club', 'Les inscriptions du club sont en désordre. Une commande sait ranger les lignes : man sort.', [tri(), tri(), triNum(), compte(), tri(), extreme(true)]],
    ['Le classement', 'Les scores du tournoi arrivent en vrac. Comparer des nombres demande une option de sort.', [triNum(), triNum(true), extreme(true), extreme(false), triNum(true), tri()]],
    ['Les bulletins en double', 'Des votes ont été saisis plusieurs fois. Découvre man uniq, et le tube |.', [sansDoublon(), distincts(), sansDoublon(), triNum(), distincts(), tri()]],
    ['Le dépouillement', 'Il faut maintenant compter les voix.', [favori(), distincts(), favori(), sansDoublon(), extreme(true), favori()]],
    ['Le miroir', 'Des messages ont été brouillés : man tr.', [envers(), envers(), tri(), envers(), compte(), envers()]],
    ['La charte graphique', 'Les titres doivent suivre la charte. man tr explique comment remplacer des caractères.', [maj(), souligne(), maj(), envers(), souligne(), sansDoublon()]],
    ['Messages codés', 'Un camarade chiffre ses notes en décalant les lettres. tr peut les décoder.', [cesar(), maj(), cesar(), envers(), cesar(), favori()]],
    ['L’annuaire', 'Les fiches sont rangées en colonnes : man cut.', [colonne(',', 1), colonne(',', 2), colonne(':', 1), colonne(';', 3), tri(), colonne(':', 2)]],
    ['Le planning', 'Il faut fixer des dates de livraison : man cal.', [jour(), jour(), colonne(',', 2), jour(), triNum(), jour()]],
    ['La salle des machines', 'Le serveur travaille beaucoup. Regarde ce qui tourne : man ps.', [pid('encodeur'), psFichier(), pid('backup'), compte(), pid('traceur'), psFichier()]],
    ['Les intrus', 'Des programmes inutiles ralentissent tout : man kill.', [pid('encodeur'), stop('sync_bot'), stop('spam'), psFichier(), stop('traceur'), pid('backup')]],
    ['Les récalcitrants', 'Certains programmes ignorent une simple demande d’arrêt.', [stop('mineur', true), stop('sync_bot'), pid('encodeur'), stop('zombie', true), stop('spam'), psFichier()]],
    ['Les premières serrures', 'Des scripts ont de mauvais droits : man chmod.', [droit('644', '744', 'toi seul dois pouvoir l’exécuter', 'u+x'), droit('666', '644', 'retire l’écriture au groupe et aux autres', 'go-w'), lireDroit(), droit('644', '640', 'les autres ne doivent plus le lire', 'o-r'), droit('644', '755', 'tout le monde doit pouvoir l’exécuter', 'a+x'), lireDroit()]],
    ['Le coffre', 'Fixe des droits exacts, avec = ou avec des chiffres.', [droit('644', '750', 'toi tout, groupe lire et exécuter, autres rien', 'u=rwx,g=rx,o='), droit('644', '600', 'toi seul : lire et écrire', '600'), lireDroit(), droit('777', '640', 'droits rw- r-- ---', '640'), droit('600', '664', 'droits rw- rw- r--', '664'), droit('644', '700', 'tous les droits pour toi seul', '700')]],
    ['Ranger par familles', 'Trop de fichiers pour les nommer un par un. Le secret : eastereeg.', [range('mp3'), range('svg'), purge(), range('mov'), purge(), compte()]],
    ['La chasse aux fichiers', 'Des fichiers se cachent dans les sous-dossiers : man find.', [trouve(), trouve(), range('png'), trouve(), purge(), trouve()]],
    ['L’enquête', 'Le journal du serveur cache des indices : combine tes outils.', [compte(), favori(), colonne(' ', 2), trouve(), cesar(), distincts()]],
    ['La sauvegarde', 'Avant la mise à jour, fais le tri et protège ce qui compte.', [purge(), droit('644', '600', 'protège-le : lecture et écriture pour toi seul', '600'), sansDoublon(), range('bak'), psFichier(), lireDroit()]],
    ['L’astreinte', 'Tu es de garde cette nuit : le serveur compte sur toi.', [stop('mineur', true), compte(), droit('644', '744', 'rends-le exécutable pour toi', 'u+x'), stop('spam'), extreme(true), jour()]],
    ['La mise en production', 'Dernier jour : livre un projet propre, rangé et sécurisé.', [colonne(',', 1), favori(), cesar(), range('css'), droit('600', '755', 'droits rwx r-x r-x', '755'), stop('zombie', true)]],
  ];

  /* ---------- Missions 39 et 40 : synthèse de toutes les commandes ---------- */
  const fait = (hint, gen, ok) => [(d, f, c, k) => {
    const [texte, sol, data] = gen(d, f, c, k);
    return [texte, sol, data || {}];
  }, hint, ok];
  const sortie = (hint, cmd, consigne, verifie) => fait(hint, (d, f, c, k) => [`${consigne} dans res${k}.txt.`, [`${cmd(d)} > ${d}/res${k}.txt`]], (c, p, d, k) => verifie(txt(c, `${d}/res${k}.txt`) || '', d));
  const svc = (action, etat) => fait('sudo systemctl', () => [`${action === 'stop' ? 'Arrête' : 'Démarre'} le service apache2.`, [`sudo systemctl ${action} apache2`]], c => c.state.services.apache2 === etat);

  MISSIONS20.push(['Le grand audit', 'Première moitié de l’examen final : inspecte le serveur et prépare le terrain. Aucune commande n’est donnée.', [
    fait('cd', d => [`Place-toi dans ${d}.`, [`cd ${d}`]], (c, p, d) => c.cwd === P(d)),
    sortie('pwd >', () => 'pwd', 'Écris le chemin du dossier courant', t => t.startsWith('/home')),
    sortie('whoami >', () => 'whoami', 'Écris ton nom d’utilisateur', t => t === 'etudiant'),
    sortie('hostname >', () => 'hostname', 'Écris le nom de la machine', t => /^[\w.()-]+$/.test(t)),
    fait('mkdir -p', d => [`Crée le dossier audit/2027 dans ${d}.`, [`mkdir -p ${d}/audit/2027`]], (c, p, d) => c.fs.exists(P(d) + '/audit/2027')),
    fait('touch', d => ['Crée le fichier vide audit/journal.txt.', [`touch ${d}/audit/journal.txt`]], (c, p, d) => has(c, d + '/audit/journal.txt')),
    fait('cp', (d, f) => {
      f('modele.txt', 'modele\n');
      return ['Copie modele.txt dans audit/.', [`cp ${d}/modele.txt ${d}/audit`]];
    }, (c, p, d) => has(c, d + '/audit/modele.txt')),
    sortie('tree >', d => `tree ${d}`, 'Écris l’arbre de ton dossier de mission', t => t.includes('audit')),
    sortie('ls -a >', d => `ls -a ${d}`, 'Écris la liste des fichiers, cachés compris,', t => t.includes('modele.txt')),
    trouve(), compte(), colonne(',', 2), triNum(true),
    fait('sudo apt update', () => ['Rafraîchis la liste des paquets.', ['sudo apt update']], c => !!c.state.flags.aptUpdated),
    svc('stop', 'stopped'),
  ]]);
  MISSIONS20.push(['L’examen final', 'Seconde moitié : remets le serveur en service et livre ton travail.', [
    svc('start', 'running'),
    sortie('curl >', () => 'curl localhost', 'Teste le site et enregistre la page', t => t.includes('<')),
    fait('nano', (d, f) => {
      const m = mot() + n(10, 99);
      f('note.txt', '');
      return [`Avec l’éditeur, écris le mot ${m} dans ${d}/note.txt.`, [`nano ${d}/note.txt`, {
        contenu: m + '\n'
      }], {
        m
      }];
    }, (c, p, d) => txt(c, d + '/note.txt') === p.m),
    fait('echo >>', (d, f) => {
      f('suivi.txt', 'debut\n');
      return ['Ajoute la ligne fin à suivi.txt sans l’écraser.', [`echo fin >> ${d}/suivi.txt`]];
    }, (c, p, d) => txt(c, d + '/suivi.txt') === 'debut\nfin'),
    Q('head | tail', (d, f, c, k) => {
      const u = gens(),
        x = liste(f, k, u);
      return [`Quel est le 3e nom de ${x} ?`, `head -n 3 ${d}/${x} | tail -n 1`, u[2]];
    }),
    distincts(), envers(), cesar(), jour(), pid('encodeur'), stop('mineur', true), stop('spam'),
    droit('644', '750', 'toi tout, groupe lire et exécuter, autres rien', '750'),
    fait('rmdir', (d, f) => {
      f('vide/.k', '');
      return ['Vide puis supprime le dossier vide/ (il contient un fichier caché .k).', [`rm ${d}/vide/.k`, `rmdir ${d}/vide`]];
    }, (c, p, d) => !c.fs.exists(P(d) + '/vide')),
    fait('mv', (d, f) => {
      f('brouillon.txt', 'x\n');
      return ['Renomme brouillon.txt en final.txt.', [`mv ${d}/brouillon.txt ${d}/final.txt`]];
    }, (c, p, d) => has(c, d + '/final.txt') && !has(c, d + '/brouillon.txt')),
    sortie('date >', () => 'date', 'Écris la date du jour', t => /\d{4}/.test(t)),
    sortie('history >', () => 'history', 'Écris l’historique de tes commandes', t => t.includes('history')),
  ]]);

  /* Missions 52 et 53, après l’examen final (les anciens numéros ne changent pas). */
  MISSIONS20.push(['Inspecter les rushs', 'La post-production commence : contrôle les fichiers du tournage avant le montage.', [
      numeroter(), garder(), comparer(), peser(), inspecter(), nommer(),
    ]],
    ['Automatiser le montage', 'Dernier défi : laisse le terminal faire le travail répétitif.', [
      colonneAwk(), seuil(), nettoyer(), tirer(), enchainer(),
    ]]);

  MISSIONS20.forEach(([titre, recit, objectifs], i) => {
    const num = 19 + i,
      d = `~/labo/m${num}`;
    const indices = k => [`Objectif ${k + 1} : pense à ${objectifs[k][1]}.`, `Lis le manuel : man ${objectifs[k][1].split(' ')[0]}`, `Forme : ${objectifs[k][1]}. Les fichiers sont dans ${d}.`];
    const texte = s => `${cadre(`MISSION ${num} — ${titre.toUpperCase()}`)}\n\n${recit}\nLes fichiers sont dans ${d}.\n\n  OBJECTIFS :\n${s.p.map((p, k) => `  ${k + 1}. ${p.consigne}  ${s.faits[k] ? '✅' : '☐'}`).join('\n')}\n\n  💡 Pour répondre à une question : reponse <numéro> <valeur>\n`;
    const m = {
      id: num,
      titre,
      objectifs: objectifs.length,
      fichier: `${H}/missions/mission_${num}.txt`,
      texte: '',
      indices: indices(0),
      setup(ctx) {
        graine = num * 7919 + 1;
        const {
          fs,
          state
        } = ctx;
        fs.mkdir(P(d), 'etudiant', true);
        const f = (nom, contenu) => {
          const p = `${P(d)}/${nom}`;
          fs.mkdir(p.slice(0, p.lastIndexOf('/')), 'etudiant', true);
          fs.writeFile(p, contenu, 'etudiant');
        };
        const base = n(100, 800);
        state.procs = mix(['bash', 'apache2', 'encodeur', 'backup', 'sync_bot', 'traceur', 'mineur', 'zombie', 'spam', 'spam', 'spam']).map((nom, j) => ({
          nom,
          pid: base + j * 10 + n(0, 8),
          tetu: nom === 'mineur' || nom === 'zombie'
        }));
        if (fs.exists(P(d))) fs.remove(P(d), 'etudiant', true);
        fs.mkdir(P(d), 'etudiant', true);
        state.faits = [];
        state.reps = [];
        state.sol = [];
        state.h0 = (state.history || []).length;
        if (num >= 50) {
          state.flags.apacheInstalled = true;
          state.flags.aptUpdated = false;
          state.services.apache2 = 'running';
        }
        state.p = objectifs.map(([gen], k) => {
          const [consigne, sol, data] = gen(d, f, ctx, k + 1);
          state.sol.push(sol);
          return {
            ...data,
            consigne
          };
        });
        m.texte = texte(state);
        m.indices = indices(0);
      },
      check(c) {
        const s = c.state;
        objectifs.forEach(([, , ok], k) => {
          if (s.faits[k] || !ok(c, s.p[k], d, k + 1)) return;
          s.faits[k] = true;
          s.hintLevel = 0;
          (s.annonce = s.annonce || []).push(`✅ Objectif ${k + 1}/${objectifs.length} réussi`);
          c.fs.writeFile(m.fichier, texte(s), 'etudiant');
        });
        const reste = objectifs.findIndex((_, k) => !s.faits[k]);
        if (reste >= 0) m.indices = indices(reste);
        return reste < 0;
      },
    };
    M.missions.push(m);
  });

  if (node) require('./suivi.js');

  /* Bilan en fin de mission : ce que l'élève vient de pratiquer. */
  MISSIONS20.forEach(([, , objectifs], i) => {
    M.missions[18 + i].bravo = `📘 Tu viens de pratiquer : ${[...new Set(objectifs.map(o => o[1]))].join(', ')}.`;
  });
})();
