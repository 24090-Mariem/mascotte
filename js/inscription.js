/* INSCRIPTION — Personne 1 */
{
  const form = document.getElementById('formInscription');
  const liste = document.getElementById('listeInscrits');
  const champs = ['prenom', 'nom', 'email', 'matricule', 'filiere'];
  const LIBELLES = { prenom: 'Prénom', nom: 'Nom', email: 'E-mail', matricule: 'Matricule', filiere: 'Filière' };

  /* ---- Aide utile : repérer une faute de frappe dans le domaine de l'e-mail ---- */
  const DOMAINES = ['gmail.com', 'hotmail.com', 'hotmail.fr', 'outlook.com', 'outlook.fr', 'yahoo.com', 'yahoo.fr',
    'orange.fr', 'free.fr', 'laposte.net', 'icloud.com', 'ecole.edu', 'viacesi.fr'];
  function distance(a, b) {
    const d = Array.from({ length: a.length + 1 }, (_, i) => [i]);
    for (let j = 1; j <= b.length; j++) d[0][j] = j;
    for (let i = 1; i <= a.length; i++) {
      for (let j = 1; j <= b.length; j++) {
        d[i][j] = Math.min(d[i - 1][j] + 1, d[i][j - 1] + 1, d[i - 1][j - 1] + (a[i - 1] === b[j - 1] ? 0 : 1));
      }
    }
    return d[a.length][b.length];
  }
  function suggestionEmail(email) {
    const m = /^([^\s@]+)@([^\s@]+)$/.exec(email.trim().toLowerCase());
    if (!m || DOMAINES.includes(m[2])) return null;
    let meilleur = null, dMin = 3;
    DOMAINES.forEach(dom => { const d = distance(m[2], dom); if (d < dMin) { dMin = d; meilleur = dom; } });
    return meilleur ? m[1] + '@' + meilleur : null;
  }

  function erreur(k, texte) {
    document.getElementById('err-' + k).textContent = texte || '';
    form.elements[k].setAttribute('aria-invalid', texte ? 'true' : 'false');
  }

  function proposerCorrection(propose) {
    const champ = form.elements.email;
    erreur('email', 'Faute de frappe ? Tu voulais peut-être écrire ' + propose + '.');
    App.dire('Faute de frappe ? Tu voulais sûrement écrire « ' + propose + ' ».', {
      type: 'erreur', importance: 1, element: champ, id: 'typo-email',
      actions: [{ texte: 'Corriger en ' + propose, faire() {
        champ.value = propose;
        erreur('email', '');
        App.allerA(champ);
        App.dire('C’est corrigé !', { type: 'succes', importance: 2, muet: true });
      } }]
    });
  }

  /* Prévention : on vérifie l'e-mail dès qu'on quitte le champ */
  form.elements.email.addEventListener('blur', () => {
    const v = form.elements.email.value.trim();
    if (!v) return;
    const propose = suggestionEmail(v);
    if (propose) proposerCorrection(propose);
    else if (/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(v)) erreur('email', '');
  });
  champs.forEach(k => form.elements[k].addEventListener('input', () => {
    if (form.elements[k].getAttribute('aria-invalid') === 'true') erreur(k, '');
  }));

  form.addEventListener('submit', e => {
    e.preventDefault();
    const d = Object.fromEntries(champs.map(k => [k, form.elements[k].value.trim()]));
    const tous = App.state.etudiants;
    const err = {};
    let doublon = null;

    if (!d.prenom) err.prenom = 'Le prénom est obligatoire.';
    if (!d.nom) err.nom = 'Le nom est obligatoire.';
    if (!d.email) err.email = 'L’e-mail est obligatoire.';
    else if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(d.email)) err.email = 'Adresse e-mail invalide : il manque le @ ou le domaine.';
    else if ((doublon = tous.find(x => x.email.toLowerCase() === d.email.toLowerCase()))) err.email = 'Cet e-mail est déjà inscrit.';
    if (!d.matricule) err.matricule = 'Le matricule est obligatoire.';
    else if (!/^\d{4,10}$/.test(d.matricule)) err.matricule = 'De 4 à 10 chiffres, sans lettres ni espaces.';
    else if (!doublon && (doublon = tous.find(x => x.matricule === d.matricule))) err.matricule = 'Ce matricule existe déjà.';
    if (!d.filiere) err.filiere = 'Choisis une filière.';

    champs.forEach(k => erreur(k, err[k]));
    const cles = Object.keys(err);

    if (cles.length) {
      const premier = form.elements[cles[0]];
      App.allerA(premier);
      // La mascotte explique l'erreur et propose la solution la plus utile
      if (doublon) {
        App.dire(`${doublon.prenom} ${doublon.nom} est déjà inscrit(e) avec ces informations. Ce n'est pas toi ? Vérifie ton e-mail et ton matricule.`, {
          type: 'erreur', importance: 1, element: premier,
          actions: [{ texte: 'Voir son inscription', faire() { App.reperer(liste.querySelector(`[data-id="${doublon.id}"]`)); } }]
        });
      } else if (cles.length > 1) {
        App.dire(`Il manque ${cles.length} informations : ${cles.map(k => LIBELLES[k]).join(', ')}. Je t'ai placé sur la première.`, {
          type: 'erreur', importance: 1, element: premier
        });
      } else if (cles[0] === 'email' && suggestionEmail(d.email)) {
        proposerCorrection(suggestionEmail(d.email));
      } else {
        App.dire(err[cles[0]], { type: 'erreur', importance: 1, element: premier });
      }
      return;
    }

    const nouveau = { id: App.uid(), ...d };
    tous.push(nouveau);
    App.update();
    form.reset();
    App.dire(`Bienvenue ${d.prenom}, tu es inscrit(e) ! Étape suivante : rejoindre une équipe.`, {
      type: 'succes', importance: 2,
      actions: [{ texte: 'Choisir mon équipe', faire() { App.choisirEtudiant(nouveau.id); } }]
    });
  });

  liste.addEventListener('click', e => {
    const b = e.target.closest('[data-del]');
    if (!b) return;
    const s = App.state;
    const x = App.etu(b.dataset.del);
    if (!x) return;
    s.etudiants = s.etudiants.filter(y => y.id !== x.id);
    s.equipes.forEach(t => { t.membres = t.membres.filter(m => m !== x.id); });
    App.update();
    App.dire(`${x.prenom} a été retiré(e) de la liste.`, { type: 'info', importance: 3 });
  });

  App.on(s => {
    document.getElementById('nbInscrits').textContent = s.etudiants.length;
    if (!s.etudiants.length) {
      liste.innerHTML = '<p class="empty">Aucun étudiant inscrit pour le moment.</p>';
      return;
    }
    liste.innerHTML = `<ul class="inscrits">${s.etudiants.map(x => {
        const t = App.equipeDe(x.id);
        const ini = (x.prenom[0] || '') + (x.nom[0] || '');
        return `<li data-id="${App.esc(x.id)}">
          <span class="av" style="--c:${t ? App.esc(t.couleur) : 'var(--turq)'}">${App.esc(ini.toUpperCase())}</span>
          <div class="who"><b>${App.esc(x.prenom)} ${App.esc(x.nom)}</b><span class="note">${App.esc(x.filiere)} · ${App.esc(x.matricule)}</span></div>
          ${t ? `<span class="badge" style="--tc:${App.esc(t.couleur)}">${App.esc(t.nom)}</span>` : '<span class="note">Sans équipe</span>'}
        </li>`;
      }).join('')}</ul>`;
  });
}
