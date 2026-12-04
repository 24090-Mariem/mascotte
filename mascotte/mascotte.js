/* =========================================================
 *  MASCOTTE — la mascotte qui fonctionne et qui bouge (personne 2)
 *
 *  Installation (2 lignes, dans chaque page) :
 *    <link rel="stylesheet" href="mascotte/mascotte.css">
 *    <script src="mascotte/mascotte.js" data-nom="Rafig"></script>
 *
 *  Utilisation :
 *    Mascotte.parler("Bonjour !");
 *    Mascotte.parler("Erreur ici", { type: 'erreur', importance: 1, element: champ });
 * ========================================================= */
(function () {
  'use strict';

  /* ---------- Réglages ---------- */
  const script = document.currentScript;
  const DOSSIER_SCRIPT = script ? script.src.replace(/[^/]*$/, '') : '';
  const DOSSIER_IMAGES = DOSSIER_SCRIPT + 'images/';
  const NOM = (script && script.dataset.nom) || 'Rafig';
  const CLE = 'mascotte-reglages';
  const DEFAUT = { endormie: false, silenceJusqua: 0, niveau: 2, masques: [], position: null, voix: false,
                   reduite: false, clippy: false };
  /* ---------- Bonus « mode Clippy » : volontairement insistant, pour comparer ----------
   * Activé dans Réglages. Ignore le niveau de bavardage et l'anti-spam,
   * interrompt toutes les 12 s. Le sommeil, le silence et « Réduire » restent prioritaires :
   * l'utilisateur garde toujours le contrôle. */
  const CLIPPY_DELAI = 12000;
  const CLIPPY_PHRASES = [
    'On dirait que tu remplis un formulaire ! Tu veux de l’aide ?',
    'Hé ! Écoute ! Tu savais que je pouvais t’aider ?',
    'Tu es sûr de ce que tu fais ? Je peux vérifier pour toi !',
    'Ça fait longtemps qu’on ne s’est pas parlé… Tu as besoin de moi ?',
    'Astuce : clique sur moi ! Clique ! Clique !',
    'Je vois que tu lis. Veux-tu que je lise avec toi ?'
  ];
  const traduire = texte => window.Langues ? window.Langues.traduire(texte) : texte;

  // Quelle image pour quelle situation
  const IMAGE_PAR_TYPE = {
    accueil: 'coucou', erreur: 'inquiet', aide: 'pensif',
    'bouton-bloque': 'confus', succes: 'bravo', info: 'neutre'
  };
  const IMAGE_PAR_EXPRESSION = {
    content: 'satisfait', pensif: 'pensif', inquiet: 'inquiet', endormi: 'endormi'
  };
  const IMAGES = ['neutre', 'coucou', 'pensif', 'inquiet', 'montre', 'confus',
                  'bravo', 'baille', 'endormi', 'surpris', 'satisfait'];
  /* ---------- Bouches : une configuration par expression ----------
   * Mesurées sur les images 256 × 256 du personnage actuel, en % de l'image (0 à 100).
   *   x, y      : centre de la bouche dessinée sur l'image
   *   largeur   : largeur de la bouche dessinée
   *   hauteur   : ouverture maximale quand la voix est forte
   *   courbe    : creux du trait (+ = sourire, − = bouche inquiète)
   *   rotation  : inclinaison de la bouche, en degrés
   *   forme :
   *     'sourire' / 'inquiet' : une ouverture sombre apparaît SOUS le trait dessiné
   *                             et suit sa courbe → l'émotion est conservée.
   *     'rond'                : la bouche en « o » grandit et rétrécit.
   *     'machoire'            : bouche déjà ouverte sur l'image → on étire le vrai
   *                             dessin de la bouche vers le bas (la mâchoire descend).
   *     'aucune'              : pas de bouche animée (yeux fermés, sommeil…).
   * Pour régler une bouche : modifier ses valeurs ici, rien d'autre.
   */
  const BOUCHES = {
    neutre:    { forme: 'sourire', x: 49.19, y: 52.93, largeur: 7.7, hauteur: 3.3, courbe: 1.75, rotation: 0.0 },
    coucou:    { forme: 'machoire', x: 49.19, y: 53.43, largeur: 15.7, hauteur: 8.5 },
    satisfait: { forme: 'sourire', x: 49.19, y: 52.93, largeur: 10.7, hauteur: 4.5, courbe: 2.5, rotation: 0.0 },
    pensif:    { forme: 'sourire', x: 51.44, y: 53.18, largeur: 4.2, hauteur: 1.8, courbe: 0.0, rotation: -10.0 },
    montre:    { forme: 'sourire', x: 49.19, y: 52.93, largeur: 6.0, hauteur: 2.5, courbe: 1.0, rotation: 0.0 },
    inquiet:   { forme: 'inquiet', x: 49.19, y: 53.93, largeur: 6.0, hauteur: 2.5, courbe: -1.25, rotation: 0.0 },
    confus:    { forme: 'inquiet', x: 49.69, y: 53.18, largeur: 7.0, hauteur: 2.9, courbe: -0.12, rotation: -8.1 },
    surpris:   { forme: 'rond', x: 49.19, y: 53.43, largeur: 4.5, hauteur: 5.7 },
    bravo:     { forme: 'machoire', x: 49.19, y: 53.43, largeur: 15.7, hauteur: 8.5 },
    baille:    { forme: 'rond', x: 49.19, y: 53.93, largeur: 7.5, hauteur: 9.5 },
    endormi:   { forme: 'aucune' }
  };

  /* ---------- Bras : une marionnette en pièces ----------
   * Le corps (images/<expression>.png) n'a pas de bras. Chaque bras est une image à part,
   * placée derrière le corps, qui tourne autour de l'épaule (pivot, en % de l'image).
   * Deux formes de bras de chaque côté : 'ouvert' (main ouverte) et 'plie' (poing sur la hanche).
   * Angle en degrés, sens des aiguilles d'une montre :
   *   bras gauche : + = monte, − = descend ; bras droit : − = monte, + = descend.
   */
  const PIVOT_G = { x: 34.58, y: 66.92 };
  const PIVOT_D = { x: 65.67, y: 65.17 };
  const POSES = {
    repos:       { g: ['ouvert', -100], d: ['plie', 0] },
    salut:       { g: ['ouvert', 0],    d: ['plie', 0],      anim: 'salut' },
    hanches:     { g: ['plie', 0],      d: ['plie', 0] },
    joie:        { g: ['ouvert', 10],   d: ['ouvert', -10],  anim: 'joie' },
    surpris:     { g: ['ouvert', -8],   d: ['ouvert', 8] },
    inquiet:     { g: ['ouvert', -118], d: ['ouvert', 118],  anim: 'tremble' },
    pensif:      { g: ['plie', 0],      d: ['ouvert', -5] },
    haussement:  { g: ['ouvert', -38],  d: ['ouvert', 38] },
    'montrer-g': { g: ['ouvert', -32],  d: ['plie', 0] },
    'montrer-d': { g: ['ouvert', -100], d: ['ouvert', 32] },
    dodo:        { g: ['ouvert', -108], d: ['ouvert', 108] },
    etirement:   { g: ['ouvert', 18],   d: ['ouvert', -18] }
  };
  // Pose prise automatiquement avec chaque expression
  const POSE_PAR_EXPRESSION = {
    neutre: 'repos', coucou: 'salut', satisfait: 'hanches', bravo: 'joie', surpris: 'surpris',
    inquiet: 'inquiet', pensif: 'pensif', confus: 'haussement', montre: 'montrer-g',
    endormi: 'dodo', baille: 'etirement'
  };
  const IMAGES_BRAS = ['bras-g-ouvert', 'bras-g-plie', 'bras-d-ouvert', 'bras-d-plie', 'lueur'];
  const SANS_BOUCHE = { forme: 'aucune' };

  // Types pour lesquels la mascotte marche jusqu'à l'élément concerné
  const TYPES_QUI_MONTRENT = ['erreur', 'aide', 'bouton-bloque'];
  // Image affichée quand Rafig arrive à côté du champ.
  // Vide = il garde l'émotion du message (inquiet, pensif, confus).
  // Mettre le nom d'une image (par exemple 'montre') pour en utiliser une autre.
  const IMAGE_EN_MONTRANT = '';
  // Types soumis à l'anti-spam (aides que l'utilisateur n'a pas demandées)
  const TYPES_ANTI_SPAM = ['aide', 'astuce'];
  const ANTI_SPAM_MS = 20000;

  const animationsReduites = window.matchMedia('(prefers-reduced-motion: reduce)');

  /* ---------- État ---------- */
  let r = charger();
  const el = {};
  const attente = [];
  let imageCourante = '';
  let dernierConseil = 0;
  let idCourant = null;
  let minuteurBulle = null;
  let survol = false;
  let ailleurs = false;     // true = elle est partie montrer un champ
  let voixEnPreparation = false;
  let actionsCourantesSource = [];
  const bouche = { cible: 0, valeur: 0, boucle: 0, image: '' };
  let enAttenteReduite = null; // dernier message reçu pendant que la mascotte est réduite
  let nbEnAttente = 0;
  let minuteurClippy = null;
  let actionsCourantes = [];

  /* ---------- Mémoire (localStorage) ---------- */
  function charger() {
    try {
      return Object.assign({}, DEFAUT, JSON.parse(localStorage.getItem(CLE)) || {});
    } catch (e) {
      return Object.assign({}, DEFAUT);
    }
  }
  function sauver() {
    try { localStorage.setItem(CLE, JSON.stringify(r)); } catch (e) { /* stockage bloqué */ }
  }

  /* ---------- Images ---------- */
  // garderPose = true : change seulement le visage (utilisé pour le clignement des yeux)
  function changerExpression(nom, garderPose) {
    if (!el.img) return;
    if (imageCourante !== nom) {
      el.img.src = DOSSIER_IMAGES + nom + '.png';
      imageCourante = nom;
      el.root.dataset.expression = nom;
    }
    if (!garderPose) poser(poseFixee || POSE_PAR_EXPRESSION[nom] || 'repos');
  }

  // Place les deux bras (les transitions CSS font le mouvement)
  let poseFixee = null;     // pose imposée (ex. montrer un champ), prioritaire sur l'expression
  function poser(nom) {
    const pose = POSES[nom] || POSES.repos;
    el.root.dataset.pose = nom;
    el.root.dataset.animBras = pose.anim || '';
    [['g', el.brasG], ['d', el.brasD]].forEach(function (cote) {
      const reglage = pose[cote[0]];
      const bras = cote[1];
      bras.dataset.forme = reglage[0];
      bras.style.setProperty('--angle', reglage[1] + 'deg');
      // geste pendant la parole : le bras monte un peu au rythme de la voix
      const amplitude = reglage[0] === 'ouvert' ? 12 : 5;
      bras.style.setProperty('--geste', (cote[0] === 'g' ? amplitude : -amplitude) + 'deg');
    });
  }

  function prechargerImages() {
    IMAGES.concat(IMAGES_BRAS).forEach(function (nom) { new Image().src = DOSSIER_IMAGES + nom + '.png'; });
  }
  function choisirImage(options) {
    return options.image ||
      IMAGE_PAR_TYPE[options.type] ||
      IMAGE_PAR_EXPRESSION[options.expression] ||
      'neutre';
  }

  /* ---------- Position ---------- */
  function taille() { return el.root.offsetWidth || 110; }

  function placer(x, y) {
    const t = taille();
    x = Math.min(Math.max(8, x), window.innerWidth - t - 8);
    y = Math.min(Math.max(8, y), window.innerHeight - t - 8);
    el.root.style.left = Math.round(x) + 'px';
    el.root.style.top = Math.round(y) + 'px';
    placerBulle(x, y);
  }

  function maison() {
    const t = taille();
    if (r.position) return r.position;
    return { x: window.innerWidth - t - 20, y: window.innerHeight - t - 20 };
  }

  function allerMaison() {
    const p = maison();
    el.root.classList.remove('miroir', 'm-cote-droite', 'm-cote-gauche');
    poseFixee = null;
    if (el.img && imageCourante) poser(POSE_PAR_EXPRESSION[imageCourante] || 'repos');
    if (ailleurs) marcher();
    ailleurs = false;
    placer(p.x, p.y);
  }

  // La bulle s'ouvre du côté où il y a de la place
  function placerBulle(x, y) {
    const t = taille();
    el.root.classList.toggle('m-gauche', x + t / 2 < window.innerWidth / 2);
    el.root.classList.toggle('m-dessous', y < 230);
  }

  function marcher() {
    if (animationsReduites.matches) return;
    el.root.classList.add('marche');
    setTimeout(function () { el.root.classList.remove('marche'); }, 900);
  }

  function sauter() {
    if (animationsReduites.matches) return;
    el.root.classList.remove('saute');
    void el.root.offsetWidth; // relance l'animation
    el.root.classList.add('saute');
    setTimeout(function () { el.root.classList.remove('saute'); }, 500);
  }

  // Marche jusqu'à un élément et se place à côté, sans le cacher.
  // De préférence À DROITE (souvent vide dans un formulaire), sinon à gauche.
  function allerVers(cible, puis) {
    const zone = cible.getBoundingClientRect();
    if (zone.bottom < 0 || zone.top > window.innerHeight) return false; // pas visible
    const t = taille();
    let x;
    let miroir;
    if (zone.right + 12 + t <= window.innerWidth - 8) {
      x = zone.right + 12;                   // à droite : on retourne l'image pour montrer à gauche
      miroir = true;
    } else if (zone.left - t - 12 >= 8) {
      x = zone.left - t - 12;                // à gauche : elle montre vers la droite
      miroir = false;
    } else {
      return false;                          // pas de place : elle reste dans son coin
    }
    const y = zone.top + zone.height / 2 - t / 2;
    ailleurs = true;
    marcher();
    placer(x, y);
    const duree = animationsReduites.matches ? 0 : 900;
    setTimeout(function () {
      // La page a défilé pendant la marche : elle est déjà rentrée dans son coin.
      // On affiche la bulle normalement (sinon la bulle partirait hors de l'écran).
      if (!ailleurs) { if (puis) puis(); return; }
      // miroir = true quand la mascotte est à DROITE du champ : elle tend le bras gauche vers lui
      poseFixee = miroir ? 'montrer-g' : 'montrer-d';
      poser(poseFixee);
      // La bulle va sur le côté opposé au champ, pour ne pas le cacher
      const place = miroir ? window.innerWidth - (x + t) : x;
      el.root.classList.toggle('m-cote-droite', miroir && place > 250);
      el.root.classList.toggle('m-cote-gauche', !miroir && place > 250);
      if (IMAGE_EN_MONTRANT) changerExpression(IMAGE_EN_MONTRANT);
      if (puis) puis();
    }, duree);
    return true;
  }

  /* ---------- La bulle ---------- */
  function afficherBulle() {
    el.bulle.hidden = false;
    el.avatar.setAttribute('aria-expanded', 'true');
    placerBulle(el.root.offsetLeft, el.root.offsetTop);
    programmerFermeture();
  }

  function programmerFermeture() {
    clearTimeout(minuteurBulle);
    if (!el.menu.hidden) return; // menu ouvert : on ne ferme pas
    const longueur = el.texte.textContent.length;
    const duree = Math.min(15000, Math.max(5000, 3000 + longueur * 55));
    minuteurBulle = setTimeout(function () {
      if (survol || !el.menu.hidden) programmerFermeture();
      else cacherBulle();
    }, duree);
  }

  function cacherBulle() {
    const focusDedans = el.bulle.contains(document.activeElement);
    clearTimeout(minuteurBulle);
    arreterVoix();
    el.bulle.hidden = true;
    fermerMenu();
    el.avatar.setAttribute('aria-expanded', 'false');
    if (ailleurs) allerMaison();
    if (!r.endormie) changerExpression('neutre');
    // Si le focus était dans la bulle, il revient sur Rafig
    if (focusDedans) el.avatar.focus({ preventScroll: true });
  }

  /* ---------- Panneau Réglages ----------
   * Quand il est ouvert, la bulle devient un panneau : le message et ses
   * boutons sont masqués, et le focus va sur le titre (utile au clavier).
   */
  const AIDE_NIVEAU = {
    1: 'Seulement les erreurs importantes.',
    2: 'Les erreurs et les aides utiles.',
    3: 'Tous les conseils, pour découvrir l\u2019appli.'
  };
  const NOM_NIVEAU = { 1: 'peu', 2: 'normalement', 3: 'beaucoup' };
  const LIBELLE_NIVEAU = { 1: 'Discrète', 2: 'Normale', 3: 'Bavarde' };

  function ouvrirMenu() {
    // Des conseils sont masqués : « Plus d'options » s'ouvre pour montrer le bouton qui les réaffiche
    if (r.masques.length && el.plus) el.plus.open = true;
    el.menu.hidden = false;
    el.bulle.classList.add('m-mode-reglages');
    el.boutonMenu.setAttribute('aria-expanded', 'true');
    clearTimeout(minuteurBulle);
    majMenu();
    afficherBulle();
    el.bulle.scrollTop = 0;
    el.menuTitre.focus({ preventScroll: true });
  }

  function fermerMenu(rendreFocus) {
    const etaitOuvert = !el.menu.hidden;
    const focusDedans = el.menu.contains(document.activeElement);
    el.menu.hidden = true;
    el.bulle.classList.remove('m-mode-reglages');
    el.boutonMenu.setAttribute('aria-expanded', 'false');
    // Le focus revient sur « Réglages » pour ne jamais se perdre
    if (etaitOuvert && (rendreFocus || focusDedans)) el.boutonMenu.focus({ preventScroll: true });
  }

  // Met le panneau à jour avec les réglages actuels
  function majMenu() {
    if (!el.menu) return;
    el.curseur.value = r.niveau;
    el.curseur.setAttribute('aria-valuetext', traduire(LIBELLE_NIVEAU[r.niveau]) + ' : ' + traduire(AIDE_NIVEAU[r.niveau]));
    el.curseur.disabled = r.clippy;
    el.aideNiveau.textContent = r.clippy
      ? traduire('Mode Clippy actif : le niveau est ignoré.')
      : traduire(LIBELLE_NIVEAU[r.niveau]) + ' — ' + traduire(AIDE_NIVEAU[r.niveau]);
    el.boutonClippy.setAttribute('aria-checked', r.clippy ? 'true' : 'false');
    majBoutonVoix();

    const enPause = !r.endormie && Date.now() < r.silenceJusqua;
    el.etatPause.hidden = !enPause;
    if (enPause) {
      const fin = new Date(r.silenceJusqua);
      const locale = 'fr-FR';
      el.textePause.textContent = traduire('En silence jusqu\u2019à') + ' ' +
        fin.toLocaleTimeString(locale, { hour: '2-digit', minute: '2-digit' }) + '.';
    }

    const nbMasques = r.masques.length;
    el.boutonReafficher.hidden = nbMasques === 0;
    el.boutonReafficher.textContent = traduire('Réafficher les conseils masqués (') + nbMasques + ')';
  }

  /* ---------- Voix française ----------
   * Piper est utilisé en priorité ; la voix française du navigateur sert de secours.
   */
  const VOIX_PIPER = {
    fr: 'fr_FR-upmc-medium'
  };
  // Réglages neutres : ne pas accélérer ni moduler artificiellement la voix.
  const EFFET_VOIX = {
    fr: { vitesse: 1.0, robot:0, frequenceRobot: 35, }
  };
  const CODE_NAVIGATEUR = { fr: 'fr-FR' };

  let lectureVoix = 0;
  let animationVoix = 0;
  let modulePiper = null;           // voix-piper.js, chargé au premier besoin
  let piperEnPanne = false;
  let etatVoixActuel = '';          // dernière phrase d'état affichée sous l'interrupteur

  function langueVoix() {
    return 'fr';
  }

  function chargerPiper() {
    if (!modulePiper) {
      modulePiper = import(DOSSIER_SCRIPT + 'voix-piper.js').catch(function (e) {
        modulePiper = null;
        throw e;
      });
    }
    return modulePiper;
  }

  // Télécharge la voix de la langue active (avec la progression sous l'interrupteur)
  function preparerVoix() {
    const langue = langueVoix();
    if (piperEnPanne) return Promise.reject(new Error('Piper indisponible'));
    voixEnPreparation = true;
    majBoutonVoix('Chargement de la voix…');
    return chargerPiper()
      .then(function (piper) {
        return piper.preparer(VOIX_PIPER[langue], function (part) {
          if (part < 1) majBoutonVoix(traduire('Chargement de la voix…') + ' ' + Math.round(part * 100) + ' %');
        });
      })
      .then(function () {
        voixEnPreparation = false;
        majBoutonVoix('');
      })
      .catch(function (e) {
        console.warn('[Mascotte] Voix Piper « ' + VOIX_PIPER[langue] + ' » indisponible, voix du navigateur utilisée.', e);
        piperEnPanne = true;
        voixEnPreparation = false;
        majBoutonVoix(voixNavigateur(langue) || !('speechSynthesis' in window)
          ? 'Voix de secours du navigateur utilisée.'
          : 'Aucune voix française sur cet appareil : je l’écris seulement.', !voixNavigateur(langue));
        throw e;
      });
  }

  function lireAVoixHaute(texte) {
    if (!r.voix || !texte) return;
    arreterVoix();
    const numero = ++lectureVoix;
    const langue = langueVoix();

    if (piperEnPanne) { lireAvecNavigateur(texte, langue, numero); return; }

    preparerVoix().then(function () {
      if (numero !== lectureVoix) return null;
      return chargerPiper().then(function (piper) {
        if (numero !== lectureVoix) return null;
        return piper.dire(texte, Object.assign({ voix: VOIX_PIPER[langue] }, EFFET_VOIX[langue]), {
          debut: function () { if (numero === lectureVoix) el.root.classList.add('parle'); },
          bouche: function (niveau) { if (numero === lectureVoix) viserBouche(niveau); },
          fin: function () {
            if (numero !== lectureVoix) return;
            el.root.classList.remove('parle');
            fermerBouche();
          }
        });
      });
    }).catch(function () {
      if (numero === lectureVoix) lireAvecNavigateur(texte, langue, numero);
    });
  }

  /* ---------- Secours : voix du navigateur, dans la bonne langue ---------- */
  function voixNavigateur(langue) {
    if (!('speechSynthesis' in window)) return null;
    const code = CODE_NAVIGATEUR[langue].toLowerCase();
    const prefixe = code.slice(0, 2);
    const voix = speechSynthesis.getVoices();
    return voix.find(v => v.lang.toLowerCase().replace('_', '-') === code) ||
      voix.find(v => v.lang.toLowerCase().startsWith(prefixe)) || null;
  }

  function lireAvecNavigateur(texte, langue, numero) {
    if (!('speechSynthesis' in window) || !window.SpeechSynthesisUtterance) return;
    // La liste des voix arrive parfois après le premier appel : on attend une fois (2 s max)
    if (!speechSynthesis.getVoices().length) {
      let fait = false;
      const relancer = function () {
        if (fait) return;
        fait = true;
        speechSynthesis.removeEventListener('voiceschanged', relancer);
        if (numero === lectureVoix && speechSynthesis.getVoices().length) lireAvecNavigateur(texte, langue, numero);
      };
      speechSynthesis.addEventListener('voiceschanged', relancer);
      setTimeout(relancer, 2000);
      return;
    }
    const voix = voixNavigateur(langue);
    if (!voix) {
      majBoutonVoix('Aucune voix française sur cet appareil : je l’écris seulement.', true);
      return;
    }
    const phrase = new SpeechSynthesisUtterance(texte);
    phrase.voice = voix;
    phrase.lang = voix.lang;
    phrase.rate = 1;
    phrase.pitch = 1;
    phrase.onstart = function () {
      if (numero !== lectureVoix) return;
      el.root.classList.add('parle');
      // Le navigateur ne donne pas le volume : la bouche bouge au rythme des syllabes
      (function animer() {
        if (numero !== lectureVoix) return;
        viserBouche(Math.random() * 0.75 + 0.2);
        animationVoix = setTimeout(animer, 130 + Math.random() * 90);
      })();
    };
    phrase.onend = phrase.onerror = function () {
      if (numero !== lectureVoix) return;
      clearTimeout(animationVoix);
      el.root.classList.remove('parle');
      fermerBouche();
    };
    speechSynthesis.speak(phrase);
  }

  function arreterVoix() {
    lectureVoix += 1;
    clearTimeout(animationVoix);
    if (modulePiper) modulePiper.then(function (piper) { piper.arreter(); }).catch(function () {});
    if ('speechSynthesis' in window) speechSynthesis.cancel();
    if (el.root) {
      el.root.classList.remove('parle');
      fermerBouche();
    }
  }

  /* ---------- Animation de la bouche, synchronisée sur la voix ----------
   * voix-piper.js envoie le volume (0 à 1) à chaque image.
   * 1. viserBouche()  : transforme le volume en ouverture voulue (on ignore le souffle).
   * 2. animerBouche() : se rapproche de cette ouverture en douceur
   *                     (s'ouvre vite, se referme plus lentement, comme une vraie bouche).
   * 3. dessinerBouche() : dessine la bouche adaptée à l'expression affichée.
   * Sans voix, la boucle s'arrête et la bouche reste celle de l'image.
   */
  function viserBouche(niveau) {
    const seuil = 0.08;
    bouche.cible = niveau < seuil ? 0 : Math.min(1, Math.pow((niveau - seuil) / 0.7, 0.8));
    lancerBouche();
  }

  function fermerBouche() {
    bouche.cible = 0;
    lancerBouche();
  }

  function lancerBouche() {
    if (!bouche.boucle && el.root) bouche.boucle = requestAnimationFrame(animerBouche);
  }

  function animerBouche() {
    const ecart = bouche.cible - bouche.valeur;
    bouche.valeur += ecart * (ecart > 0 ? 0.55 : 0.25);
    if (bouche.cible === 0 && bouche.valeur < 0.01) bouche.valeur = 0;
    dessinerBouche(bouche.valeur);
    bouche.boucle = (bouche.valeur > 0 || bouche.cible > 0) ? requestAnimationFrame(animerBouche) : 0;
  }

  function dessinerBouche(o) {
    const b = BOUCHES[imageCourante] || SANS_BOUCHE;
    el.root.style.setProperty('--m-ouverture', o.toFixed(3));
    const visible = o > 0.02 && b.forme !== 'aucune';
    el.bouche.style.visibility = visible ? 'visible' : 'hidden';
    if (!visible) return;

    const trait = b.forme === 'sourire' || b.forme === 'inquiet';
    el.boucheOuverte.style.display = trait ? '' : 'none';
    el.boucheRonde.style.display = b.forme === 'rond' ? '' : 'none';
    el.boucheMachoire.style.display = b.forme === 'machoire' ? '' : 'none';

    if (trait) {
      // Le haut suit le trait dessiné ; le bas descend selon le volume.
      const g = b.x - b.largeur / 2;
      const d = b.x + b.largeur / 2;
      const coin = b.y - b.courbe / 2;            // hauteur des coins de la bouche
      const ctrlHaut = b.y + b.courbe * 1.5;      // point de contrôle du trait
      const ctrlBas = ctrlHaut + 2 * b.hauteur * o;
      const chemin = 'M' + g + ' ' + coin +
        ' Q' + b.x + ' ' + ctrlHaut + ' ' + d + ' ' + coin +
        ' Q' + b.x + ' ' + ctrlBas + ' ' + g + ' ' + coin + ' Z';
      el.boucheCavite.setAttribute('d', chemin);
      el.boucheContour.setAttribute('d', chemin);
      el.boucheClip.setAttribute('d', chemin);
      const basMilieu = (coin + ctrlBas) / 2;
      el.boucheLangue.setAttribute('cx', b.x);
      el.boucheLangue.setAttribute('cy', basMilieu);
      el.boucheLangue.setAttribute('rx', b.largeur * 0.28);
      el.boucheLangue.setAttribute('ry', Math.max(0.01, b.hauteur * o * 0.45));
      el.boucheOuverte.setAttribute('transform', 'rotate(' + (b.rotation || 0) + ' ' + b.x + ' ' + b.y + ')');
    } else if (b.forme === 'rond') {
      el.boucheRonde.setAttribute('cx', b.x);
      el.boucheRonde.setAttribute('cy', b.y);
      el.boucheRonde.setAttribute('rx', b.largeur / 2 * (0.95 + 0.3 * o));
      el.boucheRonde.setAttribute('ry', b.hauteur / 2 * (0.95 + 0.6 * o));
    } else if (b.forme === 'machoire') {
      // On étire le vrai dessin de la bouche vers le bas, à partir de son bord haut.
      if (bouche.image !== imageCourante) {
        el.boucheImage.setAttribute('href', DOSSIER_IMAGES + imageCourante + '.png');
        bouche.image = imageCourante;
      }
      const haut = b.y - b.hauteur / 2;
      const etirement = 1 + 0.3 * o;
      el.boucheMachoireClip.setAttribute('cx', b.x);
      el.boucheMachoireClip.setAttribute('cy', b.y + b.hauteur * 0.2);
      el.boucheMachoireClip.setAttribute('rx', b.largeur / 2 * 1.12);
      el.boucheMachoireClip.setAttribute('ry', b.hauteur / 2 * 1.5);
      el.boucheImage.setAttribute('transform',
        'translate(0 ' + haut + ') scale(1 ' + etirement + ') translate(0 ' + (-haut) + ')');
    }
  }

  function activerVoix() {
    // Le son doit être autorisé PENDANT le clic : on crée le contexte audio maintenant
    const Ctx = window.AudioContext || window.webkitAudioContext;
    if (Ctx) {
      try {
        const contexte = new Ctx();
        chargerPiper().then(function (piper) { piper.utiliserContexte(contexte); }).catch(function () {});
      } catch (e) { /* on essaiera la voix du navigateur */ }
    } else {
      // Navigateur sans Web Audio : Piper ne peut pas fonctionner.
      piperEnPanne = true;
    }
    r.voix = true;
    sauver();
    majBoutonVoix();
    annoncer('Voix activée.');
    changerExpression('bravo');
    lireAVoixHaute(traduire('Voilà, maintenant je parle à voix haute !'));
  }

  function desactiverVoix() {
    r.voix = false;
    sauver();
    arreterVoix();
    voixEnPreparation = false;
    majBoutonVoix();
    changerExpression('satisfait');
    annoncer('Voix coupée.');
  }

  // Interrupteur de la voix + phrase d'état sous l'interrupteur
  function majBoutonVoix(etat, erreur) {
    if (!el.boutonVoix) return;
    if (etat !== undefined) etatVoixActuel = etat;
    if (!r.voix) etatVoixActuel = '';
    el.boutonVoix.setAttribute('aria-checked', r.voix ? 'true' : 'false');
    el.boutonVoix.classList.toggle('m-en-cours', voixEnPreparation);
    el.etatVoix.classList.toggle('m-erreur', !!erreur);
    el.etatVoix.textContent = traduire(etatVoixActuel || (r.voix
      ? 'Activée : je lis mes messages à voix haute.'
      : 'Coupée : mes messages s\u2019affichent seulement.'));
  }

  function annoncer(texte) {
    el.annonce.textContent = '';
    setTimeout(function () { el.annonce.textContent = NOM + ' : ' + traduire(texte); }, 50);
  }

  /* =========================================================
   *  parler() : LA fonction centrale.
   *  Elle décide si la mascotte a le droit de parler.
   * ========================================================= */
  function parler(texte, options) {
    options = options || {};
    if (!el.root) { attente.push([texte, options]); return false; }

    actionsCourantesSource = Array.isArray(options.actions) ? options.actions.slice(0, 2) : [];
    texte = traduire(texte);
    const importance = options.importance || 2;
    const id = options.id || texte;
    let raison = '';

    if (!options.force) {
      if (r.endormie) raison = 'endormie';
      else if (Date.now() < r.silenceJusqua) raison = 'silence';
      else if (r.reduite) raison = 'réduite';
      else if (r.clippy) raison = '';             // mode Clippy : il parle toujours
      else if (importance > r.niveau) raison = 'niveau de bavardage';
      else if (r.masques.indexOf(id) !== -1) raison = 'conseil masqué';
      else if (TYPES_ANTI_SPAM.indexOf(options.type) !== -1 &&
               Date.now() - dernierConseil < ANTI_SPAM_MS) raison = 'anti-spam';
    }

    // Pour les tests : on signale chaque décision
    document.dispatchEvent(new CustomEvent('mascotte-a-parle', {
      detail: { texte: texte, options: options, affiche: !raison, raison: raison }
    }));
    // Réduite : on garde le message de côté, une pastille l'indique (sans l'imposer)
    if (raison === 'réduite' && importance <= r.niveau) {
      enAttenteReduite = [texte, options];
      nbEnAttente += 1;
      majOnglet();
    }
    if (raison) return false;

    if (TYPES_ANTI_SPAM.indexOf(options.type) !== -1) dernierConseil = Date.now();
    idCourant = options.force ? null : id;
    el.texte.textContent = texte;
    el.boutonMasquer.hidden = !idCourant;
    afficherActions(actionsCourantesSource);
    fermerMenu();
    annoncer(texte);
    if (options.muet) arreterVoix(); else lireAVoixHaute(texte);

    const image = choisirImage(options);
    const montrer = options.element && TYPES_QUI_MONTRENT.indexOf(options.type) !== -1;

    changerExpression(image);
    if (montrer && allerVers(options.element, afficherBulle)) return true;

    if (ailleurs) allerMaison();
    sauter();
    afficherBulle();
    return true;
  }

  /* ---------- Boutons d'action dans la bulle (raccourcis utiles) ----------
   * Mascotte.parler('...', { actions: [{ texte: 'Corriger', faire: function () { ... } }] })
   * Le premier bouton reçoit le focus si l'utilisateur travaille au clavier. */
  function afficherActions(actions) {
    actionsCourantes = Array.isArray(actions) ? actions.slice(0, 2) : [];
    el.actionsPerso.innerHTML = '';
    el.actionsPerso.hidden = actionsCourantes.length === 0;
    actionsCourantes.forEach(function (a, i) {
      const b = document.createElement('button');
      b.type = 'button';
      b.className = 'm-action-perso';
      b.dataset.action = 'perso';
      b.dataset.index = i;
      b.textContent = traduire(a.texte);
      el.actionsPerso.appendChild(b);
    });
  }

  /* ---------- Réduire / rappeler ---------- */
  function majOnglet() {
    if (!el.onglet) return;
    el.pastille.hidden = nbEnAttente === 0;
    el.pastille.textContent = nbEnAttente;
    el.onglet.setAttribute('aria-label', 'Rappeler ' + NOM +
      (nbEnAttente ? ' (' + nbEnAttente + ' conseil' + (nbEnAttente > 1 ? 's' : '') + ' en attente)' : ''));
  }

  function reduire() {
    arreterVoix();
    cacherBulle();
    r.reduite = true;
    sauver();
    majEtat();
    annoncer('Je suis réduit. Le bouton « ' + NOM + ' » en bas à droite me rappelle.');
    el.onglet.focus({ preventScroll: true });
  }

  function deplier() {
    const message = enAttenteReduite;
    r.reduite = false;
    r.endormie = false;
    sauver();
    enAttenteReduite = null;
    nbEnAttente = 0;
    majOnglet();
    majEtat();
    if (message) parler(message[0], Object.assign({}, message[1], { force: true }));
    else parler('Me revoilà ! Je reste discret, promis.', { force: true, image: 'coucou' });
  }

  /* ---------- Mode Clippy ---------- */
  function phraseClippy() {
    const page = document.body.dataset.section || document.body.dataset.page;
    const phrases = CLIPPY_PHRASES.slice();
    if (page) phrases.push('Tu es sur « ' + page + ' » ! Tu veux que je t’explique TOUT ?');
    return phrases[Math.floor(Math.random() * phrases.length)];
  }

  function relancerClippy() {
    clearInterval(minuteurClippy);
    if (!r.clippy) return;
    minuteurClippy = setInterval(function () {
      if (!el.bulle.hidden || document.hidden) return;
      parler(phraseClippy(), { type: 'astuce', importance: 3, image: Math.random() < .5 ? 'surpris' : 'coucou', muet: true });
    }, CLIPPY_DELAI);
  }

  function changerClippy(actif) {
    r.clippy = actif;
    sauver();
    el.root.classList.toggle('clippy', actif);
    relancerClippy();
    majMenu();
    if (actif) {
      fermerMenu();
      parler('MODE CLIPPY ACTIVÉ ! Je vais t’aider. Beaucoup. Tout le temps. (Réglages → désactive-moi pour comparer.)',
        { force: true, image: 'bravo' });
    } else {
      annoncer('Mode Clippy coupé : retour au mode sobre.');
    }
  }

  /* ---------- Silence, sommeil, réveil ---------- */
  function majEtat() {
    const enPause = !r.endormie && Date.now() < r.silenceJusqua;
    el.root.classList.toggle('dort', r.endormie);
    el.root.classList.toggle('pause', enPause);
    el.root.classList.toggle('reduite', r.reduite);
    el.root.classList.toggle('clippy', r.clippy);
    el.avatar.setAttribute('aria-label', r.endormie
      ? NOM + ' dort. Appuie pour le réveiller.'
      : NOM + ", ta mascotte d'aide. Appuie pour lui parler.");
    majMenu();
  }

  function endormir() {
    arreterVoix();
    r.endormie = true;
    sauver();
    cacherBulle();
    majEtat();
    changerExpression('baille');
    setTimeout(function () { if (r.endormie) changerExpression('endormi'); }, 1300);
    annoncer('Je dors. Appuie sur moi pour me réveiller.');
  }

  function reveiller() {
    r.endormie = false;
    r.silenceJusqua = 0;
    sauver();
    majEtat();
    parler('Je suis réveillé ! Je reste discret, promis.', { force: true, image: 'surpris' });
    setTimeout(function () { if (imageCourante === 'surpris') changerExpression('neutre'); }, 1200);
  }

  function taire(minutes) {
    r.silenceJusqua = Date.now() + minutes * 60000;
    sauver();
    parler("D'accord, je me tais " + minutes + ' minutes.', { force: true, image: 'satisfait' });
    majEtat();
    setTimeout(majEtat, minutes * 60000 + 100);
  }

  function aideSurDemande() {
    const textePage = document.body.dataset.aidePage || '';
    parler('Coucou, je suis ' + NOM + ' ! ' +
      (textePage || 'Je suis là si tu as besoin.') +
      ' Tu peux me régler avec le bouton « Réglages ».', { force: true, image: 'coucou' });
  }

  /* ---------- Construction ---------- */
  function construire() {
    el.root = document.createElement('div');
    el.root.id = 'mascotte';
    el.root.innerHTML =
      '<div class="m-bulle" id="m-bulle" hidden>' +
        '<p class="m-texte"></p>' +
        '<div class="m-actions m-actions-perso" hidden></div>' +
        '<div class="m-actions">' +
          '<button type="button" data-action="merci">Merci !</button>' +
          '<button type="button" data-action="masquer">Ne plus me dire ça</button>' +
          '<button type="button" data-action="reduire">Réduire</button>' +
          '<button type="button" class="m-bouton-reglages" data-action="menu" aria-expanded="false" aria-controls="m-menu">' +
            '<span aria-hidden="true">⚙</span> Réglages</button>' +
        '</div>' +
        '<div class="m-menu" id="m-menu" hidden>' +
          '<div class="m-menu-entete">' +
            '<p class="m-menu-titre" tabindex="-1"></p>' +
            '<button type="button" class="m-fermer" data-action="fermer-menu" aria-label="Fermer les réglages">' +
              '<span aria-hidden="true">✕</span></button>' +
          '</div>' +

          '<fieldset class="m-section">' +
            '<legend class="m-section-titre"></legend>' +
            '<input type="range" class="m-curseur" id="m-curseur" min="1" max="3" step="1" ' +
              'aria-describedby="m-aide-niveau">' +
            '<div class="m-graduations" aria-hidden="true"><span>Discrète</span><span>Normale</span><span>Bavarde</span></div>' +
            '<p class="m-aide" id="m-aide-niveau" aria-live="polite"></p>' +
          '</fieldset>' +

          '<div class="m-section">' +
            '<div class="m-ligne">' +
              '<span class="m-section-titre" id="m-titre-clippy">Mode Clippy (bonus)</span>' +
              '<button type="button" class="m-interrupteur" role="switch" aria-checked="false" ' +
                'aria-labelledby="m-titre-clippy" aria-describedby="m-aide-clippy" data-action="clippy">' +
                '<span class="m-interrupteur-rond"></span></button>' +
            '</div>' +
            '<p class="m-aide m-masque-mobile" id="m-aide-clippy">Volontairement insistant, pour comparer avec le réglage sobre.</p>' +
          '</div>' +

          '<div class="m-section">' +
            '<div class="m-ligne">' +
              '<span class="m-section-titre" id="m-titre-voix">Voix</span>' +
              '<button type="button" class="m-interrupteur" role="switch" aria-checked="false" ' +
                'aria-labelledby="m-titre-voix" aria-describedby="m-etat-voix" data-action="voix">' +
                '<span class="m-interrupteur-rond"></span></button>' +
            '</div>' +
            '<p class="m-aide" id="m-etat-voix" aria-live="polite"></p>' +
          '</div>' +

          '<div class="m-section">' +
            '<span class="m-section-titre">Faire une pause</span>' +
            '<div class="m-duo m-trio">' +
              '<button type="button" class="m-carte" data-action="reduire">' +
                '<span class="m-carte-icone" aria-hidden="true">▁</span>Réduire</button>' +
              '<button type="button" class="m-carte" data-action="taire">' +
                '<span class="m-carte-icone" aria-hidden="true">🤫</span>Silence 10 min</button>' +
              '<button type="button" class="m-carte" data-action="endormir">' +
                '<span class="m-carte-icone" aria-hidden="true">😴</span>Dormir</button>' +
            '</div>' +
            '<p class="m-aide m-etat-pause" hidden><span class="m-texte-pause"></span> ' +
              '<button type="button" class="m-lien" data-action="reprendre">Reprendre</button></p>' +
          '</div>' +

          '<details class="m-plus">' +
            '<summary>Plus d\u2019options</summary>' +
            '<div class="m-plus-contenu">' +
              '<div class="m-section m-section-plus">' +
                '<button type="button" class="m-lien" data-action="replacer">Remettre dans le coin</button>' +
                '<button type="button" class="m-lien" data-action="reafficher" hidden></button>' +
              '</div>' +
              '<p class="m-petit m-clavier"><kbd>Échap</kbd> fermer · <kbd>Alt</kbd>+<kbd>Maj</kbd>+<kbd>M</kbd> réduire / rappeler · ' +
                '<kbd>Alt</kbd>+<kbd>Maj</kbd>+<kbd>P</kbd> dormir / réveiller</p>' +
              '<p class="m-petit">Tes réglages sont mémorisés dans ce navigateur.</p>' +
            '</div>' +
          '</details>' +
        '</div>' +
      '</div>' +
      '<button type="button" class="m-avatar" aria-controls="m-bulle" aria-expanded="false">' +
        '<span class="m-corps"><span class="m-pantin">' +
          '<span class="m-silhouette">' +
            '<span class="m-bras m-bras-g"><span class="m-bras-geste">' +
              '<img class="m-bras-img m-bras-ouvert" alt="" draggable="false">' +
              '<img class="m-bras-img m-bras-plie" alt="" draggable="false">' +
            '</span></span>' +
            '<span class="m-bras m-bras-d"><span class="m-bras-geste">' +
              '<img class="m-bras-img m-bras-ouvert" alt="" draggable="false">' +
              '<img class="m-bras-img m-bras-plie" alt="" draggable="false">' +
            '</span></span>' +
            '<img class="m-visage" alt="" draggable="false">' +
          '</span>' +
          '<img class="m-lueur" alt="" draggable="false">' +
          '<svg class="m-bouche" viewBox="0 0 100 100" preserveAspectRatio="none" aria-hidden="true" focusable="false">' +
            '<defs>' +
              '<clipPath id="m-clip-cavite"><path class="m-b-clip"/></clipPath>' +
              '<clipPath id="m-clip-machoire"><ellipse class="m-b-machoire-clip"/></clipPath>' +
            '</defs>' +
            '<g class="m-b-ouverte">' +
              '<path class="m-b-cavite"/>' +
              '<ellipse class="m-b-langue" clip-path="url(#m-clip-cavite)"/>' +
              '<path class="m-b-contour"/>' +
            '</g>' +
            '<ellipse class="m-b-rond"/>' +
            '<g class="m-b-machoire" clip-path="url(#m-clip-machoire)">' +
              '<image class="m-b-image" x="0" y="0" width="100" height="100" preserveAspectRatio="none"/>' +
            '</g>' +
          '</svg>' +
        '</span></span>' +
      '</button>' +
      '<button type="button" class="m-onglet">' +
        '<img class="m-onglet-img" alt="" draggable="false"><span class="m-onglet-nom"></span>' +
        '<span class="m-pastille" hidden></span>' +
      '</button>' +
      '<div class="m-sr" role="status" aria-live="polite"></div>';

    el.bulle = el.root.querySelector('.m-bulle');
    el.texte = el.root.querySelector('.m-texte');
    el.menu = el.root.querySelector('.m-menu');
    el.boutonMenu = el.root.querySelector('[data-action="menu"]');
    el.boutonMasquer = el.root.querySelector('[data-action="masquer"]');
    el.avatar = el.root.querySelector('.m-avatar');
    el.img = el.root.querySelector('.m-visage');
    el.brasG = el.root.querySelector('.m-bras-g');
    el.brasD = el.root.querySelector('.m-bras-d');
    [['g', el.brasG, PIVOT_G], ['d', el.brasD, PIVOT_D]].forEach(function (c) {
      c[1].querySelector('.m-bras-ouvert').src = DOSSIER_IMAGES + 'bras-' + c[0] + '-ouvert.png';
      c[1].querySelector('.m-bras-plie').src = DOSSIER_IMAGES + 'bras-' + c[0] + '-plie.png';
      c[1].style.setProperty('--pivot', c[2].x + '% ' + c[2].y + '%');
    });
    el.root.querySelector('.m-lueur').src = DOSSIER_IMAGES + 'lueur.png';
    el.bouche = el.root.querySelector('.m-bouche');
    el.boucheOuverte = el.root.querySelector('.m-b-ouverte');
    el.boucheCavite = el.root.querySelector('.m-b-cavite');
    el.boucheContour = el.root.querySelector('.m-b-contour');
    el.boucheClip = el.root.querySelector('.m-b-clip');
    el.boucheLangue = el.root.querySelector('.m-b-langue');
    el.boucheRonde = el.root.querySelector('.m-b-rond');
    el.boucheMachoire = el.root.querySelector('.m-b-machoire');
    el.boucheMachoireClip = el.root.querySelector('.m-b-machoire-clip');
    el.boucheImage = el.root.querySelector('.m-b-image');
    el.bouche.style.visibility = 'hidden';
    el.annonce = el.root.querySelector('.m-sr');
    el.boutonVoix = el.root.querySelector('[data-action="voix"]');
    el.menuTitre = el.root.querySelector('.m-menu-titre');
    el.menuTitre.textContent = 'Réglages de ' + NOM;
    el.root.querySelector('.m-menu legend').textContent = NOM + ' parle…';
    el.aideNiveau = el.root.querySelector('#m-aide-niveau');
    el.etatVoix = el.root.querySelector('#m-etat-voix');
    el.etatPause = el.root.querySelector('.m-etat-pause');
    el.textePause = el.root.querySelector('.m-texte-pause');
    el.boutonReafficher = el.root.querySelector('[data-action="reafficher"]');
    el.plus = el.root.querySelector('.m-plus');
    el.curseur = el.root.querySelector('.m-curseur');
    el.boutonClippy = el.root.querySelector('[data-action="clippy"]');
    el.actionsPerso = el.root.querySelector('.m-actions-perso');
    el.onglet = el.root.querySelector('.m-onglet');
    el.pastille = el.root.querySelector('.m-pastille');
    el.root.querySelector('.m-onglet-img').src = DOSSIER_IMAGES + 'coucou.png';
    el.root.querySelector('.m-onglet-nom').textContent = NOM;
    majOnglet();
    majMenu();

    brancherEvenements();
    document.body.appendChild(el.root);

    changerExpression(r.endormie ? 'endormi' : 'neutre');
    majEtat();
    const p = maison();
    el.root.classList.add('glisse');
    placer(p.x, p.y);
    requestAnimationFrame(function () { el.root.classList.remove('glisse'); });
    prechargerImages();
    demarrerClignement();
    relancerClippy();

    // Messages arrivés avant que la mascotte soit prête
    attente.splice(0).forEach(function (m) { parler(m[0], m[1]); });
  }

  /* ---------- Clignement des yeux (au repos) ---------- */
  function demarrerClignement() {
    setInterval(function () {
      if (imageCourante !== 'neutre' || !el.bulle.hidden || r.endormie || animationsReduites.matches) return;
      changerExpression('endormi', true); // yeux fermés, les bras ne bougent pas
      setTimeout(function () {
        if (imageCourante === 'endormi' && !r.endormie) changerExpression('neutre', true);
      }, 170);
    }, 4500);
  }

  /* ---------- Événements ---------- */
  function brancherEvenements() {
    // Boutons de la bulle
    el.root.addEventListener('click', function (e) {
      const bouton = e.target.closest('[data-action]');
      if (!bouton) return;
      switch (bouton.dataset.action) {
        case 'merci': cacherBulle(); break;
        case 'perso': {
          const a = actionsCourantes[Number(bouton.dataset.index)];
          cacherBulle();
          if (a && typeof a.faire === 'function') a.faire();
          break;
        }
        case 'reduire': reduire(); break;
        case 'clippy': changerClippy(!r.clippy); break;
        case 'masquer':
          if (idCourant && r.masques.indexOf(idCourant) === -1) r.masques.push(idCourant);
          sauver();
          cacherBulle();
          break;
        case 'menu':
          if (el.menu.hidden) ouvrirMenu(); else { fermerMenu(true); programmerFermeture(); }
          break;
        case 'fermer-menu':
          fermerMenu(true);
          programmerFermeture();
          break;
        case 'reprendre':
          r.silenceJusqua = 0;
          sauver();
          majEtat();
          majMenu();
          annoncer('Je reprends : je peux de nouveau t\u2019aider.');
          break;
        case 'voix':
          if (r.voix) desactiverVoix(); else activerVoix();
          break;
        case 'taire': taire(10); break;
        case 'endormir': endormir(); break;
        case 'replacer':
          r.position = null;
          sauver();
          cacherBulle();
          allerMaison();
          break;
        case 'reafficher':
          r.masques = [];
          sauver();
          parler('Tous mes conseils sont de nouveau actifs.', { force: true, image: 'satisfait' });
          break;
      }
    });

    // Niveau de bavardage (curseur Discrète ↔ Bavarde)
    el.curseur.addEventListener('input', function () {
      r.niveau = Number(el.curseur.value);
      sauver();
      majMenu();
    });
    el.curseur.addEventListener('change', function () {
      annoncer(traduire('Je parle ' + NOM_NIVEAU[r.niveau] + '.') + ' ' + traduire(AIDE_NIVEAU[r.niveau]));
    });

    // Onglet de la mascotte réduite : la rappelle
    el.onglet.addEventListener('click', deplier);

    // La bulle reste ouverte quand on la survole ou qu'on l'utilise au clavier
    el.root.addEventListener('pointerenter', function () { survol = true; });
    el.root.addEventListener('pointerleave', function () { survol = false; });
    el.root.addEventListener('focusin', function () { survol = true; });
    el.root.addEventListener('focusout', function (e) {
      if (!el.root.contains(e.relatedTarget)) survol = false;
    });

    // Glisser-déposer + clic sur le personnage
    let glisse = null;
    let aBouge = false;
    el.avatar.addEventListener('pointerdown', function (e) {
      if (e.button !== 0) return;
      glisse = { dx: e.clientX - el.root.offsetLeft, dy: e.clientY - el.root.offsetTop,
                 sx: e.clientX, sy: e.clientY };
      aBouge = false;
      el.avatar.setPointerCapture(e.pointerId);
    });
    el.avatar.addEventListener('pointermove', function (e) {
      if (!glisse) return;
      if (!aBouge && Math.hypot(e.clientX - glisse.sx, e.clientY - glisse.sy) < 6) return;
      if (!aBouge) { aBouge = true; el.root.classList.add('glisse'); }
      placer(e.clientX - glisse.dx, e.clientY - glisse.dy);
    });
    function finGlisse() {
      if (glisse && aBouge) {
        el.root.classList.remove('glisse');
        r.position = { x: el.root.offsetLeft, y: el.root.offsetTop };
        ailleurs = false;
        sauver();
      }
      glisse = null;
    }
    el.avatar.addEventListener('pointerup', finGlisse);
    el.avatar.addEventListener('pointercancel', finGlisse);
    el.avatar.addEventListener('click', function () {
      if (aBouge) { aBouge = false; return; }
      if (r.endormie) reveiller();
      else if (!el.bulle.hidden) cacherBulle();
      else aideSurDemande();
    });

    // Clavier
    document.addEventListener('keydown', function (e) {
      if (e.altKey && e.shiftKey && e.code === 'KeyP') {
        e.preventDefault();
        if (r.endormie) reveiller(); else endormir();
      } else if (e.altKey && e.shiftKey && e.code === 'KeyM') {
        e.preventDefault();
        if (r.reduite) deplier(); else reduire();
      } else if (e.key === 'Escape' && !el.menu.hidden) {
        fermerMenu(true);
        programmerFermeture();
      } else if (e.key === 'Escape' && !el.bulle.hidden) {
        cacherBulle();
      }
    });

    // Si la page bouge, elle revient dans son coin
    window.addEventListener('scroll', function () { if (ailleurs) allerMaison(); }, { passive: true });
    window.addEventListener('resize', function () {
      const p = ailleurs ? { x: el.root.offsetLeft, y: el.root.offsetTop } : maison();
      placer(p.x, p.y);
    });
  }

  /* ---------- Accès public ---------- */
  window.Mascotte = {
    nom: NOM,
    parler: parler,
    endormir: endormir,
    reveiller: reveiller,
    taire: taire,
    reduire: function () { if (el.root) reduire(); },
    // Rappelle la mascotte quel que soit son état (réduite, endormie, en silence)
    rappeler: function () {
      if (!el.root) return;
      r.silenceJusqua = 0;
      if (r.reduite || r.endormie) deplier();
      else aideSurDemande();
    },
    ouvrirReglages: function () {
      if (!el.root) return;
      if (r.reduite || r.endormie) { r.reduite = false; r.endormie = false; sauver(); majEtat(); }
      el.texte.textContent = '';
      afficherActions([]);
      ouvrirMenu();
    },
    clippy: function (actif) { if (el.root) changerClippy(actif === undefined ? !r.clippy : !!actif); },
    estOccupee: function () { return !!el.bulle && !el.bulle.hidden; },
    changerExpression: changerExpression,
    // Choisir une pose des bras : Mascotte.poser('joie'). Voir la liste POSES.
    poser: function (nom) { if (el.root && POSES[nom]) poser(nom); },
    poses: Object.keys(POSES),
    allerVers: function (element) { return el.root ? allerVers(element) : false; },
    allerMaison: function () { if (el.root) allerMaison(); },
    reglages: function () { return Object.assign({}, r); },
    // Pour tester une bouche sans voix : Mascotte.testerBouche('coucou', 0.8)
    testerBouche: function (expression, ouverture) {
      if (!el.root) return;
      if (expression) changerExpression(expression);
      bouche.cible = Math.max(0, Math.min(1, ouverture === undefined ? 1 : ouverture));
      lancerBouche();
    },
    bouches: BOUCHES,
    reinitialiser: function () {
      try { localStorage.removeItem(CLE); } catch (e) { /* rien */ }
      r = Object.assign({}, DEFAUT);
    }
  };

  if (document.body) construire();
  else document.addEventListener('DOMContentLoaded', construire);
})();
