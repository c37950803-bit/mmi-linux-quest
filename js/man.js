/*
 * FICHIER : js/man.js
 * CE QU'IL FAIT : Pages de manuel écrites pour les débutants.
 * SA FONCTION : Remplace l'affichage de la commande man.
 */
/* Pages de manuel : rôle § options § exemples § piège (séparateur interne ";"). */
(() => {
  const P = {
    pwd: "Affiche le dossier où tu te trouves.§§pwd§Le résultat part de la racine « / ».",
    cd: "Change de dossier.§..  dossier parent;~  dossier personnel;-  dossier précédent§cd cours;cd ../..;cd§Les majuscules comptent ; un nom avec espace se met entre guillemets.",
    ls: "Liste le contenu d'un dossier.§-a  montre aussi les fichiers cachés (.nom);-l  détails : droits, propriétaire, taille, date§ls;ls -a cours;ls -la§Sans -a, les fichiers cachés restent invisibles.",
    cat: "Affiche un ou plusieurs fichiers.§-n  numérote les lignes§cat README.txt;cat a.txt b.txt > tout.txt§N'écris jamais « cat a > a » : le fichier serait vidé.",
    head: "Affiche le début d'un fichier (10 lignes).§-n N  N lignes§head -n 5 notes.txt§-n attend un nombre.",
    tail: "Affiche la fin d'un fichier (10 lignes).§-n N  N dernières lignes§tail -n 3 journal.log§Ne pas confondre avec head (le début).",
    wc: "Compte lignes, mots et octets.§-l  lignes;-w  mots;-c  octets§wc -l liste.txt;grep erreur a.log | wc -l§-l compte les retours à la ligne.",
    mkdir: "Crée des dossiers.§-p  crée aussi les parents manquants§mkdir photos;mkdir -p site/css§Sans -p, le dossier parent doit exister.",
    touch: "Crée un fichier vide ou met à jour sa date.§§touch notes.txt§Le contenu d'un fichier existant n'est pas modifié.",
    echo: "Affiche un texte.§>  écrit dans un fichier (écrase);>>  ajoute à la fin§echo Bonjour;echo \"ligne\" >> notes.txt§Un seul « > » efface l'ancien contenu.",
    cp: "Copie des fichiers.§-r  copie un dossier entier§cp a.txt b.txt;cp -r site sauvegarde§La destination existante est écrasée sans question.",
    mv: "Déplace ou renomme.§-i  demande avant d'écraser§mv ancien.txt neuf.txt;mv *.jpg images§La destination existante est écrasée.",
    rm: "Supprime définitivement.§-r  dossier et contenu;-i  demande confirmation§rm vieux.txt;rm -r essai§Il n'y a pas de corbeille : vérifie avec ls avant.",
    rmdir: "Supprime un dossier vide.§§rmdir essai§Un dossier qui contient un fichier (même caché) est refusé.",
    find: "Cherche des fichiers dans une arborescence.§-name MOTIF  par nom;-type f  fichiers;-type d  dossiers§find . -name \"*.png\"§Mets le motif entre guillemets.",
    grep: "Affiche les lignes qui contiennent un texte.§-i  ignore la casse;-n  numéros de ligne;-r  dans un dossier;-v  lignes sans le texte;-c  compte§grep erreur a.log;grep -rn TODO site§La casse compte sans -i.",
    chmod: "Change les droits d'un fichier. r=lire, w=écrire, x=exécuter ; u=toi, g=groupe, o=autres.§r=4 w=2 x=1 (7=rwx, 6=rw, 5=rx)§chmod u+x script.sh;chmod 644 page.html§Vérifie avec ls -l. Évite 777.",
    sort: "Trie les lignes.§-n  ordre des nombres;-r  ordre inverse;-u  sans doublons§sort noms.txt;sort -n -r notes.txt§Sans -n, 10 passe avant 9. Ne redirige pas vers le fichier lu.",
    uniq: "Retire les lignes répétées qui se suivent.§-c  compte;-d  seulement les répétées§sort a.txt | uniq -c§Trie d'abord, sinon des doublons restent.",
    cut: "Extrait une partie de chaque ligne.§-d X  séparateur;-f N  colonne;-c N-M  caractères§cut -d',' -f2 eleves.csv§Sans -d, le séparateur est la tabulation.",
    tr: "Remplace ou supprime des caractères reçus en entrée.§-d  supprime;-s  réduit les répétitions§tr 'a-z' 'A-Z' < a.txt;tr -d '_' < msg.txt;echo \"a   b\" | tr -s ' '§tr ne prend pas de nom de fichier : utilise « < » ou un tube. Il ne peut pas inverser une ligne.",
    tee: "Écrit dans un fichier et affiche en même temps.§-a  ajoute au lieu d'écraser§ls | tee liste.txt§Sans -a, le fichier est écrasé.",
    nl: "Numérote les lignes d'un fichier.§§nl poeme.txt§Les lignes vides ne sont pas numérotées.",
    basename: "Garde le nom final d'un chemin.§§basename /home/etudiant/a.txt .txt§C'est un traitement de texte : le fichier n'a pas besoin d'exister.",
    diff: "Compare deux fichiers ligne par ligne.§-u  format avec contexte§diff v1.txt v2.txt§Aucun affichage : les fichiers sont identiques.",
    awk: "Traite un texte colonne par colonne.§-F X  séparateur;$1 $2  colonnes;NR  numéro de ligne§awk -F',' '{print $2}' a.csv§Mets le programme entre apostrophes.",
    xargs: "Transforme l'entrée en arguments d'une commande.§-n N  N arguments à la fois§find . -name \"*.tmp\" | xargs rm§Les noms avec espaces sont coupés : essaie d'abord avec echo.",
    whoami: "Affiche ton nom d'utilisateur.§§whoami§",
    hostname: "Affiche le nom de la machine.§§hostname§",
    date: "Affiche la date et l'heure.§+FORMAT  %d jour, %m mois, %Y année§date;date +%d/%m/%Y§L'horloge est celle de la machine virtuelle.",
    clear: "Vide l'écran.§§clear§Tes fichiers ne sont pas touchés.",
    history: "Liste les commandes déjà tapées.§§history§Les flèches haut et bas rappellent aussi les commandes.",
    ps: "Liste les processus (version du jeu).§§ps§Note le PID avant d'utiliser kill.",
    kill: "Arrête un processus (version du jeu).§-9  arrêt forcé§kill PID;kill -9 PID§Essaie sans -9 d'abord.",
    du: "Indique la place occupée (version du jeu).§§du dossier§",
    stat: "Donne les informations d'un fichier (version du jeu).§§stat a.txt§",
    tree: "Dessine l'arborescence (version du jeu).§§tree site§",
    cal: "Affiche un calendrier (version du jeu).§§cal§",
    sudo: "Exécute en administrateur (simulé dans le jeu).§§sudo apt update§Lis la commande avant de la lancer.",
    apt: "Gère les logiciels (simulé).§update  actualise la liste;install NOM  installe§sudo apt update§update n'installe rien.",
    "apt-get": "Variante d'apt pour les scripts (simulé).§§sudo apt-get update§",
    systemctl: "Gère les services (simulé).§status, start, stop, restart§sudo systemctl status apache2§",
    service: "Ancienne façon de gérer un service (simulé).§§sudo service apache2 status§",
    curl: "Demande une page web (simulé).§§curl http://localhost§",
    nano: "Ouvre l'éditeur du jeu. Autre nom : editer.§§nano page.html§Enregistre avant de fermer.",
    man: "Affiche le manuel d'une commande. Autre nom : lecon.§§man ls§",
    reponse: "Envoie la réponse à un objectif.§§reponse 1 MOT§Écris d'abord le numéro de l'objectif.",
    aide: "Affiche les commandes disponibles.§§aide§",
    help: "Comme aide.§§help§",
    indice: "Donne un indice sur la mission.§§indice§",
    mission: "Réaffiche la mission.§§mission§",
    progression: "Montre ton avancement.§§progression§",
    certificat: "Produit le certificat.§§certificat§",
    export: "Sauvegarde ta partie. Autre nom : sauvegarder.§§sauvegarder§Garde le fichier en lieu sûr.",
    import: "Restaure une sauvegarde. Autre nom : restaurer.§§restaurer§",
    reset: "Recommence à zéro. Autre nom : recommencer.§§recommencer§La progression est effacée.",
    exit: "Ferme la session. Autre nom : quitter.§§quitter§",
    logout: "Comme exit.§§logout§",
    deconnexion: "Comme exit.§§deconnexion§",
  };
  const bloc = (titre, t) => t ? `\n\n${titre}\n    ${t.replace(/;/g, '\n    ')}` : '';
  const C = Shell.COMMANDS;
  C.man.run = (ctx, args) => {
    const nom = {
      lecon: 'man',
      editer: 'nano',
      sauvegarder: 'export',
      restaurer: 'import',
      recommencer: 'reset',
      quitter: 'exit'
    } [args[0]] || args[0];
    if (!nom) return ctx.sink.line('Quelle page de manuel ? Exemple : man ls');
    if (!P[nom]) return ctx.sink.line(`man: aucune entrée de manuel pour ${nom}`, 'error');
    const [role, options, ex, piege] = P[nom].split('§');
    ctx.sink.line(`NOM\n    ${nom} : ${role}${bloc('OPTIONS', options)}${bloc('EXEMPLES', ex)}${bloc('PIÈGE À ÉVITER', piege)}`);
  };
})();
