/*
 * FICHIER : js/cloud.js
 * CE QU'IL FAIT : Sauvegarde en ligne facultative.
 * SA FONCTION : Parle à server.js ; sans serveur, tout reste dans le navigateur.
 */
/* ============================================================
 * MMI Linux Quest — Sauvegarde en ligne (client)
 * Appelle le petit serveur local (server.js) quand il est présent.
 * Sans serveur (GitHub Pages, fichier local), tout retombe en douceur
 * sur la sauvegarde locale du navigateur.
 * ============================================================ */

const Cloud = (() => {
  const BASE = 'api/';
  const DELAI_MS = 2500;
  let dispo = null; // null = pas encore testé, true/false = dernier résultat

  async function req(route, body) {
    if (typeof fetch === 'undefined') return null;
    const ctrl = new AbortController();
    const minuteur = setTimeout(() => ctrl.abort(), DELAI_MS);
    try {
      const res = await fetch(BASE + route, body === undefined ?
        {
          signal: ctrl.signal
        } :
        {
          method: 'POST',
          headers: {
            'Content-Type': 'application/json'
          },
          body: JSON.stringify(body),
          signal: ctrl.signal,
        });
      const data = await res.json().catch(() => ({}));
      if (!res.ok) return {
        ok: false,
        status: res.status,
        error: data.error || `code ${res.status}`
      };
      return {
        ok: true,
        ...data
      };
    } catch {
      return null; // serveur injoignable
    } finally {
      clearTimeout(minuteur);
    }
  }

  /** Liste des profils du serveur, ou null si le serveur est absent. */
  async function list() {
    const r = await req('players');
    dispo = !!(r && r.ok);
    return dispo ? r.players : null;
  }

  function available() {
    return dispo === true;
  }

  async function load(id, password) {
    return req('load', {
      id,
      password
    });
  }

  async function save(payload) {
    const r = await req('save', payload);
    if (r) dispo = true;
    return r;
  }

  async function remove(id, password) {
    return req('delete', {
      id,
      password
    });
  }

  async function changePassword(id, password, newPassword) {
    return req('password', {
      id,
      password,
      newPassword
    });
  }

  return {
    list,
    available,
    load,
    save,
    remove,
    changePassword
  };
})();
