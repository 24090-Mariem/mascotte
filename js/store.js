/* DONNÉES PARTAGÉES — fichier commun aux 3 membres.
   Chaque module lit App.state, le modifie, puis appelle App.update().
   Pour faire parler la mascotte : App.dire(texte, options) (voir mascotte/README.md). */

/* Sur mobile, chaque cellule de tableau .stack reçoit le nom de sa colonne */
function etiqueterCellules(toutes) {
  for (const c of document.querySelectorAll(toutes ? '.stack td' : '.stack td:not([data-l])')) {
    let i = 0, p = c;
    while ((p = p.previousElementSibling)) i += p.colSpan;
    c.dataset.l = c.closest('table').rows[0].cells[i]?.textContent || '';
  }
}
new MutationObserver(() => etiqueterCellules(false)).observe(document, { childList: true, subtree: true });
{
  const KEY = 'projet-integrateur-demo-v2';
  const MAX = 3;

  const exemple = () => ({
    etudiants: [
      { id: 's1', prenom: 'Aïcha', nom: 'Diallo', email: 'aicha.diallo@ecole.edu', matricule: '22001', filiere: 'Informatique' },
      { id: 's2', prenom: 'Moussa', nom: 'Ba', email: 'moussa.ba@ecole.edu', matricule: '22002', filiere: 'Réseaux' },
      { id: 's3', prenom: 'Fatimetou', nom: 'Sidi', email: 'fatimetou.sidi@ecole.edu', matricule: '22003', filiere: 'Génie logiciel' },
      { id: 's4', prenom: 'Yacoub', nom: 'Sall', email: 'yacoub.sall@ecole.edu', matricule: '22004', filiere: 'Multimédia' }
    ],
    equipes: [
      { id: 't1', nom: 'Équipe Soleil', couleur: '#ff9f6b', membres: ['s1', 's2'], sujet: 'p1' },
      { id: 't2', nom: 'Équipe Océan', couleur: '#4a9df0', membres: ['s3'], sujet: '' },
      { id: 't3', nom: 'Équipe Corail', couleur: '#ef6f7e', membres: [], sujet: '' },
      { id: 't4', nom: 'Équipe Menthe', couleur: '#4cc38a', membres: [], sujet: '' }
    ]
  });

  let st = null;
  try { st = JSON.parse(localStorage.getItem(KEY)); } catch (e) { st = null; }
  if (!st || !Array.isArray(st.etudiants) || !Array.isArray(st.equipes)) st = exemple();

  const abonnes = [];
  let finDefilement = 0;

  window.App = {
    MAX,
    get state() { return st; },
    on(fn) { abonnes.push(fn); fn(st); },
    update() {
      try { localStorage.setItem(KEY, JSON.stringify(st)); } catch (e) { /* stockage indisponible */ }
      abonnes.forEach(fn => fn(st));
    },
    /* Remet le site ET la mascotte à zéro (pour rejouer la 1re visite) */
    toutReinitialiser() {
      try { localStorage.removeItem(KEY); localStorage.removeItem('site-sections-vues'); } catch (e) { /* rien */ }
      if (window.Mascotte) Mascotte.reinitialiser();
      if (window.Detecteurs) Detecteurs.reinitialiser();
      location.href = location.pathname;
    },
    esc: t => String(t ?? '').replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c])),
    uid: () => Math.random().toString(36).slice(2, 9),
    etu: id => st.etudiants.find(e => e.id === id),
    equipeDe: id => st.equipes.find(t => t.membres.includes(id)),
    /* La mascotte parle (si elle est là et si l'utilisateur l'autorise) */
    dire(texte, options) {
      if (!window.Mascotte) return;
      // Si la page est en train de défiler, on attend la fin (la mascotte peut alors montrer le champ)
      const reste = finDefilement - Date.now();
      if (reste > 0) setTimeout(() => Mascotte.parler(texte, options || {}), reste);
      else Mascotte.parler(texte, options || {});
    },
    /* Fait défiler jusqu'à un élément (s'il n'est pas visible) puis lui donne le focus */
    allerA(el) {
      if (!el) return;
      const z = el.getBoundingClientRect();
      if (z.top < 70 || z.bottom > innerHeight - 20) {
        const doux = !matchMedia('(prefers-reduced-motion: reduce)').matches;
        el.scrollIntoView({ behavior: doux ? 'smooth' : 'auto', block: 'center' });
        finDefilement = Date.now() + (doux ? 700 : 120);
      }
      el.focus({ preventScroll: true });
    },
    reperer(el) {
      if (!el) return;
      el.classList.remove('repere');
      void el.offsetWidth;
      el.classList.add('repere');
    }
  };

  App.on(s => {
    document.getElementById('nbEtu').textContent = s.etudiants.length;
    document.getElementById('nbEq').textContent = s.equipes.length;
  });
}
