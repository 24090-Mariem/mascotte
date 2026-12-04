/* PROJET INTÉGRATEUR — Personne 3 */
{
  const tbody = document.getElementById('tabSujets');
  const cartes = [...document.querySelectorAll('[data-sujet]')];
  // Titres de sujets en français, partagés par le tableau et les cartes.
  const TITRES = { p1: 'Gestion de bibliothèque', p2: 'Réservation de salles', p3: 'Suivi des absences', p4: 'Boutique du club étudiant' };
  const SUJETS = cartes.map(c => ({ id: c.dataset.sujet, titre: TITRES[c.dataset.sujet] || c.querySelector('h4').textContent }));
  App.titreSujet = id => (SUJETS.find(p => p.id === id) || {}).titre || '';
  App.sujetsLibres = () => SUJETS.filter(p => !App.state.equipes.some(t => t.sujet === p.id));

  App.on(s => {
    tbody.innerHTML = s.equipes.map(t => {
      const prisAilleurs = s.equipes.filter(x => x !== t).map(x => x.sujet);
      return `<tr>
        <td><span class="chip" style="--tc:${App.esc(t.couleur)}"><span class="swatch" style="background:${App.esc(t.couleur)}"></span>${App.esc(t.nom)}</span></td>
        <td>${t.membres.length}/${App.MAX}</td>
        <td><select class="sel" data-eq="${App.esc(t.id)}" aria-label="Sujet de ${App.esc(t.nom)}">
          <option value="">— Aucun —</option>
          ${SUJETS.filter(p => !prisAilleurs.includes(p.id)).map(p => `<option value="${p.id}" ${t.sujet === p.id ? 'selected' : ''}>${App.esc(p.titre)}</option>`).join('')}
        </select></td>
      </tr>`;
    }).join('');

    cartes.forEach(c => {
      const t = s.equipes.find(x => x.sujet === c.dataset.sujet);
      const b = c.querySelector('[data-pris]');
      b.textContent = t ? `Choisi par ${t.nom}` : 'Disponible';
      b.className = 'badge ' + (t ? 'warn' : 'ok');
    });
  });

  tbody.addEventListener('change', e => {
    const sel = e.target.closest('[data-eq]');
    if (!sel) return;
    const t = App.state.equipes.find(x => x.id === sel.dataset.eq);
    if (!t) return;
    t.sujet = sel.value;
    App.update();
    if (!t.sujet) { App.dire(`${t.nom} n'a plus de sujet.`, { type: 'info', importance: 3 }); return; }

    const manque = App.MAX - t.membres.length;
    if (manque > 0) {
      // Prévention : le sujet est noté, mais l'équipe ne pourra pas commencer
      App.dire(`Sujet noté pour ${t.nom}, mais il manque encore ${manque} membre(s) pour commencer.`, {
        type: 'aide', importance: 2, element: sel,
        actions: [{ texte: 'Compléter l’équipe', faire() { App.allerA(document.getElementById('quiSuisJe')); } }]
      });
      return;
    }
    const pretes = App.state.equipes.filter(x => x.membres.length === App.MAX && x.sujet).length;
    App.dire(`${t.nom} travaillera sur « ${App.titreSujet(t.sujet)} ». ${pretes} équipe(s) prête(s) à démarrer !`, { type: 'succes', importance: 2 });
  });
}
