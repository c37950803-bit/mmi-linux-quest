/*
 * FICHIER : server.js
 * CE QU'IL FAIT : Petit serveur web Node.js, facultatif.
 * SA FONCTION : Sert le jeu et enregistre les parties dans data/sauvegardes.json.
 */
/* ============================================================
 * MMI Linux Quest — Serveur de sauvegarde (optionnel)
 * Sert le jeu (fichiers statiques) et enregistre les parties des
 * étudiants dans un fichier JSON local : data/sauvegardes.json.
 *
 * Lancer :  node server.js            → http://localhost:8080
 * Option :  PORT=3000 node server.js
 *
 * Aucune dépendance (Node.js 18 ou plus).
 * ============================================================ */
const http = require('http');
const fs = require('fs');
const path = require('path');
const os = require('os');
const crypto = require('crypto');

const ROOT = __dirname;
const DATA_DIR = path.join(ROOT, 'data');
const DATA_FILE = path.join(DATA_DIR, 'sauvegardes.json');
const PORT = Number(process.env.PORT) || 8080;
const HOST = process.env.HOST || '0.0.0.0';
const ADMIN_PASSWORD = 'ADMIN';
const MAX_BODY = 2 * 1024 * 1024;

const MIME = {
  '.html': 'text/html; charset=utf-8',
  '.js': 'text/javascript; charset=utf-8',
  '.css': 'text/css; charset=utf-8',
  '.json': 'application/json; charset=utf-8',
  '.png': 'image/png',
  '.jpg': 'image/jpeg',
  '.jpeg': 'image/jpeg',
  '.svg': 'image/svg+xml',
  '.ico': 'image/x-icon',
  '.txt': 'text/plain; charset=utf-8',
};

/* ---------------- Base de données (fichier JSON) ---------------- */

function readDb() {
  try {
    const db = JSON.parse(fs.readFileSync(DATA_FILE, 'utf8'));
    if (db && db.players && typeof db.players === 'object') return db;
  } catch {
    /* fichier absent ou illisible */ }
  return {
    players: {}
  };
}

function writeDb(db) {
  fs.mkdirSync(DATA_DIR, {
    recursive: true
  });
  const tmp = DATA_FILE + '.tmp';
  fs.writeFileSync(tmp, JSON.stringify(db, null, 2));
  fs.renameSync(tmp, DATA_FILE);
}

/* ---------------- Mots de passe (même empreinte que le navigateur) ---------------- */

function hashPassword(id, password) {
  return 'sha256:' + crypto.createHash('sha256').update(password + '|' + id).digest('hex');
}

function checkPassword(entry, id, password) {
  if (String(password).trim() === ADMIN_PASSWORD) return true;
  if (!entry.passwordHash) return true;
  return entry.passwordHash === hashPassword(id, password);
}

function validId(id) {
  return typeof id === 'string' && /^[a-z0-9_]{1,80}$/.test(id);
}

/* ---------------- Réponses HTTP ---------------- */

function sendJson(res, status, obj) {
  const body = JSON.stringify(obj);
  res.writeHead(status, {
    'Content-Type': 'application/json; charset=utf-8',
    'Cache-Control': 'no-store',
  });
  res.end(body);
}

function readBody(req) {
  return new Promise((resolve, reject) => {
    let size = 0;
    const chunks = [];
    req.on('data', (chunk) => {
      size += chunk.length;
      if (size > MAX_BODY) {
        reject(Object.assign(new Error('corps trop volumineux'), {
          status: 413
        }));
        req.destroy();
        return;
      }
      chunks.push(chunk);
    });
    req.on('end', () => {
      try {
        const text = Buffer.concat(chunks).toString('utf8');
        resolve(text ? JSON.parse(text) : {});
      } catch {
        reject(Object.assign(new Error('JSON invalide'), {
          status: 400
        }));
      }
    });
    req.on('error', reject);
  });
}

/* ---------------- API ---------------- */

