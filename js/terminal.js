/*
 * FICHIER : js/terminal.js
 * CE QU'IL FAIT : Gère l'écran : saisie, affichage, éditeur, connexion, chronomètre.
 * SA FONCTION : Fait le lien entre l'élève et le moteur du jeu.
 */
/* ============================================================
 * MMI Linux Quest — Interface du terminal (navigateur)
 * Gère : affichage, saisie, historique (flèches), complétion Tab,
 * éditeur nano (modale) et barre de progression.
 * ============================================================ */

(() => {
  const output = document.getElementById('output');
  const input = document.getElementById('cmdline');
  const promptEl = document.getElementById('prompt');
  const screen = document.getElementById('screen');
  const missionLabel = document.getElementById('mission-label');
  const progressBar = document.getElementById('progress-bar');
  const timerEl = document.getElementById('timer');

  /* Éditeur nano */
  const editor = document.getElementById('editor');
  const editorTitle = document.getElementById('editor-title');
  const editorArea = document.getElementById('editor-area');
  const editorSave = document.getElementById('editor-save');
  const editorQuit = document.getElementById('editor-quit');
  let editorCtx = null; // { path, user, writable }

  let histIndex = -1;
  let histDraft = '';

  /* ---------------- Affichage ---------------- */

  function print(text, cls, raw = false) {
    const span = document.createElement('span');
    const brut = raw ? text : text + '\n';
    // Cases d'objectifs : chacune reste « vivante », même plus haut dans l'écran.
    const titre = /MISSION (\d+) —/.exec(brut);
    const num = titre ? +titre[1] : game.state ? game.state.missionIndex + 1 : 0;
    let k = 0;
    brut.split(/(^\s*\d+\..*(?:☐|✅)$)/m).forEach((part) => {
      const obj = /^(\s*(\d+)\..*)(☐|✅)$/.exec(part);
      if (!obj) {
        span.appendChild(document.createTextNode(part));
        return;
      }
      const box = document.createElement('span');
      box.dataset.mission = num;
      box.dataset.objectif = k = +obj[2];
      box.textContent = obj[3];
      span.append(obj[1], box);
    });
    if (cls) span.className = 'c-' + cls;
    output.appendChild(span);
    screen.scrollTop = screen.scrollHeight;
  }

  function clear() {
    output.innerHTML = '';
  }

  /* ---------------- Sauvegarde en ligne (serveur local, optionnel) ----------------
   * Si le jeu est ouvert depuis server.js, chaque sauvegarde est envoyée au
   * serveur : l'étudiant retrouve sa partie sur n'importe quel poste.
   * Sans serveur (GitHub Pages, fichier local), la sauvegarde reste locale. */
  let sessionPassword = null; // mot de passe de la session en cours (jamais stocké)
  let pendingCloud = null; // dernière sauvegarde à envoyer
  let cloudTimer = null;
  let cloudBusy = false;
  let cloudWarned = false;
  let remotePlayers = []; // profils connus du serveur

  function scheduleCloudSave() {
    if (!game.player || !sessionPassword || !Cloud.available()) return;
    try {
      pendingCloud = game.cloudPayload(sessionPassword);
    } catch {
      return;
    }
    clearTimeout(cloudTimer);
    cloudTimer = setTimeout(flushCloudSave, 900);
  }

  async function flushCloudSave() {
    clearTimeout(cloudTimer);
    cloudTimer = null;
    const payload = pendingCloud;
    pendingCloud = null;
    if (!payload || !Cloud.available()) return;
    if (cloudBusy) {
      pendingCloud = payload;
      scheduleCloudSave();
      return;
    }
    cloudBusy = true;
    try {
      const r = await Cloud.save(payload);
      if (r && !r.ok && r.status === 483 && !cloudWarned) {
        cloudWarned = true;
        print('⚠️  Sauvegarde en ligne refusée (mot de passe modifié ?). Ta partie reste enregistrée sur ce poste.\n', 'hint', true);
      }
    } finally {
      cloudBusy = false;
    }
  }

  /** Télécharge un texte comme fichier (commande export). */
  function downloadFile(name, content) {
    const blob = new Blob([content], {
      type: 'application/json'
    });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = name;
    document.body.appendChild(a);
    a.click();
    a.remove();
    setTimeout(() => URL.revokeObjectURL(url), 1000);
  }

  /** Ouvre une fenêtre de choix de fichier et renvoie son texte (ou null). */
  function pickFile() {
    return new Promise((resolve) => {
      const inp = document.getElementById('import-file');
      if (!inp) {
        resolve(null);
        return;
      }
      inp.value = '';
      const onCancel = () => {
        inp.removeEventListener('change', onChange);
        resolve(null);
      };
      const onChange = () => {
        inp.removeEventListener('cancel', onCancel);
        inp.removeEventListener('change', onChange);
        const f = inp.files && inp.files[0];
        if (!f) {
          resolve(null);
          return;
        }
        const reader = new FileReader();
        reader.onload = () => resolve(String(reader.result || ''));
        reader.onerror = () => resolve(null);
        reader.readAsText(f);
      };
      inp.addEventListener('cancel', onCancel, {
        once: true
      });
      inp.addEventListener('change', onChange);
      inp.click();
    });
  }

  /* ---------------- Moteur de jeu ---------------- */

  const game = new Game.GameEngine({
    print: (text, cls, raw) => print(text, cls, raw),
    clear,
    openEditor,
    onStateChange: updateHeader,
    onGameFinished: openCertModal,
    onSave: scheduleCloudSave,
    onLogout: () => {
      flushCloudSave();
      sessionPassword = null;
      showLogin();
    },
    downloadFile,
    pickFile,
  });

  function promptText() {
    const p = VFS.pretty(game.cwd);
    return `etudiant@serveur-mmi:${p}$ `;
  }

  const studentLabel = document.getElementById('student-label');

  function cocher() {
    if (!game.state) return;
    const courante = game.state.missionIndex + 1;
    output.querySelectorAll('[data-objectif]').forEach((box) => {
      const m = +box.dataset.mission;
      if (game.finished || m < courante || (m === courante && (game.state.faits || [])[box.dataset.objectif - 1])) box.textContent = '✅';
    });
  }

  /* Rafraîchit la barre du haut et le cadre de mission. */
  function updateHeader() {
    Panneau.maj(game);
    cocher();
    if (!game.state) return;
    const total = MISSIONS.missions.length;
    const done = game.finished ? total : game.state.missionIndex;
    const m = game.currentMission();
    if (!game.finished) {
      missionLabel.textContent = `Mission ${m.id}/${total} — ${m.titre}`;
      progressBar.style.width = Math.round((done / total) * 100) + '%';
    } else {
      missionLabel.textContent = `🏆 ${total} missions terminées`;
      progressBar.style.width = '100%';
    }
    promptEl.textContent = promptText();
    studentLabel.textContent = game.player ?
      `👤 ${game.player.prenom} ${game.player.nom.toUpperCase()}` :
      '';
  }

  /* Met à jour le chronomètre affiché. */
  function tickTimer() {
    if (!game.state) return;
    game.tick();
    const s = Math.floor((game.state.activeMs || 0) / 1000),
      mins = Math.floor(s / 60);
    const h = Math.floor(mins / 60),
      mn = mins % 60;
    timerEl.textContent = `⏱ ${h}:${String(mn).padStart(2, '0')}:${String(s % 60).padStart(2, '0')}`;
  }
  window.addEventListener('pagehide', () => {
    if (game.player && !game.pause) {
      game.tick();
      game.save();
    }
  });

  /* ---------------- Saisie ---------------- */

  /* Appelée quand l'élève valide une ligne. */
  function runLine(line) {
    print(promptText(), 'prompt', true);
    print(line + '\n', 'typed', true);
    input.value = '';
    histIndex = -1;
    histDraft = '';
    Linux.run(game, line).then(() => {
      Panneau.commande(game, line);
      updateHeader();
    });
  }

  window.addEventListener('keydown', e => {
    if (e.ctrlKey && e.key === 'c' && !String(window.getSelection())) Linux.stop();
  }, true);

  function submit() {
    const line = input.value;
    /* « reset --confirm » efface la progression : mot de passe demandé */
    if (game.player && /^\s*(reset|recommencer)\s+--confirm\s*$/.test(line)) {
      input.value = '';
      guardReset(line);
      return;
    }
    runLine(line);
  }

  async function guardReset(line) {
    const id = game.playerId();
    if (game.hasPassword(id)) {
      const answer = await askPassword({
        mode: 'verify',
        title: '♻️ Recommencer la partie',
        message: 'Recommencer efface toute ta progression. Tape ton mot de passe (ou ADMIN).',
      });
      if (!answer) {
        print('reset annulé : mot de passe demandé.\n', 'hint', true);
        input.focus();
        return;
      }
      if (!(await game.verifyPassword(id, answer.password))) {
        print('reset: mot de passe incorrect — partie inchangée.\n', 'error', true);
        input.focus();
        return;
      }
    }
    runLine(line);
    input.focus();
  }

  input.addEventListener('keydown', (e) => {
    if (e.key === 'Enter') {
      e.preventDefault();
      submit();
    } else if (e.key === 'ArrowUp') {
      e.preventDefault();
      const h = game.state.history;
      if (!h.length) return;
      if (histIndex === -1) {
        histDraft = input.value;
        histIndex = h.length - 1;
      } else if (histIndex > 0) histIndex--;
      input.value = h[histIndex];
      requestAnimationFrame(() => input.setSelectionRange(input.value.length, input.value.length));
    } else if (e.key === 'ArrowDown') {
      e.preventDefault();
      const h = game.state.history;
      if (histIndex === -1) return;
      histIndex++;
      if (histIndex >= h.length) {
        histIndex = -1;
        input.value = histDraft;
      } else input.value = h[histIndex];
    } else if (e.key === 'Tab') {
      e.preventDefault();
      autocomplete();
    } else if (e.key === 'l' && e.ctrlKey) {
      e.preventDefault();
      clear();
    } else if (e.key === 'c' && e.ctrlKey &&
      !window.getSelection().toString() &&
      input.selectionStart === input.selectionEnd) {
      e.preventDefault();
      print(promptText(), 'prompt', true);
      print(input.value + '^C\n', 'typed', true);
      input.value = '';
    }
  });

  /* Clic n'importe où dans le terminal → focus sur la saisie */
  screen.addEventListener('mouseup', () => {
    if (!window.getSelection().toString()) input.focus();
  });

  /* ---------------- Copier-coller libre ----------------
   * Le texte du terminal, du mémo et de l'éditeur est sélectionnable et
   * copiable (Ctrl+C, clic droit), et collable (Ctrl+V, clic droit,
   * glisser-déposer) dans la ligne de commande et dans l'éditeur. */

  /* ---------------- Complétion Tab ---------------- */

  function autocomplete() {
    const line = input.value;
    const beforeCursor = line.slice(0, input.selectionStart);
    const m = beforeCursor.match(/(^|[\s|>]+)([^\s|>]*)$/);
    if (!m) return;
    const partial = m[2];
    const isFirstWord = beforeCursor.trim() === partial ||
      beforeCursor.trim() === 'sudo ' + partial;

    let candidates = [];
    if (isFirstWord && !partial.includes('/')) {
      candidates = Object.keys(Shell.COMMANDS).filter(c => c.startsWith(partial));
      if ('sudo'.startsWith(partial)) candidates.push('sudo');
    } else {
      /* Complétion de chemin */
      const slash = partial.lastIndexOf('/');
      const dirPart = slash >= 0 ? partial.slice(0, slash + 1) : '';
      const base = slash >= 0 ? partial.slice(slash + 1) : partial;
      const absDir = VFS.normalize(dirPart || '.', game.cwd);
      const node = game.fs.get(absDir);
      if (node && node.type === 'dir') {
        candidates = Object.entries(node.children)
          .filter(([name]) => name.startsWith(base) && (base.startsWith('.') || !name.startsWith('.')))
          .map(([name, child]) => dirPart + name + (child.type === 'dir' ? '/' : ''));
      }
    }
    candidates = [...new Set(candidates)].sort();
    if (!candidates.length) return;

    if (candidates.length === 1) {
      const completed = candidates[0] + (candidates[0].endsWith('/') ? '' : ' ');
      replacePartial(partial, completed);
    } else {
      /* Complète le préfixe commun, sinon liste les possibilités */
      let common = candidates[0];
      for (const c of candidates) {
        while (!c.startsWith(common)) common = common.slice(0, -1);
      }
      if (common.length > partial.length) {
        replacePartial(partial, common);
      } else {
        print(promptText() + line + '\n', 'prompt', true);
        print(candidates.map(c => c.replace(/\/$/, '')).join('  ') + '\n', null, true);
      }
    }
  }

  function replacePartial(partial, completed) {
    const pos = input.selectionStart;
    const before = input.value.slice(0, pos - partial.length);
    const after = input.value.slice(pos);
    input.value = before + completed + after;
    const newPos = (before + completed).length;
    input.setSelectionRange(newPos, newPos);
  }

  /* ---------------- Éditeur nano ---------------- */

  function openEditor(path, content, writable, user) {
    const title = `GNU nano (simulé) — ${VFS.pretty(path)}${writable ? '' : '  [lecture seule]'}`;
    editorCtx = {
      path,
      user,
      writable,
      title
    };
    editorTitle.textContent = title;
    editorArea.value = content;
    editor.classList.add('visible');
    editorArea.focus();
  }

  function closeEditor() {
    editor.classList.remove('visible');
    editorCtx = null;
    input.focus();
  }

  function saveEditor() {
    if (!editorCtx) return;
    game.saveFromEditor(editorCtx.path, editorArea.value, editorCtx.user);
    updateHeader();
  }

  editorSave.addEventListener('click', saveEditor);
  editorQuit.addEventListener('click', closeEditor);
  editorArea.addEventListener('keydown', (e) => {
    if (e.ctrlKey && (e.key === 'o' || e.key === 's')) {
      e.preventDefault();
      saveEditor();
    }
    if (e.ctrlKey && e.key === 'x') {
      e.preventDefault();
      closeEditor();
    }
    if (e.key === 'Escape') {
      e.preventDefault();
      closeEditor();
    }
  });


  /* ---------------- Fenêtres d'aide de la barre du haut ----------------
   * « 📋 Commandes » (mémo des commandes) et « 🌳 Arborescence » (schéma
   * de l'arborescence Linux) : ouverture par le bouton, fermeture par
   * « Fermer », Échap ou un clic à côté, puis retour au terminal. */
  function fenetreAide(modalId, btnId, closeId) {
    const modal = document.getElementById(modalId);
    const closeBtn = document.getElementById(closeId);
    const fermer = () => {
      modal.classList.remove('visible');
      input.focus();
    };
    document.getElementById(btnId).addEventListener('click', () => {
      modal.classList.add('visible');
      closeBtn.focus();
    });
    closeBtn.addEventListener('click', fermer);
    modal.addEventListener('click', (e) => {
      if (e.target === modal) fermer();
    });
    document.addEventListener('keydown', (e) => {
      if (e.key === 'Escape' && modal.classList.contains('visible')) {
        e.preventDefault();
        fermer();
      }
    });
  }

  fenetreAide('memomodal', 'memo-btn', 'memo-close');
  fenetreAide('treemodal', 'tree-btn', 'tree-close');

  /* ---------------- Pop-up du certificat PDF ---------------- */

  const certModal = document.getElementById('certmodal');
  const certTitle = document.getElementById('certmodal-title');
  const certDesc = document.getElementById('certmodal-desc');
  const certIdentity = document.getElementById('cert-identity');
  const certError = document.getElementById('cert-error');
  const certGenerate = document.getElementById('cert-generate');
  const certCancel = document.getElementById('cert-cancel');

  function openCertModal() {
    certError.textContent = '';
    certIdentity.textContent = `👤 ${game.player.prenom} ${game.player.nom.toUpperCase()}`;
    if (game.finished) {
      certTitle.textContent = '🏆 Certificat de réussite';
      certDesc.innerHTML = `Félicitations, tu as terminé les ${MISSIONS.missions.length} missions !<br>Ton certificat PDF sera établi au nom de :`;
    } else {
      const s = game.getStats();
      certTitle.textContent = '📜 Attestation de parcours';
      certDesc.innerHTML = `Séance terminée avant la fin du jeu ? Pas de souci !<br>` +
        `Le document PDF portera la mention <b>« NON TERMINÉ »</b> ` +
        `(${s.missionsDone}/${s.missionsTotal} missions réussies) et inclura ` +
        `l'historique de tes commandes. Il sera établi au nom de :`;
    }
    certModal.classList.add('visible');
    certGenerate.focus();
  }

  function closeCertModal() {
    certModal.classList.remove('visible');
    input.focus();
  }

  async function generateCertificate() {
    const {
      prenom,
      nom
    } = game.player;
    certError.textContent = '';
    certGenerate.disabled = true;
    certGenerate.textContent = 'Génération en cours…';
    try {
      const res = await Certificate.generate({
        prenom,
        nom,
        stats: game.getStats(),
        history: game.state.history,
      });
      closeCertModal();
      const mention = game.finished ? `Bravo ${prenom} !` : `(mention « Non terminé » — reviens le compléter !)`;
      print(`📜 Certificat PDF généré et téléchargé (${res.pages} page${res.pages > 1 ? 's' : ''}). ${mention}\n`, 'success', true);
      if (!res.logosOk) {
        print('⚠️  Les logos n\'ont pas pu être intégrés (ouverture en fichier local ?) — le certificat reste valide.\n', 'hint', true);
      }
    } catch (e) {
      certError.textContent = 'Échec de la génération du PDF : ' + e.message;
    } finally {
      certGenerate.disabled = false;
      certGenerate.textContent = '📜 Télécharger le certificat PDF';
    }
  }

  certGenerate.addEventListener('click', generateCertificate);
  certCancel.addEventListener('click', () => {
    closeCertModal();
    print('Tu pourras générer ton certificat à tout moment avec la commande « certificat »\nou le bouton 📜 de la barre du bas.\n', 'info', true);
  });

  /* Bouton « certificat » de la barre du bas : disponible à tout moment */
  const hintCert = document.getElementById('hint-cert');
  hintCert.addEventListener('click', openCertModal);
  hintCert.addEventListener('keydown', (e) => {
    if (e.key === 'Enter' || e.key === ' ') {
      e.preventDefault();
      openCertModal();
    }
  });

  /* ---------------- Écran d'identification ---------------- */

  const loginModal = document.getElementById('loginmodal');
  const loginPrenom = document.getElementById('login-prenom');
  const loginNom = document.getElementById('login-nom');
  const loginError = document.getElementById('login-error');
  const loginStart = document.getElementById('login-start');
  const loginSessions = document.getElementById('login-sessions');
  const loginList = document.getElementById('login-list');

  /* ---------------- Fenêtre mot de passe ---------------- */

  const pwdModal = document.getElementById('pwdmodal');
  const pwdTitle = document.getElementById('pwd-title');
  const pwdMessage = document.getElementById('pwd-message');
  const pwdInput = document.getElementById('pwd-input');
  const pwdConfirmRow = document.getElementById('pwd-confirm-row');
  const pwdConfirm = document.getElementById('pwd-confirm');
  const pwdError = document.getElementById('pwd-error');
  const pwdOk = document.getElementById('pwd-ok');
  const pwdCancel = document.getElementById('pwd-cancel');
  let pwdCtx = null; // { mode: 'create' | 'verify', resolve }

  /**
   * Ouvre la fenêtre mot de passe.
   * mode 'verify' : un seul champ (ADMIN accepté).
   * mode 'create' : mot de passe + confirmation (au moins 4 caractères).
   * Résout avec { admin, password } ou null si annulé.
   */
  function askPassword({
    mode,
    title,
    message
  }) {
    return new Promise((resolve) => {
      pwdCtx = {
        mode,
        resolve
      };
      pwdTitle.textContent = title;
      pwdMessage.textContent = message;
      pwdInput.value = '';
      pwdConfirm.value = '';
      pwdError.textContent = '';
      pwdConfirmRow.hidden = mode !== 'create';
      pwdModal.classList.add('visible');
      pwdInput.focus();
    });
  }

  function closePwd(result) {
    const ctx = pwdCtx;
    pwdCtx = null;
    pwdModal.classList.remove('visible');
    if (ctx) ctx.resolve(result);
  }

  function submitPwd() {
    if (!pwdCtx) return;
    const value = pwdInput.value;
    if (!value.trim()) {
      pwdError.textContent = 'Tape un mot de passe.';
      pwdInput.focus();
      return;
    }
    if (pwdCtx.mode === 'create') {
      if (value.trim() === 'ADMIN') {
        pwdError.textContent = 'ADMIN est réservé au mot de passe universel. Choisis-en un autre.';
        pwdInput.focus();
        return;
      }
      if (value.trim().length < 4) {
        pwdError.textContent = 'Choisis au moins 4 caractères.';
        pwdInput.focus();
        return;
      }
      if (value !== pwdConfirm.value) {
        pwdError.textContent = 'Les deux mots de passe ne sont pas identiques.';
        pwdConfirm.focus();
        return;
      }
      closePwd({
        admin: false,
        password: value
      });
    } else {
      closePwd({
        admin: value.trim() === 'ADMIN',
        password: value
      });
    }
  }

  pwdOk.addEventListener('click', submitPwd);
  pwdCancel.addEventListener('click', () => closePwd(null));
  [pwdInput, pwdConfirm].forEach((el) => el.addEventListener('keydown', (e) => {
    if (e.key === 'Enter') {
      e.preventDefault();
      submitPwd();
    }
    if (e.key === 'Escape') {
      e.preventDefault();
      closePwd(null);
    }
  }));

  let lastSetPassword = null;

  /** Demande de choisir un mot de passe pour un profil. Renvoie false si annulé. */
  async function setProfilePassword(prenom, nom, message, oldPassword = null) {
    const id = game.idFor(prenom, nom);
    const answer = await askPassword({
      mode: 'create',
      title: '🔒 Choisis un mot de passe',
      message,
    });
    if (!answer) return false;
    await game.setPassword(id, answer.password);
    lastSetPassword = answer.password;
    if (oldPassword && Cloud.available()) {
      await Cloud.changePassword(id, oldPassword, answer.password);
    }
    return true;
  }

  /** Ouvre un profil existant : mot de passe demandé (ADMIN accepté). */
  async function openProfile(p) {
    loginError.textContent = '';
    const id = game.idFor(p.prenom, p.nom);
    const remote = remotePlayers.some(r => r.id === id);
    const hasLocalPwd = game.hasPassword(id);

    if (!hasLocalPwd && !remote) {
      const ok = await setProfilePassword(p.prenom, p.nom,
        `Ce profil n'a pas encore de mot de passe. Choisis-en un pour protéger la session de ${p.prenom}.`);
      if (!ok) return;
      beginSession(p.prenom, p.nom, lastSetPassword);
      return;
    }

    const answer = await askPassword({
      mode: 'verify',
      title: '🔒 Mot de passe',
      message: `Session de ${p.prenom} ${p.nom.toUpperCase()} : tape le mot de passe. Mot de passe oublié : tape ADMIN.`,
    });
    if (!answer) return;

    let cloudSave = null;
    if (hasLocalPwd) {
      if (!(await game.verifyPassword(id, answer.password))) {
        loginError.textContent = 'Mot de passe incorrect. Réessaie (ou tape ADMIN si tu l\'as oublié).';
        return;
      }
    } else {
      /* Profil absent de ce poste : le mot de passe est vérifié sur le serveur. */
      const r = await Cloud.load(id, answer.password);
      if (!r) {
        loginError.textContent = 'Serveur de sauvegarde injoignable. Réessaie dans un instant.';
        return;
      }
      if (!r.ok) {
        loginError.textContent = 'Mot de passe incorrect. Réessaie (ou tape ADMIN si tu l\'as oublié).';
        return;
      }
      if (!answer.admin) await game.setPassword(id, answer.password);
      cloudSave = r.save;
    }

    /* Récupère la sauvegarde en ligne si elle est plus récente que la locale */
    if (Cloud.available() && hasLocalPwd && !cloudSave && !answer.admin) {
      const r = await Cloud.load(id, answer.password);
      if (r && r.ok) cloudSave = r.save;
    }
    if (cloudSave) {
      const remoteAt = Number(cloudSave.savedAt) || 0;
      if (remoteAt > game.savedAtFor(id)) game.restoreSave(cloudSave);
    }

    beginSession(p.prenom, p.nom, answer.admin ? null : answer.password);
    if (answer.admin) {
      const ok = await setProfilePassword(p.prenom, p.nom,
        'Mot de passe universel accepté. Choisis un nouveau mot de passe (Annuler le laisse inchangé).',
        answer.password);
      if (ok) {
        sessionPassword = lastSetPassword;
        scheduleCloudSave();
      }
    }
  }

  /** Supprime un profil local et, s'il existe, son profil en ligne. */
  async function deleteProfile(p) {
    loginError.textContent = '';
    const id = game.idFor(p.prenom, p.nom);
    const remote = remotePlayers.some(r => r.id === id);
    let pwd = null;
    if (game.hasPassword(id) || remote) {
      const answer = await askPassword({
        mode: 'verify',
        title: '🗑 Supprimer le profil',
        message: `Supprimer définitivement ${p.prenom} ${p.nom.toUpperCase()} (partie et mot de passe) ? Tape son mot de passe ou ADMIN.`,
      });
      if (!answer) return;
      let okPwd = game.hasPassword(id) ? await game.verifyPassword(id, answer.password) : false;
      if (!okPwd && !game.hasPassword(id) && remote) {
        const r = await Cloud.load(id, answer.password);
        okPwd = !!(r && r.ok);
      }
      if (!okPwd) {
        loginError.textContent = 'Mot de passe incorrect : suppression annulée.';
        return;
      }
      pwd = answer.password;
    }
    if (remote && Cloud.available()) await Cloud.remove(id, pwd || '');
    game.deletePlayer(id);
    showLogin();
  }

  /** Texte d'état de la sauvegarde sur l'écran d'identification. */
  function updateCloudStatus(text) {
    const el = document.getElementById('login-cloud');
    if (!el) return;
    if (text) {
      el.textContent = text;
      return;
    }
    el.textContent = Cloud.available() ?
      "☁ Sauvegarde en ligne active : retrouve ta partie sur n'importe quel poste." :
      '💾 Sauvegarde locale : ta partie reste sur ce poste et ce navigateur.';
  }

  /** Liste des profils : ce poste + serveur de sauvegarde. */
  function renderLoginList() {
    const byId = new Map();
    for (const p of game.listPlayers()) byId.set(p.id, {
      ...p,
      remote: false
    });
    for (const r of remotePlayers) {
      if (byId.has(r.id)) byId.get(r.id).remote = true;
      else byId.set(r.id, {
        ...r,
        remote: true,
        onlyRemote: true
      });
    }
    const players = [...byId.values()].sort((a, b) => (b.lastPlayed || 0) - (a.lastPlayed || 0));
    loginList.innerHTML = '';
    loginSessions.hidden = players.length === 0;
    for (const p of players) {
      const row = document.createElement('div');
      row.className = 'login-row';
      const btn = document.createElement('button');
      btn.className = 'login-session';
      btn.type = 'button';
      const name = document.createElement('span');
      name.textContent = `${p.onlyRemote ? '☁ ' : ''}👤 ${p.prenom} ${p.nom.toUpperCase()}`;
      const prog = document.createElement('span');
      prog.className = 'progress' + (p.finished ? ' done' : '');
      prog.textContent = p.finished ? '🏆 terminé' : `mission ${p.missionsDone + 1}/${p.missionsTotal}`;
      btn.appendChild(name);
      btn.appendChild(prog);
      btn.addEventListener('click', () => openProfile(p));
      const del = document.createElement('button');
      del.className = 'login-delete';
      del.type = 'button';
      del.textContent = '🗑';
      del.title = `Supprimer le profil de ${p.prenom} ${p.nom.toUpperCase()}`;
      del.setAttribute('aria-label', `Supprimer le profil de ${p.prenom} ${p.nom.toUpperCase()}`);
      del.addEventListener('click', () => deleteProfile(p));
      row.appendChild(btn);
      row.appendChild(del);
      loginList.appendChild(row);
    }
  }

  /** Affiche l'écran d'identification (au chargement et à chaque changement d'étudiant). */
  function showLogin() {
    loginError.textContent = '';
    const infoEl = document.getElementById('login-info');
    if (infoEl) infoEl.textContent = '';
    loginPrenom.value = '';
    loginNom.value = '';
    studentLabel.textContent = '';
    remotePlayers = [];
    renderLoginList();
    updateCloudStatus('⏳ Connexion au serveur de sauvegarde…');

    loginModal.classList.add('visible');
    loginPrenom.focus();

    /* Complète la liste avec les profils enregistrés sur le serveur */
    Cloud.list().then(list => {
      if (list) {
        remotePlayers = list;
        if (loginModal.classList.contains('visible')) renderLoginList();
      }
      updateCloudStatus();
    });
  }

  /** Démarre (ou reprend) la session de l'étudiant identifié. */
  function beginSession(prenom, nom, password = null) {
    prenom = prenom.trim();
    nom = nom.trim();
    if (!prenom || !nom) {
      loginError.textContent = 'Merci d\'indiquer ton prénom ET ton nom.';
      (prenom ? loginNom : loginPrenom).focus();
      return;
    }
    loginModal.classList.remove('visible');
    clear();
    sessionPassword = password;
    cloudWarned = false;
    pendingCloud = null;
    const resumed = game.startForPlayer(prenom, nom);
    if (resumed) {
      print(`💾 Bon retour ${game.player.prenom} ! Ta partie reprend là où tu l'avais laissée.\n`, 'info', true);
      print('', null);
    }
    game.printWelcome();
    if (Cloud.available() && sessionPassword) print('☁ Sauvegarde en ligne active.\n', 'info', true);
    updateHeader();
    tickTimer();
    input.focus();
    scheduleCloudSave();
  }

  /** Bouton « Démarrer la session » : nouveau profil ou profil existant. */
  /* Crée ou rouvre le profil d'un élève. */
  async function startProfile() {
    const prenom = loginPrenom.value.trim();
    const nom = loginNom.value.trim();
    if (!prenom || !nom) {
      loginError.textContent = 'Merci d\'indiquer ton prénom ET ton nom.';
      (prenom ? loginNom : loginPrenom).focus();
      return;
    }
    const id = game.idFor(prenom, nom);
    const exists = game.listPlayers().some(p => p.id === id) || game.hasPassword(id) ||
      remotePlayers.some(r => r.id === id);
    if (exists) {
      await openProfile({
        prenom,
        nom
      });
      return;
    }
    const ok = await setProfilePassword(prenom, nom,
      'Premier démarrage : choisis un mot de passe pour protéger ta session. Mot de passe oublié : ADMIN.');
    if (!ok) return;
    beginSession(prenom, nom, lastSetPassword);
  }

  /* Bouton « 📥 Importer une sauvegarde » de l'écran d'identification */
  const loginImport = document.getElementById('login-import');
  if (loginImport) {
    loginImport.addEventListener('click', async () => {
      loginError.textContent = '';
      const infoEl = document.getElementById('login-info');
      if (infoEl) infoEl.textContent = '';
      const text = await pickFile();
      if (text === null) return;
      let payload;
      try {
        payload = JSON.parse(text);
      } catch {
        loginError.textContent = 'Fichier illisible : choisis un fichier exporté par le jeu.';
        return;
      }
      const r = game.importPayload(payload, {
        allowOther: true
      });
      if (!r.ok) {
        loginError.textContent = r.error;
        return;
      }
      showLogin();
      if (infoEl) infoEl.textContent = `📥 Sauvegarde de ${r.player.prenom} ${r.player.nom.toUpperCase()} importée : clique sur ton profil pour reprendre.`;
    });
  }

  loginStart.addEventListener('click', () => startProfile());
  [loginPrenom, loginNom].forEach(el => el.addEventListener('keydown', (e) => {
    if (e.key === 'Enter') {
      e.preventDefault();
      startProfile();
    }
  }));

  /* Bouton « changer d'étudiant » de la barre du bas */
  const hintExport = document.getElementById('hint-export');
  const doExport = () => {
    if (game.player) game.requestExport({
      sink: {
        line: print
      }
    });
  };
  hintExport.addEventListener('click', doExport);
  hintExport.addEventListener('keydown', (e) => {
    if (e.key === 'Enter' || e.key === ' ') {
      e.preventDefault();
      doExport();
    }
  });

  const hintLogout = document.getElementById('hint-logout');
  const doLogout = () => {
    if (game.player) game.logoutRequest(null);
  };
  hintLogout.addEventListener('click', doLogout);
  hintLogout.addEventListener('keydown', (e) => {
    if (e.key === 'Enter' || e.key === ' ') {
      e.preventDefault();
      doLogout();
    }
  });

  /* ---------------- Démarrage ---------------- */

  window.addEventListener('pagehide', () => {
    flushCloudSave();
  });
  showLogin();
  setInterval(tickTimer, 1000);
})();
