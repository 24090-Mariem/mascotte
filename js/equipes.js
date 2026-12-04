/* CHOIX DES ÉQUIPES — Personne 2 */
{
  const sel = document.getElementById('quiSuisJe');
  const note = document.getElementById('noteChoix');
  const grille = document.getElementById('grilleEquipes');
  const formEquipe = document.getElementById('formEquipe');
  const couleurs = ['#ff9f6b', '#4a9df0', '#ef6f7e', '#4cc38a', '#9b7bff', '#3fc1b5'];

  /* Équipe la moins remplie qui a encore de la place (pour les raccourcis de la mascotte) */
  App.equipeConseillee = function (sauf) {
    return App.state.equipes
      .filter(t => t.membres.length < App.MAX && t !== sauf)
      .sort((a, b) => b.membres.length - a.membres.length)[0] || null; // on complète d'abord les équipes commencées
  };

  /* Utilisé par la mascotte après une inscription : sélectionne l'étudiant et montre les équipes */
  App.choisirEtudiant = function (id) {
    sel.value = id;
    rendre(App.state);
    const t = App.equipeConseillee();
    const bouton = t && grille.querySelector(`[data-join="${t.id}"]`);
    App.allerA(bouton || sel);
    if (t) {
      App.dire(`${t.nom} a encore ${App.MAX - t.membres.length} place(s). Je te la conseille pour compléter une équipe déjà commencée.`, {
        type: 'aide', importance: 2, element: bouton,
        actions: [{ texte: 'Rejoindre ' + t.nom, faire() { App.rejoindre(id, t.id); } }]
      });
    }
  };

  App.rejoindre = function (id, idEquipe) {
    const s = App.state;
    const t = s.equipes.find(x => x.id === idEquipe);
    const x = App.etu(id);
    if (!t || !x) return;
    if (t.membres.includes(id)) { App.dire('Tu es déjà dans cette équipe !', { type: 'info', importance: 2 }); return; }
    if (t.membres.length >= App.MAX) return;
    const ancienne = App.equipeDe(id);
    s.equipes.forEach(e => { e.membres = e.membres.filter(m => m !== id); });
    t.membres.push(id);
    App.update();
    const quitte = ancienne ? ` (tu as quitté ${ancienne.nom})` : '';
    if (t.membres.length === App.MAX) {
      App.dire(`${x.prenom} rejoint ${t.nom}${quitte}. L'équipe est complète ! Prochaine étape : choisir un sujet.`, {
        type: 'succes', importance: 2,
        actions: [{ texte: 'Choisir un sujet', faire() { App.allerA(document.querySelector(`[data-eq="${t.id}"]`)); } }]
      });
    } else {
      App.dire(`${x.prenom} rejoint ${t.nom}${quitte}. Encore ${App.MAX - t.membres.length} place(s) à pourvoir.`, { type: 'succes', importance: 2 });
    }
  };

  function rendre(s) {
    const actuel = sel.value;
    sel.innerHTML = '<option value="">— Choisis ton nom —</option>' +
      s.etudiants.map(x => `<option value="${App.esc(x.id)}">${App.esc(x.prenom + ' ' + x.nom)}</option>`).join('');
    sel.value = s.etudiants.some(x => x.id === actuel) ? actuel : '';
    const choisi = sel.value;
    note.textContent = choisi
      ? (App.equipeDe(choisi) ? 'Tu es dans ' + App.equipeDe(choisi).nom + '. Rejoindre une autre équipe t’y déplace.' : 'Tu peux rejoindre une équipe.')
      : 'Choisis ton nom pour activer « Rejoindre ».';

    grille.innerHTML = s.equipes.map(t => {
      const plein = t.membres.length >= App.MAX;
      const libre = App.equipeConseillee(t);
      // Bouton bloqué : aria-disabled (et pas disabled) pour que la mascotte détecte les clics répétés
      const bloque = plein || !choisi;
      const pourquoi = plein
        ? `Cette équipe est complète (3/3).${libre ? ' ' + libre.nom + ' a encore ' + (App.MAX - libre.membres.length) + ' place(s).' : ''}`
        : 'Choisis d’abord ton nom dans « Qui es-tu ? », juste au-dessus, puis clique sur « Rejoindre ».';
      const membres = t.membres.map(id => {
        const x = App.etu(id);
        return x ? `<li>${App.esc(x.prenom + ' ' + x.nom)}<button class="icon-btn" type="button" data-quit="${App.esc(id)}" aria-label="Retirer ${App.esc(x.prenom)} de ${App.esc(t.nom)}">×</button></li>` : '';
      }).join('');
      const libres = Array.from({ length: Math.max(0, App.MAX - t.membres.length) }, () => '<li class="free">Place libre</li>').join('');
      return `<article class="card team" style="--tc:${App.esc(t.couleur)}">
        <h3><span class="swatch" style="background:${App.esc(t.couleur)}"></span>${App.esc(t.nom)}</h3>
        <span class="badge ${plein ? 'ok' : ''}">${t.membres.length}/${App.MAX} membres</span>
        <ul class="members">${membres}${libres}</ul>
        <button class="btn ${bloque ? 'ghost' : ''}" type="button" data-join="${App.esc(t.id)}"
          aria-disabled="${bloque}" data-aide-desactive="${App.esc(pourquoi)}">${plein ? 'Équipe complète' : 'Rejoindre'}</button>
      </article>`;
    }).join('');
  }

  App.on(rendre);
  sel.addEventListener('change', () => rendre(App.state));

  grille.addEventListener('click', e => {
    const s = App.state;
    const q = e.target.closest('[data-quit]');
    if (q) {
      const x = App.etu(q.dataset.quit);
      s.equipes.forEach(t => { t.membres = t.membres.filter(m => m !== q.dataset.quit); });
      App.update();
      if (x) App.dire(`${x.prenom} a quitté son équipe.`, { type: 'info', importance: 3 });
      return;
    }
    const j = e.target.closest('[data-join]');
    if (j && j.getAttribute('aria-disabled') !== 'true') App.rejoindre(sel.value, j.dataset.join);
  });

  formEquipe.addEventListener('submit', e => {
    e.preventDefault();
    const champ = formEquipe.elements.nomEquipe;
    const nom = champ.value.trim();
    const s = App.state;
    if (!nom) {
      App.dire('Donne d’abord un nom à ta nouvelle équipe.', { type: 'erreur', importance: 1, element: champ });
      champ.focus();
      return;
    }
    if (s.equipes.some(t => t.nom.toLowerCase() === nom.toLowerCase())) {
      App.dire(`« ${nom} » existe déjà. Choisis un autre nom, ou rejoins cette équipe.`, { type: 'erreur', importance: 1, element: champ });
      champ.focus();
      return;
    }
    const t = { id: App.uid(), nom, couleur: couleurs[s.equipes.length % couleurs.length], membres: [], sujet: '' };
    s.equipes.push(t);
    champ.value = '';
    App.update();
    App.dire(`Équipe « ${nom} » créée !`, {
      type: 'succes', importance: 2,
      actions: sel.value && !App.equipeDe(sel.value) ? [{ texte: 'La rejoindre', faire() { App.rejoindre(sel.value, t.id); } }] : []
    });
  });
}
