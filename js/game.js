/*
 * FICHIER : js/game.js
 * CE QU'IL FAIT : Moteur du jeu : profils, mots de passe, progression, sauvegardes.
 * SA FONCTION : Chef d'orchestre des missions.
 */
/* ============================================================
 * MMI Linux Quest — Moteur de jeu
 * Gère : l'état du jeu, le monde initial, le cycle des missions,
 * les indices progressifs, la sauvegarde et le certificat final.
 * ============================================================ */
if (typeof require !== 'undefined' && typeof CONFIG === 'undefined') globalThis.CONFIG = require('./config.js');

const Game = (() => {

  const V = (typeof VFS !== 'undefined' ? VFS : require('./vfs.js'));
  const M = (typeof MISSIONS !== 'undefined' ? MISSIONS : require('./missions.js'));
  if (typeof require !== 'undefined') require('./epreuves.js');
  const {
    HOME
  } = V;

  /** Délai minimal entre deux demandes de quête à l'IA (limite les coûts). */
  const IA_DELAI_MS = 60 * 1000;

  /* v3 : sessions nominatives — une sauvegarde par étudiant sur le poste */
  const SAVE_PREFIX = 'mmi-linux-quest-v3';
  const REGISTRY_KEY = `${SAVE_PREFIX}:etudiants`;
  /** Mot de passe universel : reprend un profil ou autorise suppression / reset. */
  const ADMIN_PASSWORD = 'ADMIN';

  /** Identifiant technique à partir d'un nom (accents/espaces retirés). */
  function slug(s) {
    return String(s).toLowerCase().normalize('NFD').replace(/[̀-ͯ]/g, '')
      .replace(/[^a-z0-9]+/g, '_').replace(/^_+|_+$/g, '') || 'x';
  }

  class GameEngine {
    /**
     * ui : callbacks fournis par l'interface (terminal web ou tests) :
     *  print(text, cls), clear(), openEditor(path, content, writable, user),
     *  onStateChange(), storage {get, set, remove} (facultatif)
     */
    constructor(ui) {
      this.ui = ui;
      this.storage = ui.storage || defaultStorage();
      this.fs = null;
      this.cwd = HOME;
      this.state = null;
      this.finished = false;
      this.player = null; // { prenom, nom } — demandé en début de session
    }

    /* ---------------- Sessions nominatives ---------------- */

    /** Liste des étudiants ayant une partie enregistrée sur ce poste. */
    listPlayers() {
      try {
        const arr = JSON.parse(this.storage.get(REGISTRY_KEY) || '[]');
        return Array.isArray(arr) ? arr : [];
      } catch {
        return [];
      }
    }

    playerId() {
      return `${slug(this.player.nom)}_${slug(this.player.prenom)}`;
    }

    /** Identifiant d'un profil à partir du prénom et du nom (sans être connecté). */
    idFor(prenom, nom) {
      return `${slug(nom)}_${slug(prenom)}`;
    }

    saveKey() {
      return `${SAVE_PREFIX}:save:${this.playerId()}`;
    }
    saveKeyFor(id) {
      return `${SAVE_PREFIX}:save:${id}`;
    }
    pwdKey(id) {
      return `${SAVE_PREFIX}:pwd:${id}`;
    }

    /* ---------------- Mots de passe des profils ----------------
     * Le mot de passe n'est jamais stocké en clair : on garde seulement
     * son empreinte SHA-256 (salée avec l'identifiant du profil).
     * Le mot de passe universel ADMIN permet de reprendre ou de supprimer
     * un profil quand l'étudiant a oublié le sien. */

    hasPassword(id) {
      return !!this.storage.get(this.pwdKey(id));
    }

    /* Le mot de passe est transformé en empreinte : il n'est pas stocké en clair. */
    async hashPassword(id, password) {
      const text = password + '|' + id;
      if (typeof crypto !== 'undefined' && crypto.subtle && typeof TextEncoder !== 'undefined') {
        const buf = await crypto.subtle.digest('SHA-256', new TextEncoder().encode(text));
        return 'sha256:' + [...new Uint8Array(buf)].map(b => b.toString(16).padStart(2, '0')).join('');
      }
      // Repli si crypto.subtle n'est pas disponible (contexte non sécurisé)
      let h = 5381;
      for (let i = 0; i < text.length; i++) h = ((h * 33) ^ text.charCodeAt(i)) >>> 0;
      return 'local:' + h.toString(16);
    }

    async setPassword(id, password) {
      this.storage.set(this.pwdKey(id), await this.hashPassword(id, password));
    }

    /** Vrai si le mot de passe correspond, si c'est ADMIN, ou si le profil n'a pas de mot de passe. */
    async verifyPassword(id, password) {
      if (String(password).trim() === ADMIN_PASSWORD) return true;
      const stored = this.storage.get(this.pwdKey(id));
      if (!stored) return true;
      return stored === await this.hashPassword(id, password);
    }

    /** Supprime un profil : sa partie, son mot de passe et son entrée dans l'annuaire. */
    deletePlayer(id) {
      this.storage.remove(this.saveKeyFor(id));
      this.storage.remove(this.pwdKey(id));
      const players = this.listPlayers().filter(p => p.id !== id);
      this.storage.set(REGISTRY_KEY, JSON.stringify(players));
      if (this.player && this.playerId() === id) this.player = null;
    }

    /**
     * Démarre la session d'un étudiant : reprend sa sauvegarde si elle
     * existe sur ce poste, sinon crée une nouvelle partie.
     * Retourne true si une partie a été reprise.
     */
    startForPlayer(prenom, nom) {
      this.player = {
        prenom: String(prenom).trim(),
        nom: String(nom).trim()
      };
      const resumed = this.loadSave();
      if (!resumed) this.newGame();
      this.updateRegistry();
      this.ui.onStateChange && this.ui.onStateChange();
      return resumed;
    }

    /** Met à jour l'annuaire des parties du poste (pour l'écran d'accueil). */
    updateRegistry() {
      if (!this.player) return;
      try {
        const M2 = (typeof MISSIONS !== 'undefined' ? MISSIONS : require('./missions.js'));
        const players = this.listPlayers().filter(p => p.id !== this.playerId());
        players.unshift({
          id: this.playerId(),
          prenom: this.player.prenom,
          nom: this.player.nom,
          missionsDone: this.finished ? M2.missions.length : this.state.missionIndex,
          missionsTotal: M2.missions.length,
          finished: this.finished,
          lastPlayed: Date.now(),
        });
        this.storage.set(REGISTRY_KEY, JSON.stringify(players));
      } catch {
        /* stockage indisponible */ }
    }

    /** Fin de session : sauvegarde et retour à l'écran d'identification. */
    logoutRequest(ctx) {
      this.tick();
      this.save();
      this.pause = true;
      if (ctx && ctx.sink) {
        ctx.sink.line(`Session de ${this.player.prenom} sauvegardée sur ce poste. À bientôt ! 👋`, 'success');
      }
      if (this.ui.onLogout) this.ui.onLogout();
      else if (ctx && ctx.sink) {
        ctx.sink.line('(Le changement d\'étudiant n\'est disponible que dans le navigateur.)', 'info');
      }
    }

    newGame() {
      this.fs = new V.FileSystem();
      this.cwd = HOME;
      this.finished = false;
      this.state = {
        missionIndex: 0,
        parcoursV: 2,
        alea: M.tirage(),
        hintLevel: 0,
        hintsUsedTotal: 0,
        startTime: Date.now(),
        endTime: null,
        used: new Set(),
        catted: new Set(),
        usedAppend: false,
        flags: {},
        services: {},
        verif: {
          cat: {},
          curl: {},
          perms: {}
        },
        history: [],
        iaCertifiee: null, // trace de la quête complète réussie (certifiée)
      };
      this.buildWorld();
      this.startMission(0, true);
      this.save();
      this.resume();
    }

    /** Construit l'arborescence Linux de départ. */
    buildWorld() {
      const fs = this.fs;
      for (const d of ['bin', 'etc', 'tmp', 'usr', 'var']) fs.mkdir('/' + d, 'root', true);
      fs.mkdir('/var/www', 'root', true);
      fs.mkdir('/home', 'root', true);
      fs.mkdir(HOME, 'root', true);
      // Le home appartient à l'étudiant, mais /home reste à root
      fs.get(HOME).owner = 'etudiant';
      fs.mkdir(`${HOME}/missions`, 'etudiant', true);
      fs.writeFile(`${HOME}/README.txt`,
        `Bienvenue sur le serveur d'entraînement du département ${CONFIG.departement} ! 🎓

Ta première mission t'attend dans le dossier « missions » :
lis le fichier nommé mission_01.txt.

Rappels utiles à tout moment :
  aide         → liste des commandes disponibles
  mission      → rappelle la mission en cours
  indice       → un coup de pouce (jamais la réponse !)
  progression  → où en es-tu dans le jeu
`, 'etudiant');
    }

    /* ---------------- Temps actif (session de l'élève uniquement) ---------------- */
    /* Compte le temps actif uniquement. */
    tick() {
      if (!this.player || !this.state || this.pause || this.finished) {
        this.lastTick = null;
        return;
      }
      const now = Date.now();
      // Un trou de plus de 2 min = page fermée ou veille : il n'est pas compté.
      if (this.lastTick && now - this.lastTick <= 120000) this.state.activeMs = (this.state.activeMs || 0) + now - this.lastTick;
      this.lastTick = now;
    }

    resume() {
      this.pause = false;
      this.lastTick = null;
      this.tick();
    }

    /* ---------------- Cycle des missions ---------------- */

    currentMission() {
      return M.missions[this.state.missionIndex] || null;
    }

    /* Prépare une mission et ses fichiers. */
    startMission(index, silentIntro = false) {
      const m = M.missions[index];
      if (!m) return;
      this.state.missionIndex = index;
      this.state.hintLevel = 0;
      this.state.used = new Set();
      m.setup({
        fs: this.fs,
        state: this.state
      });
      this.fs.writeFile(m.fichier, m.texte, 'etudiant');
      const p = V.pretty(m.fichier);
      if (!silentIntro) {
        this.ui.print('', null);
        this.ui.print(`📬 Nouvelle mission débloquée : « ${m.titre} »`, 'mission');
        this.ui.print('   Ses objectifs sont affichés dans le cadre de mission.', 'mission');
      }
      this.ui.onStateChange && this.ui.onStateChange();
    }

    /** Appelé après chaque commande : vérifie la mission en cours. */
    /* Après chaque commande : la mission est-elle réussie ? */
    checkMission() {
      if (this.finished) return;
      const m = this.currentMission();
      if (!m) return;
      const ctx = {
        fs: this.fs,
        state: this.state,
        cwd: this.cwd
      };
      let ok = false;
      try {
        ok = m.check(ctx);
      } catch {
        ok = false;
      }
      (this.state.annonce || []).splice(0).forEach(t => this.ui.print(t, 'success'));
      if (!ok) return;

      this.ui.print('', null);
      this.ui.print(`✅ MISSION ${m.id} RÉUSSIE — ${m.titre}`, 'success');
      if (m.bravo) this.ui.print(m.bravo, 'success');

      const next = this.state.missionIndex + 1;
      if (next < M.missions.length) {
        this.startMission(next);
      } else {
        this.finishGame();
      }
      this.save();
    }

    finishGame() {
      this.finished = true;
      this.state.endTime = Date.now();
      const mins = Math.round((this.state.activeMs || 0) / 60000);
      const h = Math.floor(mins / 60),
        mn = mins % 60;
      const duree = h > 0 ? `${h} h ${String(mn).padStart(2, '0')} min` : `${mn} min`;
      this.ui.print('', null);
      this.ui.print(
        `
   ██████████████████████████████████████████████████████
   █                                                    █
   █          🏆  CERTIFICAT MMI LINUX QUEST  🏆         █
   █                                                    █
   █   Décerné à : etudiant@serveur-mmi                 █
   █                                                    █
   █   Pour avoir maîtrisé le terminal Linux :          █
   █   navigation, fichiers, droits, sudo, apt,         █
   █   services système et déploiement web !            █
   █                                                    █
   █   Durée du parcours : ${duree.padEnd(27)}█
   █   Indices utilisés  : ${String(this.state.hintsUsedTotal).padEnd(27)}█
   █                                                    █
   █   Félicitations, futur(e) pro du multimédia ! 🎓   █
   █                                                    █
   ██████████████████████████████████████████████████████
`, 'success');
      this.ui.print('Le jeu est terminé, mais le terminal reste ouvert : entraîne-toi librement !', 'info');
      this.ui.print('📜 Pour télécharger ton certificat officiel en PDF : tape  certificat', 'mission');
      this.ui.print('Pour tout recommencer : reset --confirm', 'info');
      this.ui.onStateChange && this.ui.onStateChange();
      this.ui.onGameFinished && this.ui.onGameFinished();
    }

    /** Statistiques pour le certificat PDF. */
    getStats() {
      const M2 = (typeof MISSIONS !== 'undefined' ? MISSIONS : require('./missions.js'));
      const mins = Math.round((this.state.activeMs || 0) / 60000);
      const h = Math.floor(mins / 60),
        mn = mins % 60;
      return {
        duree: h > 0 ? `${h} h ${String(mn).padStart(2, '0')} min` : `${mn} min`,
        missionsTotal: M2.missions.length,
        missionsDone: this.finished ? M2.missions.length : this.state.missionIndex,
        finished: this.finished,
        indices: this.state.hintsUsedTotal,
        parcours: M2.missions.slice(18).map((m, i) => ({
          titre: m.titre,
          total: m.objectifs,
          faits: this.finished || this.state.missionIndex > 18 + i ? m.objectifs :
            this.state.missionIndex === 18 + i ? (this.state.faits || []).filter(Boolean).length : 0
        })),
        date: new Date(this.state.endTime || Date.now())
          .toLocaleDateString('fr-FR', {
            day: 'numeric',
            month: 'long',
            year: 'numeric'
          }),
      };
    }

    /**
     * Commande « certificat » : ouvre la fenêtre du certificat.
     * Disponible à tout moment — avant la fin, le document portera
     * la mention « NON TERMINÉ » (utile si la séance s'achève avant
     * la fin du parcours).
     */
    requestCertificate(ctx) {
      if (!this.ui.onGameFinished) {
        ctx.sink && ctx.sink.line('(La génération du certificat n\'est disponible que dans le navigateur.)', 'info');
        return;
      }
      if (!this.finished && ctx.sink) {
        const stats = this.getStats();
        ctx.sink.line(`Parcours en cours (${stats.missionsDone}/${stats.missionsTotal} missions) : le document portera la mention « NON TERMINÉ ».`, 'info');
        ctx.sink.line('Tu pourras rééditer un certificat complet quand tu auras tout terminé. 💪', 'info');
      }
      this.ui.onGameFinished();
    }

    /* ---------------- Indices (jamais la réponse) ---------------- */

    giveHint(ctx) {
      const m = this.currentMission();
      if (this.finished) {
        ctx.sink.line('Toutes les épreuves sont terminées ! 🎉');
        return;
      }
      if (!m) return;
      const level = Math.min(this.state.hintLevel, m.indices.length - 1);
      ctx.sink.line(`💡 Indice ${level + 1}/${m.indices.length} — Mission ${m.id} :`, 'hint');
      ctx.sink.line('   ' + m.indices[level], 'hint');
      if (this.state.hintLevel < m.indices.length - 1) {
        ctx.sink.line('   (retape « indice » pour un indice plus précis)', 'info');
      } else {
        ctx.sink.line('   (c\'était l\'indice le plus précis — relis aussi la mission avec « mission »)', 'info');
      }
      if (this.state.hintLevel < m.indices.length) {
        this.state.hintLevel++;
        this.state.hintsUsedTotal++;
      }
      this.save();
    }

    remindMission(ctx) {
      const m = this.currentMission();
      if (this.finished) {
        ctx.sink.line('🎉 Toutes les missions sont terminées !', 'success');
        return;
      }
      if (!m) return;
      ctx.sink.line(`Mission en cours : n°${m.id} — ${m.titre}`, 'mission');
      ctx.sink.line(`Consignes complètes dans le fichier ${V.pretty(m.fichier)}`, 'mission');
    }

    showProgress(ctx) {
      const idx = this.finished ? M.missions.length : this.state.missionIndex;
      ctx.sink.line(`Progression : ${idx}/${M.missions.length} missions réussies`, 'info');
      M.missions.forEach((m, i) => {
        const done = i < idx;
        const current = i === idx && !this.finished;
        const icon = done ? '✅' : current ? '👉' : '🔒';
        const title = done || current ? m.titre : '???';
        ctx.sink.line(` ${icon} Mission ${String(m.id).padStart(2)} : ${title}`, done ? 'success' : current ? 'mission' : null);
      });
      const mins = Math.round((this.state.activeMs || 0) / 60000);
      ctx.sink.line(`Temps de jeu : ${mins} min — Indices utilisés : ${this.state.hintsUsedTotal}`, 'info');
    }

    /* ---------------- Callbacks appelés par le shell ---------------- */

    clearScreen() {
      this.ui.clear && this.ui.clear();
    }

    openEditor(path, content, writable, user) {
      this.ui.openEditor(path, content, writable, user);
    }

    /** Appelé par l'éditeur quand l'utilisateur enregistre. */
    saveFromEditor(path, content, user) {
      const r = this.fs.writeFile(path, content, user);
      if (r.error) {
        this.ui.print(`nano: ${r.error}`, 'error');
        this.ui.print('   💡 Ce fichier appartient à root : il faut ouvrir nano avec sudo...', 'hint');
        return false;
      }
      this.ui.print(`[ ${V.pretty(path)} enregistré ]`, 'success');
      this.checkMission();
      this.save();
      return true;
    }

    resetGame() {
      this.storage.remove(this.saveKey());
      this.ui.print(`Partie de ${this.player.prenom} réinitialisée. Bonne chance pour cette nouvelle partie ! 🍀`, 'info');
      this.newGame();
      this.updateRegistry();
      this.ui.clear && this.ui.clear();
      this.printWelcome();
      this.ui.onStateChange && this.ui.onStateChange();
    }

    /* ---------------- Exécution d'une ligne ---------------- */

    execute(line) {
      this.tick();
      if (this.state) this.state.derniere = line;
      const S = (typeof Shell !== 'undefined' ? Shell : require('./commands.js'));
      if (line.trim()) this.state.history.push(line.trim());
      S.run(line, {
        fs: this.fs,
        getCwd: () => this.cwd,
        setCwd: (p) => {
          this.cwd = p;
        },
        state: this.state,
        game: this,
        sink: {
          push: (text, cls) => this.ui.print(text, cls, true),
          line: (text, cls) => this.ui.print((text || '') + '\n', cls, true),
          text: () => '',
        },
      });
      this.checkMission();
      this.save();
    }

    printWelcome() {
      this.ui.print(
        ` __  __ __  __ ___   _     _                     ___                  _
|  \\/  |  \\/  |_ _| | |   (_)_ _  _  ___ __    / _ \\ _  _ ___ ___| |_
| |\\/| | |\\/| || |  | |__ | | ' \\| || \\ \\ /   | (_) | || / -_|_-<  _|
|_|  |_|_|  |_|___| |____||_|_||_|\\_,_/_\\_\\    \\__\\_\\\\_,_\\___/__/\\__|
`, 'logo');
      this.ui.print(`Bienvenue sur le serveur d'entraînement Linux du ${CONFIG.formation} ! 🐧`, 'info');
      const who = this.player ? ` — ${this.player.prenom} ${this.player.nom.toUpperCase()}` : '';
      this.ui.print(`Session ouverte : etudiant@serveur-mmi${who}`, 'info');
      this.ui.print('', null);
      this.ui.print('Pour commencer, lis le fichier d\'accueil nommé README.txt', 'mission');
      this.ui.print('', null);
    }

    /* ---------------- Sauvegarde ---------------- */

    /** Instantané sérialisable de la partie en cours. */
    snapshot() {
      return {
        savedAt: Date.now(),
        player: this.player,
        fs: this.fs.toJSON(),
        cwd: this.cwd,
        finished: this.finished,
        state: {
          ...this.state,
          used: [...this.state.used],
          catted: [...this.state.catted],
        },
      };
    }

    save() {
      if (!this.player) return;
      try {
        const snap = this.snapshot();
        this.savedAt = snap.savedAt;
        this.storage.set(this.saveKey(), JSON.stringify(snap));
        this.updateRegistry();
        this.ui.onSave && this.ui.onSave();
      } catch {
        /* stockage indisponible : le jeu reste jouable sans sauvegarde */ }
    }

    /** Date de la dernière sauvegarde locale d'un profil (0 si aucune). */
    savedAtFor(id) {
      try {
        const raw = this.storage.get(this.saveKeyFor(id));
        return raw ? (Number(JSON.parse(raw).savedAt) || 0) : 0;
      } catch {
        return 0;
      }
    }

    loadSave(rawData) {
      try {
        const raw = rawData || this.storage.get(this.saveKey());
        if (!raw) return false;
        const data = JSON.parse(raw);
        this.fs = V.FileSystem.fromJSON(data.fs);
        this.cwd = data.cwd || HOME;
        this.finished = !!data.finished;
        this.savedAt = Number(data.savedAt) || 0;
        if (data.player) this.player = data.player;
        this.state = {
          ...data.state,
          used: new Set(data.state.used),
          catted: new Set(data.state.catted),
        };
        // Parcours à 48 missions : les 3 missions jokers s'insèrent avant l'ancienne 19.
        if (this.state.parcoursV !== 2) {
          this.state.parcoursV = 2;
          if (this.state.faits && this.state.missionIndex >= 18) {
            this.state.missionIndex += 3;
            if (!this.finished) this.startMission(this.state.missionIndex);
          }
        }
        if (this.finished && this.state.missionIndex + 1 < M.missions.length) {
          this.finished = false;
          this.state.endTime = null;
          this.startMission(this.state.missionIndex + 1);
        }
        // Sauvegardes de l'ancienne version à 35 épreuves : reprise à la mission 19.
        if (this.state.missionIndex >= 18 && !this.state.faits) {
          this.finished = false;
          this.state.endTime = null;
          this.startMission(18);
        }
        this.resume();
        return true;
      } catch {
        return false;
      }
    }

    /** Remplace la partie locale par une sauvegarde (objet déjà parsé). */
    restoreSave(save) {
      if (!save || !save.player) return false;
      this.player = {
        prenom: save.player.prenom,
        nom: save.player.nom
      };
      const ok = this.loadSave(JSON.stringify(save));
      if (ok) this.save();
      return ok;
    }

    /* ---------------- Export / import de sauvegarde ----------------
     * Le fichier exporté (JSON) contient la partie complète et l'empreinte
     * du mot de passe du profil : réimporté sur un autre poste, l'étudiant
     * retrouve sa progression avec le même mot de passe. */

    exportPayload() {
      const id = this.playerId();
      let save = null;
      try {
        save = JSON.parse(this.storage.get(this.saveKey()) || 'null');
      } catch {
        /* ignore */ }
      if (!save) save = this.snapshot();
      return {
        format: 'mmi-linux-quest-save',
        version: 3,
        exportedAt: new Date().toISOString(),
        player: this.player,
        profile: this.listPlayers().find(p => p.id === id) || null,
        passwordHash: this.storage.get(this.pwdKey(id)) || null,
        save,
      };
    }

    requestExport(ctx) {
      if (!this.player || !this.state) {
        ctx.sink && ctx.sink.line('export : aucune session ouverte.', 'error');
        return;
      }
      if (!this.ui.downloadFile) {
        ctx.sink && ctx.sink.line('(L\'export de sauvegarde n\'est disponible que dans le navigateur.)', 'info');
        return;
      }
      const id = this.playerId();
      const name = `sauvegarde_${id}.json`;
      this.ui.downloadFile(name, JSON.stringify(this.exportPayload(), null, 2));
      ctx.sink && ctx.sink.line(`💾 Sauvegarde exportée : ${name}`, 'success');
      ctx.sink && ctx.sink.line('   Réimporte-la sur un autre poste avec la commande import (ou le bouton « 📥 Importer une sauvegarde » de l\'écran d\'identification).', 'info');
    }

    /** Importe un fichier de sauvegarde (objet déjà parsé). */
    importPayload(payload, opts = {}) {
      if (!payload || payload.format !== 'mmi-linux-quest-save' || !payload.save || typeof payload.save !== 'object') {
        return {
          ok: false,
          error: 'fichier de sauvegarde non reconnu.'
        };
      }
      const save = payload.save;
      const player = save.player;
      if (!player || typeof player.prenom !== 'string' || typeof player.nom !== 'string' || !player.prenom.trim() || !player.nom.trim()) {
        return {
          ok: false,
          error: 'sauvegarde incomplète : nom de l\'étudiant absent.'
        };
      }
      if (!save.fs || !save.state || !Array.isArray(save.state.used) || !Array.isArray(save.state.catted)) {
        return {
          ok: false,
          error: 'sauvegarde illisible ou corrompue.'
        };
      }
      const id = this.idFor(player.prenom, player.nom);
      if (!opts.allowOther && this.player && this.playerId() !== id) {
        return {
          ok: false,
          error: `cette sauvegarde appartient à ${player.prenom} ${player.nom.toUpperCase()}. Tape exit, puis importe-la depuis l'écran d'identification.`
        };
      }
      const existant = this.savedAtFor(id);
      if (existant > (Number(save.savedAt) || 0) && typeof confirm === 'function' &&
        !confirm('La partie présente sur ce poste est plus récente que ce fichier. La remplacer ?')) {
        return {
          ok: false,
          error: 'import annulé : partie plus récente conservée.'
        };
      }
      this.player = {
        prenom: player.prenom.trim(),
        nom: player.nom.trim()
      };
      if (!this.loadSave(JSON.stringify(save))) {
        return {
          ok: false,
          error: 'sauvegarde illisible ou corrompue.'
        };
      }
      const hash = payload.passwordHash;
      if (typeof hash === 'string' && (hash.startsWith('sha256:') || hash.startsWith('local:'))) {
        this.storage.set(this.pwdKey(id), hash);
      }
      this.save();
      this.ui.onStateChange && this.ui.onStateChange();
      return {
        ok: true,
        player: this.player,
        id
      };
    }

    async requestImport(ctx) {
      if (!this.ui.pickFile) {
        ctx.sink && ctx.sink.line('(L\'import de sauvegarde n\'est disponible que dans le navigateur.)', 'info');
        return;
      }
      const text = await this.ui.pickFile();
      if (text === null) {
        ctx.sink && ctx.sink.line('Import annulé.', 'info');
        return;
      }
      let payload;
      try {
        payload = JSON.parse(text);
      } catch {
        ctx.sink && ctx.sink.line('import : fichier JSON illisible.', 'error');
        return;
      }
      const r = this.importPayload(payload);
      if (!r.ok) {
        ctx.sink && ctx.sink.line(`import : ${r.error}`, 'error');
        return;
      }
      ctx.sink && ctx.sink.line(`📥 Sauvegarde de ${r.player.prenom} ${r.player.nom.toUpperCase()} importée.`, 'success');
    }

    /** Données envoyées au serveur de sauvegarde en ligne. */
    cloudPayload(password) {
      const id = this.playerId();
      return {
        id,
        prenom: this.player.prenom,
        nom: this.player.nom,
        password,
        profile: {
          id,
          prenom: this.player.prenom,
          nom: this.player.nom,
          missionsDone: this.finished ? M.missions.length : this.state.missionIndex,
          missionsTotal: M.missions.length,
          finished: this.finished,
          lastPlayed: Date.now(),
        },
        savedAt: Date.now(),
        save: this.snapshot(),
      };
    }
  }

  function defaultStorage() {
    if (typeof localStorage !== 'undefined') {
      return {
        get: k => localStorage.getItem(k),
        set: (k, v) => localStorage.setItem(k, v),
        remove: k => localStorage.removeItem(k),
      };
    }
    const mem = {};
    return {
      get: k => mem[k] || null,
      set: (k, v) => {
        mem[k] = v;
      },
      remove: k => {
        delete mem[k];
      }
    };
  }

  return {
    GameEngine,
    SAVE_PREFIX,
    REGISTRY_KEY,
    ADMIN_PASSWORD
  };
})();

if (typeof module !== 'undefined') module.exports = Game;
