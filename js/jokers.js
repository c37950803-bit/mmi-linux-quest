/*
 * FICHIER : js/jokers.js
 * CE QU'IL FAIT : Missions consacrées aux jokers.
 * SA FONCTION : Fournit leurs objectifs et leur vérification.
 */
/* Missions 19 à 21 : maîtriser les jokers avec les commandes déjà vues. */
const JOKERS_MISSIONS = (() => {
  const H = '/home/etudiant',
    P = p => p.replace('~', H);
  const L = a => a.join('\n') + '\n';
  const lire = (c, p) => c.fs.isFile(P(p)) ? c.fs.get(P(p)).content : '';
  const mots = t => t.split(/\s+/).filter(Boolean).map(x => x.split('/').pop()).sort().join(' ');
  const texte = x => x.trim().split('\n').map(l => l.trim().replace(/\s+/g, ' ').replace(/(^| )[^ :]*\//, '$1')).filter(l => !/ total$/.test(l)).sort().join('\n');

  /* o : fichiers créés, consigne, solution, et état final attendu.
   * reste : fichiers devant exister ; partis : fichiers devant disparaître ;
   * res / contenu : résultat attendu dans rK.txt. La commande doit contenir un joker. */
  const J = (cmd, joker, o) => [(d, f, c, k) => {
    const q = `${d}/o${k}`;
    o.f.forEach(x => f(`o${k}/${x}`, o.lignes ? o.lignes(x) : `${x}\n`));
    (o.dos || []).forEach(x => f(`o${k}/${x}/.keep`, ''));
    const sortie = o.res || o.contenu;
    return [`Dans o${k}/ : ${o.consigne}${sortie ? ` (résultat dans r${k}.txt, à côté de o${k}/)` : ''}`,
      o.sol(q).map(s => sortie ? `${s} > ${d}/r${k}.txt` : s), {}
    ];
  }, `${cmd} ${joker}`, (c, p, d, k) => {
    const q = `${d}/o${k}`,
      existe = x => c.fs.exists(P(`${q}/${x}`));
    const garde = o.garde || [];
    /* Un fichier à conserver a disparu : on le remet pour ne pas bloquer. */
    garde.filter(x => !existe(x)).forEach(x => {
      c.fs.writeFile(P(`${q}/${x}`), o.lignes ? o.lignes(x) : `${x}\n`, 'etudiant');
      (c.state.annonce = c.state.annonce || []).push(`⚠ ${x} ne devait pas disparaître : il a été restauré. Vérifie avec ls avant rm.`);
    });
    const jok = {
      '*': /\*/,
      '?': /\?/,
      '[ ]': /\[.+\]/
    } [joker];
    const utilise = c.state.history.slice(c.state.h0).some(h => h.split(/\s+/).includes(cmd) && jok.test(h));
    const r = lire(c, `${d}/r${k}.txt`);
    return utilise && (o.executables || []).every(x => c.fs.isExecutable(c.fs.get(P(`${q}/${x}`)))) && (o.reste || []).every(existe) && (o.partis || []).every(x => !existe(x)) &&
      (!o.res || mots(r) === mots(o.res.join(' '))) && (!o.contenu || texte(r) === texte(o.contenu.replace(/DIR/g, q)));
  }];
  const dans = (d, a) => a.map(x => `${d}/${x}`);

  return [
    ['L’étoile *', 'L’étoile remplace n’importe quelle suite de caractères, même vide. Une seule commande suffit pour chaque objectif. Vérifie avec ls avant de supprimer (man eastereeg).', [
      J('ls', '*', {
        f: ['web.log', 'ftp.log', 'note.txt'],
        consigne: 'liste seulement les fichiers .log',
        res: ['web.log', 'ftp.log'],
        sol: q => [`ls ${q}/*.log`]
      }),
      J('cat', '*', {
        f: ['part1', 'part2', 'part3', 'autre'],
        consigne: 'réunis le contenu des fichiers commençant par part',
        contenu: 'part1\npart2\npart3',
        sol: q => [`cat ${q}/part*`]
      }),
      J('cp', '*', {
        f: ['mer.jpg', 'port.jpg', 'liste.txt'],
        dos: ['photos'],
        consigne: 'copie toutes les images .jpg dans photos/',
        reste: ['mer.jpg', 'port.jpg', 'photos/mer.jpg', 'photos/port.jpg'],
        sol: q => [`cp ${q}/*.jpg ${q}/photos`]
      }),
      J('mv', '*', {
        f: ['rapport_mai', 'rapport_juin', 'memo'],
        dos: ['archives'],
        consigne: 'déplace tous les rapports dans archives/',
        garde: ['memo'],
        reste: ['archives/rapport_mai', 'archives/rapport_juin'],
        partis: ['rapport_mai', 'rapport_juin'],
        sol: q => [`mv ${q}/rapport* ${q}/archives`]
      }),
      J('rm', '*', {
        f: ['a.tmp', 'b.tmp', 'important.txt'],
        consigne: 'supprime tous les fichiers .tmp',
        garde: ['important.txt'],
        partis: ['a.tmp', 'b.tmp'],
        sol: q => [`rm ${q}/*.tmp`]
      }),
      J('grep', '*', {
        f: ['s1.log', 's2.log', 'x.txt'],
        lignes: x => L([`ok ${x}`, `erreur ${x}`]),
        consigne: 'affiche les lignes « erreur » de tous les .log',
        contenu: 'DIR/s1.log:erreur s1.log\nDIR/s2.log:erreur s2.log',
        sol: q => [`grep erreur ${q}/*.log`]
      }),
      J('wc', '*', {
        f: ['jan.csv', 'fev.csv'],
        lignes: x => L(x === 'jan.csv' ? ['a', 'b'] : ['a', 'b', 'c']),
        consigne: 'compte les lignes de chaque fichier .csv',
        contenu: '2 DIR/jan.csv\n3 DIR/fev.csv',
        sol: q => [`wc -l ${q}/*.csv`]
      }),
    ]],
    ['Le point d’interrogation ?', 'Le ? remplace exactement UN caractère : ni zéro, ni deux.', [
      J('ls', '?', {
        f: ['v1.md', 'v2.md', 'v10.md'],
        consigne: 'liste les versions à un seul chiffre',
        res: ['v1.md', 'v2.md'],
        sol: q => [`ls ${q}/v?.md`]
      }),
      J('rm', '?', {
        f: ['img1.png', 'img2.png', 'img10.png'],
        consigne: 'supprime img1.png et img2.png, garde img10.png',
        garde: ['img10.png'],
        partis: ['img1.png', 'img2.png'],
        sol: q => [`rm ${q}/img?.png`]
      }),
      J('mv', '?', {
        f: ['chap01', 'chap02', 'chapitre'],
        dos: ['livre'],
        consigne: 'range les chapitres numérotés sur 2 caractères dans livre/',
        garde: ['chapitre'],
        reste: ['livre/chap01', 'livre/chap02'],
        partis: ['chap01', 'chap02'],
        sol: q => [`mv ${q}/chap?? ${q}/livre`]
      }),
      J('cp', '?', {
        f: ['lot_a.txt', 'lot_b.txt', 'lot_old.txt'],
        dos: ['copie'],
        consigne: 'copie les lots à une seule lettre dans copie/',
        reste: ['copie/lot_a.txt', 'copie/lot_b.txt'],
        partis: ['copie/lot_old.txt'],
        sol: q => [`cp ${q}/lot_?.txt ${q}/copie`]
      }),
      J('cat', '?', {
        f: ['j1', 'j2', 'j12'],
        consigne: 'affiche seulement les jours à un chiffre',
        contenu: 'j1\nj2',
        sol: q => [`cat ${q}/j?`]
      }),
      J('chmod', '?', {
        f: ['run1.sh', 'run2.sh'],
        consigne: 'rends les scripts run1.sh et run2.sh exécutables',
        executables: ['run1.sh', 'run2.sh'],
        reste: ['run1.sh', 'run2.sh'],
        sol: q => [`chmod +x ${q}/run?.sh`]
      }),
    ]],
    ['Les crochets [ ] et les combinaisons', '[abc] accepte UN caractère de la liste, [0-9] un chiffre, [!a] tout sauf a. Combine-les avec * et ?.', [
      J('rm', '[ ]', {
        f: ['s1.dat', 's2.dat', 's3.dat', 's4.dat'],
        consigne: 'supprime les séries 1 à 3, garde la 4',
        garde: ['s4.dat'],
        partis: ['s1.dat', 's2.dat', 's3.dat'],
        sol: q => [`rm ${q}/s[1-3].dat`]
      }),
      J('mv', '[ ]', {
        f: ['anna.cv', 'boris.cv', 'carl.cv'],
        dos: ['retenus'],
        consigne: 'déplace les CV commençant par a ou b dans retenus/',
        garde: ['carl.cv'],
        reste: ['retenus/anna.cv', 'retenus/boris.cv'],
        partis: ['anna.cv', 'boris.cv'],
        sol: q => [`mv ${q}/[ab]*.cv ${q}/retenus`]
      }),
      J('ls', '[ ]', {
        f: ['test.sh', 'tri.sh', 'main.sh', 'lib.sh'],
        consigne: 'liste les fichiers qui ne commencent pas par t',
        res: ['main.sh', 'lib.sh'],
        sol: q => [`ls ${q}/[!t]*`]
      }),
      J('cp', '[ ]', {
        f: ['log7', 'log9', 'logX'],
        dos: ['sauve'],
        consigne: 'copie les journaux terminés par un chiffre dans sauve/',
        reste: ['sauve/log7', 'sauve/log9'],
        partis: ['sauve/logX'],
        sol: q => [`cp ${q}/*[0-9] ${q}/sauve`]
      }),
      J('rm', '[ ]', {
        f: ['rep_2025.pdf', 'rep_2026.pdf', 'rep_2027.pdf'],
        consigne: 'supprime les rapports 2025 et 2026',
        garde: ['rep_2027.pdf'],
        partis: ['rep_2025.pdf', 'rep_2026.pdf'],
        sol: q => [`rm ${q}/rep_202[56].pdf`]
      }),
      J('rm', '*', {
        f: ['old_a/x', 'old_b/y', 'new/z'],
        consigne: 'supprime d’un coup les dossiers commençant par old_',
        garde: ['new/z'],
        partis: ['old_a', 'old_b'],
        sol: q => [`rm -r ${q}/old_*`]
      }),
      J('find', '*', {
        f: ['a/un.bak', 'b/deux.bak', 'b/trois.txt'],
        consigne: 'trouve tous les .bak, même dans les sous-dossiers (motif entre guillemets)',
        res: ['un.bak', 'deux.bak'],
        sol: q => [`find ${q} -name "*.bak"`]
      }),
    ]],
  ];
})();
if (typeof module !== 'undefined') module.exports = JOKERS_MISSIONS;