async function handleApi(req, res, route) {
  try {
    if (route === 'players' && req.method === 'GET') {
      const db = readDb();
      const players = Object.values(db.players).map(p => p.profile).filter(Boolean);
      return sendJson(res, 200, {
        ok: true,
        players
      });
    }

    if (req.method !== 'POST') return sendJson(res, 405, {
      ok: false,
      error: 'méthode non autorisée'
    });

    const body = await readBody(req);
    const {
      id,
      password
    } = body;
    if (!validId(id)) return sendJson(res, 400, {
      ok: false,
      error: 'identifiant invalide'
    });
    const db = readDb();
    const entry = db.players[id];

    if (route === 'load') {
      if (!entry) return sendJson(res, 404, {
        ok: false,
        error: 'profil inconnu du serveur'
      });
      if (!checkPassword(entry, id, password)) return sendJson(res, 403, {
        ok: false,
        error: 'mot de passe incorrect'
      });
      return sendJson(res, 200, {
        ok: true,
        save: entry.save,
        savedAt: entry.savedAt,
        profile: entry.profile
      });
    }

    if (route === 'save') {
      const {
        save,
        profile,
        savedAt
      } = body;
      if (!save || typeof save !== 'object' || !save.player) {
        return sendJson(res, 400, {
          ok: false,
          error: 'sauvegarde invalide'
        });
      }
      let target;
      if (entry) {
        if (!checkPassword(entry, id, password)) return sendJson(res, 403, {
          ok: false,
          error: 'mot de passe incorrect'
        });
        target = entry;
      } else {
        if (typeof password !== 'string' || password.trim().length < 4) {
          return sendJson(res, 400, {
            ok: false,
            error: 'mot de passe requis pour créer le profil'
          });
        }
        target = {
          passwordHash: hashPassword(id, password)
        };
      }
      target.save = save;
      target.savedAt = Number(savedAt) || Date.now();
      const p = save.player;
      target.profile = {
        id,
        prenom: String(p.prenom || ''),
        nom: String(p.nom || ''),
        missionsDone: Number(profile && profile.missionsDone) || 0,
        missionsTotal: Number(profile && profile.missionsTotal) || 0,
        finished: !!(profile && profile.finished),
        lastPlayed: target.savedAt,
      };
      db.players[id] = target;
      writeDb(db);
      return sendJson(res, 200, {
        ok: true,
        savedAt: target.savedAt
      });
    }

    if (route === 'delete') {
      if (!entry) return sendJson(res, 200, {
        ok: true
      });
      if (!checkPassword(entry, id, password)) return sendJson(res, 403, {
        ok: false,
        error: 'mot de passe incorrect'
      });
      delete db.players[id];
      writeDb(db);
      return sendJson(res, 200, {
        ok: true
      });
    }

    if (route === 'password') {
      if (!entry) return sendJson(res, 404, {
        ok: false,
        error: 'profil inconnu du serveur'
      });
      if (!checkPassword(entry, id, password)) return sendJson(res, 403, {
        ok: false,
        error: 'mot de passe incorrect'
      });
      const {
        newPassword
      } = body;
      if (typeof newPassword !== 'string' || newPassword.trim().length < 4 || newPassword.trim() === ADMIN_PASSWORD) {
        return sendJson(res, 400, {
          ok: false,
          error: 'nouveau mot de passe invalide'
        });
      }
      entry.passwordHash = hashPassword(id, newPassword);
      db.players[id] = entry;
      writeDb(db);
      return sendJson(res, 200, {
        ok: true
      });
    }

    return sendJson(res, 404, {
      ok: false,
      error: 'route inconnue'
    });
  } catch (e) {
    return sendJson(res, e.status || 500, {
      ok: false,
      error: e.message || 'erreur serveur'
    });
  }
}

/* ---------------- Fichiers statiques du jeu ---------------- */

function serveStatic(req, res, pathname) {
  let rel;
  try {
    rel = decodeURIComponent(pathname);
  } catch {
    rel = '/';
  }
  if (rel === '/' || rel === '') rel = '/index.html';
  const file = path.normalize(path.join(ROOT, rel));
  const inside = file === ROOT || file.startsWith(ROOT + path.sep);
  /* Ne jamais servir les données des étudiants ni le code du serveur */
  const blocked = /^(data|\.git|node_modules)([\\/]|$)/.test(path.relative(ROOT, file));
  if (!inside || blocked || path.relative(ROOT, file) === 'server.js') {
    res.writeHead(403, {
      'Content-Type': 'text/plain; charset=utf-8'
    });
    return res.end('Accès interdit');
  }
  fs.stat(file, (err, st) => {
    let target = file;
    if (!err && st.isDirectory()) target = path.join(file, 'index.html');
    fs.readFile(target, (err2, data) => {
      if (err2) {
        res.writeHead(404, {
          'Content-Type': 'text/plain; charset=utf-8'
        });
        return res.end('Introuvable');
      }
      res.writeHead(200, {
        'Content-Type': MIME[path.extname(target).toLowerCase()] || 'application/octet-stream',
        'Cache-Control': 'no-cache',
      });
      res.end(data);
    });
  });
}

/* ---------------- Serveur ---------------- */

const server = http.createServer((req, res) => {
  const pathname = new URL(req.url, 'http://localhost').pathname;
  if (pathname.startsWith('/api/')) {
    handleApi(req, res, pathname.slice('/api/'.length));
    return;
  }
  serveStatic(req, res, pathname);
});

server.listen(PORT, HOST, () => {
  console.log(`🐧 MMI Linux Quest — serveur de sauvegarde démarré`);
  console.log(`   Local   : http://localhost:${PORT}`);
  for (const list of Object.values(os.networkInterfaces())) {
    for (const it of list || []) {
      if (it.family === 'IPv4' && !it.internal) console.log(`   Réseau  : http://${it.address}:${PORT}`);
    }
  }
  console.log(`   Données : ${path.relative(ROOT, DATA_FILE)}`);
});
