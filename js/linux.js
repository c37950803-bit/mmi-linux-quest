/*
 * FICHIER : js/linux.js
 * CE QU'IL FAIT : Démarre un vrai Linux (émulateur v86) et dialogue avec lui.
 * SA FONCTION : Envoie les commandes de l'élève et recopie les fichiers entre Linux et la page.
 */
/* Vrai Linux (v86) derrière l'interface du jeu. */
const Linux = (() => {
  const H = '/home/etudiant';
  /* Noms français des commandes du jeu -> noms internes. */
  const PAGE = {
    lecon: 'man',
    editer: 'nano',
    sauvegarder: 'export',
    restaurer: 'import',
    recommencer: 'reset',
    quitter: 'exit'
  };
  // Commandes du jeu, puis commandes encore simulées (absentes ou remplacées plus tard).
  /* Commandes traitées par JavaScript et non envoyées à Linux. */
  const SIMU = /^\s*(aide|mission|indice|progression|certificat|export|import|reset|exit|logout|deconnexion|reponse|man|nano|eastereeg|clear|history|sudo|apt|apt-get|systemctl|service|curl|tree|cal|stat|du|ps|kill)\b/;
  let vm, boot, attente, tampon = '',
    vu = new Map(),
    sommes = new Map(),
    file = Promise.resolve();
  /* q : protège un texte entre apostrophes pour le shell. */
  const q = s => `'${s.replace(/'/g, `'\\''`)}'`;
  /* b64/txt : encodage base64, pour transporter un fichier sans abîmer accents et retours à la ligne. */
  const b64 = s => btoa(String.fromCharCode(...new TextEncoder().encode(s)));
  const txt = b => new TextDecoder().decode(Uint8Array.from(atob(b), c => c.charCodeAt(0)));

  /* Envoie des lignes à Linux puis attend le repère @@FIN@@ qui signale la fin. */
  function envoyer(script) {
    return new Promise(ok => {
      tampon = '';
      attente = ok;
      vm.serial0_send(script + "\necho @@F''IN@@\n");
    });
  }
  /* Démarrage unique : décompresse l'image puis lance la machine virtuelle. */
  function demarrer() {
    const voyant = typeof document !== 'undefined' && document.getElementById('charge');
    if (!boot && voyant) voyant.hidden = false;
    return boot || (boot = (async () => {
      const lire = k => new Response(new Blob([Uint8Array.from(atob(DATA[k]), c => c.charCodeAt(0))]).stream()
        .pipeThrough(new DecompressionStream('gzip'))).arrayBuffer();
      const [state, wasm, bios, vga] = await Promise.all(['state', 'wasm', 'bios', 'vga'].map(lire));
      vm = new V86({
        wasm_fn: async i => (await WebAssembly.instantiate(wasm, i)).instance.exports,
        memory_size: 128 << 20,
        vga_memory_size: 8 << 20,
        bios: {
          buffer: bios
        },
        vga_bios: {
          buffer: vga
        },
        initial_state: {
          buffer: state
        },
        autostart: true,
        disable_keyboard: true,
        disable_mouse: true,
        disable_speaker: true,
      });
      const dec = new TextDecoder();
      vm.add_listener('serial0-output-byte', o => {
        tampon += dec.decode(Uint8Array.of(o), {
          stream: true
        });
        const i = tampon.indexOf('@@FIN@@');
        if (i >= 0 && attente) {
          const f = attente;
          attente = null;
          f(tampon.slice(0, i));
        }
      });
      await new Promise(r => setTimeout(r, 500));
      await envoyer(`stty -echo; PS1=; PS2=; export HOME=${H}; cd`);
      if (voyant) voyant.hidden = true;
    })());
  }
  /* Arbre du jeu -> Map chemin => [type, droits, contenu] */
  /* Transforme l'arbre de fichiers en liste simple : chemin -> type, droits, contenu. */
  function aplatir(n, p, m) {
    if (!n) return m;
    m.set(p, [n.type, n.perms, n.type === 'file' ? n.content : '']);
    if (n.type === 'dir')
      for (const k in n.children) aplatir(n.children[k], `${p}/${k}`, m);
    return m;
  }
  /* Page vers Linux : n'envoie que ce qui a changé, par petits lots. */
  async function pousser(fs) {
    const cur = aplatir(fs.get(H), H, new Map()),
      s = [];
    for (const [p] of vu)
      if (!cur.has(p)) s.push(`rm -rf ${q(p)}`);
    for (const [p, [type, mode, c]] of cur) {
      const a = vu.get(p);
      if (a && a.join('\0') === [type, mode, c].join('\0')) continue;
      sommes.delete(p);
      if (type === 'dir') s.push(`mkdir -p ${q(p)}`);
      else {
        s.push(`chmod u+w ${q(p)} 2>/dev/null; : >/tmp/b`);
        for (const bloc of b64(c).match(/.{1,700}/g) || []) s.push(`echo ${bloc} >>/tmp/b`);
        s.push(`base64 -d /tmp/b >${q(p)}`);
      }
      s.push(`chmod ${mode} ${q(p)}`);
    }
    let lot = '';
    for (const l of s) {
      if (lot && lot.length + l.length > 1500) {
        await envoyer(lot);
        lot = '';
      }
      lot += (lot ? '\n' : '') + l;
    }
    if (lot) await envoyer(lot);
  }
  /* Linux vers page : relit les fichiers ; md5sum évite de recopier ceux qui n'ont pas changé. */
  async function tirer(game, V) {
    const out = (await envoyer(`find ${H} -exec ls -ld {} + 2>/dev/null | cat; echo @@M; find ${H} -type f -exec md5sum {} + 2>/dev/null; echo "@@D|$PWD"`)).replace(/\r/g, '').split('\n');
    const vus = new Set(),
      fs = game.fs,
      noeuds = [],
      md5 = new Map(),
      contenus = new Map();
    let liste = true;
    for (const l of out) {
      if (l === '@@M') liste = false;
      else if (l.startsWith('@@D|')) game.cwd = l.slice(4);
      else if (liste) {
        const m = l.match(/^([d-])([rwxsStT-]{9})(?:\s+\S+){7}\s+(\/.*)$/);
        if (m) noeuds.push(m);
      } else if (/^[0-9a-f]{32}  /.test(l)) md5.set(l.slice(34), l.slice(0, 32));
    }
    const lire = [...md5.keys()].filter(p => !vu.has(p) || sommes.get(p) !== md5.get(p));
    for (let i = 0; i < lire.length; i += 15) {
      const r = await envoyer(`for f in ${lire.slice(i, i + 15).map(q).join(' ')}; do echo "@@C|$(base64 "$f" | tr -d '\\n')|$f"; done`);
      for (const l of r.replace(/\r/g, '').split('\n'))
        if (l.startsWith('@@C|')) {
          const [, c, ...p] = l.split('|');
          contenus.set(p.join('|'), txt(c));
        }
    }
    sommes = md5;
    for (const [, t, droits, p] of noeuds) {
      const type = t === 'd' ? 'dir' : 'file',
        i = p.lastIndexOf('/');
      const mode = [0, 3, 6].map(k => (droits[k] === 'r' ? 4 : 0) + (droits[k + 1] === 'w' ? 2 : 0) + ('xs'.includes(droits[k + 2]) ? 1 : 0)).join('');
      const parent = fs.get(p.slice(0, i)),
        nom = p.slice(i + 1);
      vus.add(p);
      if (!parent) continue;
      let n = parent.children[nom];
      if (!n || n.type !== type) {
        if (type === 'dir') n = parent.children[nom] = V.dir(mode, 'etudiant');
        else {
          delete parent.children[nom];
          const m = parent.perms;
          parent.perms = '755';
          fs.writeFile(p, '', 'etudiant');
          parent.perms = m;
          n = parent.children[nom];
        }
      }
      if (n) {
        n.perms = mode;
        if (type === 'file') n.content = contenus.has(p) ? contenus.get(p) : vu.has(p) ? vu.get(p)[2] : '';
      }
    }
    for (const p of [...aplatir(fs.get(H), H, new Map()).keys()].reverse())
      if (!vus.has(p)) {
        const i = p.lastIndexOf('/'),
          d = fs.get(p.slice(0, i));
        if (d) delete d.children[p.slice(i + 1)];
      }
    vu = aplatir(fs.get(H), H, new Map());
  }
  /* Trajet complet d'une commande tapée par l'élève. */
  async function executer(game, ligne) {
    ligne = ligne.replace(/^(\s*)(\w+)/, (t, e, c) => e + (PAGE[c] || c));
    if (!ligne.trim() || SIMU.test(ligne)) return game.execute(ligne);
    await demarrer();
    await pousser(game.fs);
    const depart = game.cwd;
    const sortie = await envoyer(`cd ${q(depart)}\necho @@S''TART@@\n${ligne}`);
    // Passage « à blanc » dans l'ancien moteur : il note les commandes utilisées pour les objectifs.
    const print = game.ui.print;
    game.ui.print = () => {};
    const verifier = game.checkMission;
    game.checkMission = () => {};
    try {
      game.execute(ligne);
    } finally {
      game.ui.print = print;
      game.checkMission = verifier;
    }
    await tirer(game, VFS);
    const propre = sortie.split('@@START@@')[1] || sortie;
    print(propre.replace(/\x1b\[[0-9;?]*[A-Za-z]/g, '').replace(/\r/g, '').replace(/^\n/, ''), null, true);
    game.checkMission();
    game.save();
  }
  if (typeof document !== 'undefined') setTimeout(() => demarrer().catch(() => {}), 200);
  /* Fonctions accessibles aux autres fichiers. run les met en file : une seule à la fois. */
  return {
    run: (game, ligne) => (file = file.then(() => executer(game, ligne)).catch(e => {
      const v = document.getElementById('charge');
      if (v) v.hidden = true;
      game.ui.print(`Erreur Linux : ${e.message}\n`, 'error', true);
    })),
    stop: () => attente && vm.serial0_send('\x03'),
    oublier: () => {
      vu = new Map();
      sommes = new Map();
      boot = null;
      if (vm) vm.destroy();
      vm = null;
    },
  };
})();
