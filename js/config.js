/*
 * FICHIER : js/config.js
 * CE QU'IL FAIT : Définit le nom du jeu, du département et de la formation.
 * SA FONCTION : Seul endroit à modifier pour adapter le jeu à un autre public.
 */
/* Identité du jeu : modifier ici pour un autre public.
 * Jeu original : Nicolas Maurin (IUT de Béziers), licence MIT (voir LICENSE). */
const CONFIG = {
  jeu: 'MMI Linux Quest',
  departement: 'MMI',
  formation: 'BUT MMI',
};
if (typeof module !== 'undefined') module.exports = CONFIG;
if (typeof document !== 'undefined') {
  document.title = `${CONFIG.jeu} — Apprends Linux en jouant`;
  document.querySelectorAll('#brand, #loginmodal-window h2').forEach(e => {
    e.textContent = `🐧 ${CONFIG.jeu}`;
  });
}
