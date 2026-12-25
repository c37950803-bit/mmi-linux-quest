/*
 * FICHIER : js/manuels.js
 * CE QU'IL FAIT : Manuels détaillés et leçon sur les jokers (* ? []).
 * SA FONCTION : Aide pédagogique.
 */
/* Manuels pédagogiques et leçon sur les jokers. */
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
  const add = (name, desc, usage, run) => {
    S.COMMANDS[name] = {
      desc,
      usage,
      run
    };
  };
  const abs = (p, cwd) => {
    const out = [];
    p = p.replace(/^~/, H);
    for (const s of (p[0] === '/' ? p : cwd + '/' + p).split('/'))
      if (s === '..') out.pop();
      else if (s && s !== '.') out.push(s);
    return '/' + out.join('/');
  };

  /* ---------- Manuels pédagogiques ---------- */
  S.COMMANDS.chmod.man = `Change Mode = changer les DROITS d'un fichier : qui peut faire quoi.

1) LES 3 DROITS
    r (read)     = lire le fichier
    w (write)    = le modifier
    x (execute)  = le lancer comme un programme (dossier : y entrer)

2) LES 3 PERSONNES
    u (user)   = toi, le propriétaire
    g (group)  = ton équipe
    o (others) = tous les autres          a (all) = les trois

3) LIRE LES DROITS : tape  ls -l
    -rwxr-x---  se découpe ainsi :
     -   |  rwx  |  r-x  |  ---
    type |  toi  | équipe| autres
    Un tiret veut dire « ce droit est absent ».

4) MODIFIER AVEC DES LETTRES (le plus facile)
    chmod  QUI  SIGNE  DROIT  FICHIER
    + ajoute    - retire    = remplace exactement
    chmod u+x script.sh     je peux lancer mon script
    chmod o-r secret.txt    les autres ne le lisent plus
    chmod g=rx script.sh    l'équipe a exactement r et x
    chmod go= secret.txt    plus aucun droit pour g et o

5) MODIFIER AVEC DES CHIFFRES
    r vaut 4, w vaut 2, x vaut 1. Additionne, un chiffre par personne.
    7=rwx  6=rw-  5=r-x  4=r--  0=---
    Exemple, je veux rw- r-- --- :
      toi 4+2 = 6, équipe 4, autres 0  ->  chmod 640 fichier

6) MÉTHODE en 3 gestes : ls -l, puis chmod, puis ls -l pour vérifier.

ERREURS FRÉQUENTES
    « Permission non accordée » avec ./script.sh : il manque le x.
    chmod 777 donne tout à tout le monde : à éviter.`;

  const court = {
    aide: 'Affiche la liste de toutes les commandes.\nCommence par là si tu ne sais pas quoi taper.\nExemple : aide',
    help: 'Même chose que aide.\nAffiche les commandes disponibles.\nExemple : help',
    indice: 'Donne un coup de pouce sur la mission en cours.\nRetape-le pour un indice plus précis.\nExemple : indice',
    mission: 'Rappelle la mission en cours.\nIndique aussi le fichier de consignes.\nExemple : mission',
    progression: 'Montre les missions réussies, le temps et les indices.\nPratique pour faire le point.\nExemple : progression',
    certificat: 'Crée ton certificat PDF.\nAvant la fin, il porte la mention NON TERMINÉ.\nExemple : certificat',
    man: 'Le manuel : explique une commande.\nÉcris son nom après man.\nExemple : man ls',
    pwd: 'Dit dans quel dossier tu te trouves.\nUtile quand tu es perdu.\nExemple : pwd',
    cd: 'Change de dossier.\ncd .. remonte d’un niveau, cd seul revient chez toi.\nExemple : cd labo',
    ls: 'Liste le contenu d’un dossier.\n-a montre les fichiers cachés, -l montre les droits.\nExemple : ls -la labo',
    tree: 'Dessine les dossiers comme un arbre.\nTu vois d’un coup qui contient quoi.\nExemple : tree labo',
    cat: 'Affiche le contenu d’un fichier.\nPrends-le pour les textes courts.\nExemple : cat notes.txt',
    head: 'Affiche le début d’un fichier.\n-n choisit le nombre de lignes.\nExemple : head -n 5 notes.txt',
    tail: 'Affiche la fin d’un fichier.\n-n choisit le nombre de lignes.\nExemple : tail -n 3 notes.txt',
    wc: 'Compte le contenu d’un fichier.\n-l compte seulement les lignes.\nExemple : wc -l notes.txt',
    mkdir: 'Crée un dossier.\n-p crée aussi les dossiers parents manquants.\nExemple : mkdir -p site/images',
    touch: 'Crée un fichier vide.\nS’il existe déjà, son contenu ne change pas.\nExemple : touch idee.txt',
    echo: 'Affiche un texte.\n> écrit dans un fichier (écrase), >> ajoute à la fin.\nExemple : echo salut >> mot.txt',
    cp: 'Copie : l’original reste.\n-r copie un dossier entier.\nExemple : cp photo.png images/',
    mv: 'Déplace ou renomme.\nL’ancien nom disparaît.\nExemple : mv brouillon.txt final.txt',
    rm: 'Supprime pour de bon (pas de corbeille).\n-r supprime un dossier et son contenu.\nExemple : rm vieux.txt',
    rmdir: 'Supprime un dossier vide.\nS’il contient quelque chose, il refuse.\nExemple : rmdir archives',
    find: 'Cherche des fichiers dans les sous-dossiers.\n-name donne le nom ou le motif, entre guillemets.\nExemple : find labo -name "*.txt"',
    grep: 'Garde les lignes qui contiennent un mot.\n-r cherche dans un dossier, -i ignore les majuscules.\nExemple : grep -i erreur journal.log',
    whoami: 'Affiche ton nom d’utilisateur.\nUtile pour savoir avec quels droits tu agis.\nExemple : whoami',
    hostname: 'Affiche le nom de la machine.\nUtile quand on a plusieurs serveurs.\nExemple : hostname',
    date: 'Affiche la date et l’heure.\nAucune option à retenir.\nExemple : date',
    history: 'Liste les commandes déjà tapées.\nPratique pour retrouver la bonne.\nExemple : history',
    clear: 'Efface l’écran.\nTes fichiers ne sont pas touchés.\nExemple : clear',
    sudo: 'Lance une commande en administrateur.\nÀ utiliser seulement quand c’est nécessaire.\nExemple : sudo apt update',
    apt: 'Gère les logiciels (avec sudo).\nupdate rafraîchit la liste, install installe.\nExemple : sudo apt install apache2',
    'apt-get': 'Ancienne forme de apt.\nMême usage.\nExemple : sudo apt-get update',
    systemctl: 'Pilote les services : start, stop, status.\nstart et stop demandent sudo.\nExemple : systemctl status apache2',
    service: 'Autre façon de piloter un service.\nLe nom du service vient avant l’action.\nExemple : sudo service apache2 start',
    curl: 'Demande une page web depuis le terminal.\nSert à vérifier que le serveur répond.\nExemple : curl localhost',
    nano: 'Éditeur de texte simple.\nÉcris, enregistre, puis quitte.\nExemple : nano bio.txt',
    exit: 'Sauvegarde et ferme ta session.\nLe prochain élève peut se connecter.\nExemple : exit',
    logout: 'Comme exit.\nSauvegarde et ferme la session.\nExemple : logout',
    deconnexion: 'Comme exit, en français.\nSauvegarde et ferme la session.\nExemple : deconnexion',
    reset: 'Recommence TA partie à zéro.\nDemande une confirmation et ton mot de passe.\nExemple : reset --confirm',
    export: 'Enregistre ta partie dans un fichier.\nGarde-le pour la reprendre ailleurs.\nExemple : export',
    import: 'Recharge une partie exportée.\nChoisis le fichier de sauvegarde.\nExemple : import',
    sort: 'Range les lignes dans l’ordre.\n-n pour des nombres, -r pour l’ordre inverse.\nExemple : sort -n notes.txt',
    uniq: 'Retire les doublons qui se suivent : trie d’abord.\n-c compte chaque ligne.\nExemple : sort votes.txt | uniq -c',
    cut: 'Découpe des colonnes.\n-d donne le séparateur, -f le numéro de colonne.\nExemple : cut -d, -f2 clients.csv',
    tr: 'Remplace des caractères, après un tube |.\nD’abord ceux à changer, puis les nouveaux.\nExemple : cat a.txt | tr \'a-z\' \'A-Z\'',
    rev: 'Écrit chaque ligne à l’envers.\nPratique pour lire un message retourné.\nExemple : rev message.txt',
    cal: 'Affiche le calendrier d’un mois.\nDonne le mois puis l’année.\nExemple : cal 3 2027',
    ps: 'Liste les programmes en cours (processus).\nChacun a un numéro, le PID.\nExemple : ps',
    kill: 'Arrête un processus grâce à son PID (voir ps).\n-9 force l’arrêt, en dernier recours.\nExemple : kill 512',
    reponse: 'Envoie la réponse à un objectif.\nD’abord le numéro de l’objectif, puis la valeur.\nExemple : reponse 3 12',
  };
  for (const k in court)
    if (S.COMMANDS[k]) S.COMMANDS[k].man = court[k].replace(/\n/g, '\n    ');

  const JOKERS = `🥚 BRAVO, tu as trouvé le secret : LES JOKERS

Un joker remplace des caractères dans un NOM de fichier.
Le terminal le transforme en liste de noms AVANT de lancer la commande.

1) L'ÉTOILE *  = n'importe quelle suite, même vide
    *.png      tout ce qui finit par .png
    photo*     tout ce qui commence par photo
    *2027*     tout ce qui contient 2027

2) LE POINT D'INTERROGATION ?  = exactement UN caractère
    img?.jpg   img1.jpg oui, img12.jpg non
    ??.txt     les noms de deux lettres en .txt

3) FICHIERS CACHÉS : * ne les prend pas. Écris .* pour les viser.

4) GUILLEMETS : "*.txt" reste tel quel.
    C'est ce qu'il faut avec find -name "*.txt"

5) PRUDENCE : essaie toujours avec ls ou echo avant rm
    ls tmp_*     (je vérifie)
    rm tmp_*     (je supprime)

Ici, les jokers agissent sur le dernier morceau du chemin : labo/*.txt`;
  for (const nom of ['eastereeg', 'easteregg'])
    S.COMMANDS[nom] = {
      desc: 'secret',
      usage: nom,
      man: JOKERS,
      secret: true,
      run: c => c.sink.line(JOKERS, 'mission')
    };

  /* ---------- Manuels détaillés des nouvelles commandes ---------- */
  const lecon = (cmd, role, forme, exemples, pieges) => {
    S.COMMANDS[cmd].man = `${role}

COMMENT L'ÉCRIRE
    ${forme}

EXEMPLES PAS À PAS
${exemples.map(e => '    ' + e).join('\n')}

ERREURS FRÉQUENTES
${pieges.map(e => '    ' + e).join('\n')}`;
  };
  lecon('sort', 'sort veut dire « trier ». Il affiche les lignes dans l’ordre.\nTon fichier n’est pas modifié.', 'sort [options] fichier', ['sort noms.txt          ordre alphabétique', 'sort -n notes.txt      nombres, du plus petit au plus grand', 'sort -n -r notes.txt   du plus grand au plus petit', 'sort noms.txt > ok.txt enregistre le résultat (> = écrire dans)'], ['Sans -n, 100 passe avant 9 car on compare caractère par caractère.', 'Ne redirige pas vers le fichier d’origine.']);
  lecon('uniq', 'uniq veut dire « unique » : il fusionne les lignes identiques VOISINES.', 'sort fichier | uniq [-c]     (| envoie le résultat à la suite)', ['sort v.txt | uniq         chaque ligne une seule fois', 'sort v.txt | uniq -c      avec le nombre de fois', 'sort v.txt | uniq | wc -l combien de lignes différentes', 'sort v.txt | uniq -c | sort -n   la plus fréquente est en bas'], ['Sans sort avant, des doublons éloignés restent.']);
  lecon('cut', 'cut veut dire « couper » : il garde une colonne de chaque ligne.', 'cut -d SÉPARATEUR -f NUMÉRO fichier', ['Ligne : 12,ada,web', 'cut -d, -f2 f.csv     affiche ada', 'cut -d: -f1 f.txt     séparateur « : », 1re colonne'], ['-d est le séparateur, -f le numéro (on compte à partir de 1).']);
  lecon('tr', 'tr veut dire « traduire » : il remplace des caractères un par un.\nIl lit ce qu’un tube | lui envoie.', "cat fichier | tr 'ANCIENS' 'NOUVEAUX'", ["cat a.txt | tr 'a-z' 'A-Z'   majuscules", "cat a.txt | tr ' ' '_'       espaces en tirets bas", "Décaler de 3 : d devient a   tr 'd-za-c' 'a-z'"], ['Les guillemets sont nécessaires.', 'tr seul, sans tube, ne reçoit rien.']);
  lecon('rev', 'rev veut dire « reverse » : chaque ligne est écrite à l’envers.', 'rev fichier', ['Le fichier contient : olleh', 'rev msg.txt          affiche hello'], ['Seul l’ordre des caractères change, pas celui des lignes.']);
  lecon('cal', 'cal affiche le calendrier d’un mois.', 'cal MOIS ANNÉE', ['cal 3 2027      mars 2027', 'Les colonnes vont de lu (lundi) à di (dimanche).', 'Cherche le numéro du jour puis lis le haut de sa colonne.'], ['Le mois vient avant l’année, en chiffres.']);
  lecon('ps', 'Un processus est un programme en train de tourner.\nps en affiche la liste.', 'ps', ['ps                 PID (numéro) et nom de chaque processus', 'ps | grep bash     garde les lignes contenant bash', 'ps > liste.txt     enregistre la liste'], ['Le PID change d’une machine à l’autre : relis-le à chaque fois.']);
  lecon('kill', 'kill envoie à un processus l’ordre de s’arrêter.', 'kill PID [PID...]', ['ps              je repère le PID, par exemple 412', 'kill 412        je demande l’arrêt', 'ps              je vérifie', 'kill -9 412     arrêt forcé, s’il refuse'], ['kill attend un NUMÉRO, pas un nom.', 'N’utilise -9 qu’en dernier recours.']);
  lecon('reponse', 'reponse valide un objectif qui pose une question.', 'reponse NUMÉRO_OBJECTIF VALEUR', ['reponse 3 42       objectif 3, la réponse est 42', 'reponse 1 lundi'], ['Le premier nombre est le numéro de l’objectif, pas la réponse.']);

  add('tube', 'le symbole | : relier des commandes', 'man tube', c => c.sink.line('Lis la leçon : man tube'));
  lecon('tube', 'Le tube | (touche AltGr + 6 sur un clavier français) relie deux commandes.\nCe que la première AFFICHE devient ce que la seconde LIT.', 'commande1 fichier | commande2 | commande3', ['cat liste.txt | wc -l            compter les lignes', 'sort liste.txt | head -n 1       la première après tri', 'grep erreur j.txt | wc -l        compter les lignes « erreur »', 'sort v.txt | uniq -c | sort -n   classer par fréquence', 'sort v.txt | head -n 3 > top.txt > enregistre le résultat final'], ['Construis UNE étape à la fois : lance, regarde, puis ajoute | suite.', 'Le fichier se nomme seulement dans la première commande.', '| passe à une commande ; > écrit dans un fichier.']);

})();
