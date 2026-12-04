/* CONTEXTE — le lien entre le site et Rafig (fichier partagé).
   1. Sait quelle section est à l'écran (data-en-vue) et la présente à la 1re visite.
   2. Calcule une aide UTILE après 30 s d'inactivité, selon l'état réel du site, avec un raccourci.
   3. Branche les boutons « Aide de Rafig », « Ouvrir ses réglages » et « Tout remettre à zéro ». */
{
  const CLE_VUES = 'site-sections-vues';
  const sections = [...document.querySelectorAll('section[data-section]')];
  let vues = [];
  try { vues = JSON.parse(localStorage.getItem(CLE_VUES)) || []; } catch (e) { vues = []; }

  /* ---------- 1. Section à l'écran + présentation à la 1re visite ---------- */
  // Heure du dernier message affiché : une présentation ne coupe jamais un message récent
  let dernierMessage = 0;
  document.addEventListener('mascotte-a-parle', e => { if (e.detail.affiche) dernierMessage = Date.now(); });

  function presenter(sec) {
    const id = sec.id;
    if (!sec.dataset.intro || vues.includes(id) || !('enVue' in sec.dataset)) return;
    // On ne coupe pas un message en cours (erreur, succès…) : on réessaie un peu plus tard
    if ((window.Mascotte && Mascotte.estOccupee()) || Date.now() - dernierMessage < 8000) {
      clearTimeout(minuteurIntro);
      minuteurIntro = setTimeout(() => presenter(sec), 4000);
      return;
    }
    vues.push(id);
    try { localStorage.setItem(CLE_VUES, JSON.stringify(vues)); } catch (e) { /* rien */ }
    App.dire(sec.dataset.intro, { type: 'accueil', importance: 2, id: 'intro-' + id, muet: false });
  }

  let minuteurIntro = null;
  const obs = new IntersectionObserver(entrees => {
    entrees.forEach(en => {
      if (!en.isIntersecting) { delete en.target.dataset.enVue; return; }
      sections.forEach(s => { if (s !== en.target) delete s.dataset.enVue; });
      en.target.dataset.enVue = '';
      document.body.dataset.section = en.target.dataset.section; // utilisé par la mascotte (mode Clippy)
      clearTimeout(minuteurIntro);
      // La section doit rester à l'écran un instant (on ne parle pas pendant un simple défilement)
      minuteurIntro = setTimeout(() => presenter(en.target), 1200);
    });
  }, { rootMargin: '-45% 0px -45% 0px' });
  sections.forEach(s => obs.observe(s));

  /* ---------- 2. Aide après inactivité, calculée selon l'état réel ---------- */
  const LIBELLES = { prenom: 'Prénom', nom: 'Nom', email: 'E-mail', matricule: 'Matricule', filiere: 'Filière' };

  function aideInscription() {
    const f = document.getElementById('formInscription');
    const vides = Object.keys(LIBELLES).filter(k => !f.elements[k].value.trim());
    if (vides.length === Object.keys(LIBELLES).length) {
      return { texte: 'Tu veux t’inscrire ? Il faut 5 informations : prénom, nom, e-mail, matricule et filière. Je te place sur le premier champ.',
        actions: [{ texte: 'Commencer', faire() { App.allerA(f.elements.prenom); } }] };
    }
    if (vides.length) {
      const k = vides[0];
      return { texte: `Tu y es presque ! Il reste : ${vides.map(v => LIBELLES[v]).join(', ')}.`,
        actions: [{ texte: 'Aller à « ' + LIBELLES[k] + ' »', faire() { App.allerA(f.elements[k]); } }] };
    }
    return { texte: 'Tout est rempli : il ne te reste qu’à valider ton inscription !',
      actions: [{ texte: 'Valider maintenant', faire() { f.requestSubmit(); } }] };
  }

  function aideEquipes() {
    const sel = document.getElementById('quiSuisJe');
    if (!sel.value) {
      return { texte: 'Pour rejoindre une équipe : choisis d’abord ton nom dans « Qui es-tu ? ». Tu n’y es pas ? Inscris-toi.',
        actions: [{ texte: 'Choisir mon nom', faire() { App.allerA(sel); } }] };
    }
    const x = App.etu(sel.value);
    const sienne = App.equipeDe(sel.value);
    if (sienne) {
      return { texte: `${x.prenom}, tu es dans ${sienne.nom} (${sienne.membres.length}/${App.MAX}). Il reste à choisir votre sujet.`,
        actions: [{ texte: 'Voir les sujets', faire() { App.allerA(document.querySelector(`[data-eq="${sienne.id}"]`)); } }] };
    }
    const t = App.equipeConseillee();
    if (!t) return { texte: 'Toutes les équipes sont complètes. Crée une nouvelle équipe avec le champ « Nouvelle équipe ».',
      actions: [{ texte: 'Créer une équipe', faire() { App.allerA(document.getElementById('nomEquipe')); } }] };
    return { texte: `${x.prenom}, tu hésites ? ${t.nom} a encore ${App.MAX - t.membres.length} place(s).`,
      actions: [{ texte: 'Rejoindre ' + t.nom, faire() { App.rejoindre(x.id, t.id); } }] };
  }

  function aideProjet() {
    const sansSujet = App.state.equipes.filter(t => t.membres.length && !t.sujet);
    const libres = App.sujetsLibres();
    if (sansSujet.length && libres.length) {
      const t = sansSujet[0];
      return { texte: `${sansSujet.length} équipe(s) sans sujet. Sujets encore libres : ${libres.map(p => p.titre).join(', ')}.`,
        actions: [{ texte: 'Choisir pour ' + t.nom, faire() { App.allerA(document.querySelector(`[data-eq="${t.id}"]`)); } }] };
    }
    const incompletes = App.state.equipes.filter(t => t.membres.length && t.membres.length < App.MAX);
    if (incompletes.length) {
      return { texte: `${incompletes.map(t => t.nom).join(', ')} : il manque encore des membres pour démarrer.`,
        actions: [{ texte: 'Compléter les équipes', faire() { App.allerA(document.getElementById('quiSuisJe')); } }] };
    }
    return null;
  }

  Detecteurs.aideInactivite = function (zone) {
    if (zone.matches('input, select, textarea')) return null;   // aide du champ (data-aide)
    const sec = zone.closest('section');
    if (!sec) return null;
    if (sec.id === 'inscription') return aideInscription();
    if (sec.id === 'equipes') return aideEquipes();
    if (sec.id === 'projet') return aideProjet();
    return { texte: 'Pas d’idée par où commencer ? La première étape, c’est l’inscription.',
      actions: [{ texte: 'M’inscrire', faire() { App.allerA(document.getElementById('prenom')); } }] };
  };

  /* ---------- 3. Boutons de la page ---------- */
  function guiderEtape(numero) {
    const etapes = [
      {
        cible: document.getElementById('prenom'),
        texte: 'Étape 1 sur 3 : crée ton compte. Remplis ton prénom, ton nom, ton e-mail, ton matricule et ta filière, puis valide ton inscription.',
        suivant: 'Continuer vers les équipes'
      },
      {
        cible: document.getElementById('quiSuisJe'),
        texte: 'Étape 2 sur 3 : choisis ton nom dans la liste, puis rejoins une équipe. Si aucune équipe ne convient, tu peux en créer une.',
        suivant: 'Continuer vers les projets'
      },
      {
        cible: document.getElementById('titreAttribution'),
        texte: 'Étape 3 sur 3 : choisis un projet pour ton équipe dans le tableau Attribution des sujets. Les sujets déjà pris ne sont plus disponibles.',
        suivant: 'Terminer le guide'
      }
    ];

    if (numero >= etapes.length) {
      App.allerA(document.getElementById('titreAttribution'));
      App.dire('Tu es arrivé à la fin du parcours. Ton inscription, ton équipe et ton projet sont les étapes principales. Bonne continuation !',
        { force: true, type: 'accueil', importance: 1, expression: 'content' });
      return;
    }

    const etape = etapes[numero];
    App.allerA(etape.cible);
    App.dire(etape.texte, {
      force: true,
      type: 'aide',
      importance: 1,
      expression: 'content',
      actions: [{
        texte: etape.suivant,
        faire: function () { guiderEtape(numero + 1); }
      }]
    });
  }

  document.getElementById('appelerMascotte').addEventListener('click', function () {
    const reglages = Mascotte.reglages();
    if (reglages.reduite || reglages.endormie || reglages.silenceJusqua > Date.now()) {
      Mascotte.rappeler();
    }
    guiderEtape(0);
  });
  document.getElementById('ouvrirReglages').addEventListener('click', () => Mascotte.ouvrirReglages());
  const rapide = document.getElementById('rapide');
  rapide.addEventListener('click', () => {
    const court = rapide.getAttribute('aria-pressed') !== 'true';
    Detecteurs.config.delaiInactivite = court ? 5000 : 30000;
    rapide.setAttribute('aria-pressed', String(court));
    rapide.textContent = court ? 'Délai : 5 s (revenir à 30 s)' : 'Tester avec 5 s au lieu de 30 s';
  });
  document.getElementById('rejouer').addEventListener('click', () => App.toutReinitialiser());
}
