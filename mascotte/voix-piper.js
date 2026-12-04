/* =========================================================
 *  VOIX DE LA MASCOTTE — rapide, multilingue (FR · EN · AR), sans serveur
 *
 *  Stratégie « zéro attente » :
 *   1. La mascotte parle TOUT DE SUITE avec la meilleure voix du navigateur
 *      (Web Speech API : 0 Mo à télécharger ; voix « Natural » d'Edge, Google, Apple…).
 *   2. En arrière-plan, et seulement si la connexion le permet, on télécharge
 *      la voix neuronale Piper de la langue utilisée (une seule langue à la fois).
 *   3. Dès qu'elle est prête, les messages suivants utilisent Piper :
 *      synthèse phrase par phrase (la 1re phrase joue pendant que la suivante se prépare),
 *      cache des phrases déjà dites, effet « petite voix robot » et bouche synchronisée.
 *
 *  API (compatible avec l'ancienne) :
 *    utiliserContexte(ctx) · preparer(voixId, progression) · arreter()
 *    dire(texte, reglages, rappels)
 *      reglages : { langue?, voix?, moteur?, vitesse, robot, frequenceRobot }
 *        langue : 'fr' | 'en' | 'ar' (sinon détectée : écriture arabe → 'ar', sinon <html lang>)
 *        voix   : identifiant Piper précis (sinon celui de VOIX_PIPER[langue])
 *        moteur : 'auto' (défaut) | 'navigateur' (jamais de téléchargement) | 'piper'
 *      rappels : { debut(), bouche(niveau 0..1), fin() }
 *    prechargerVoix(langue)  → lance le téléchargement Piper (ex. bouton « voix HD »)
 *    etatVoix(langue)        → 'absente' | 'telechargement' | 'prete'
 * ========================================================= */

// Bibliothèque Piper (peut être remplacée pour les tests)
const BIBLIOTHEQUE = globalThis.MASCOTTE_PIPER_LIB ||
  'https://cdn.jsdelivr.net/npm/@realtimex/piper-tts-web@1.1.1/+esm';

// Une voix Piper par langue (modèles « medium » : environ 63 Mo chacun, téléchargés à la demande)
export const VOIX_PIPER = {
  fr: 'fr_FR-siwis-medium',
  en: 'en_US-hfc_female-medium',
  ar: 'ar_JO-kareem-medium'
};

// Codes de langue pour la voix du navigateur
const LANG_NAVIGATEUR = { fr: 'fr-FR', en: 'en-US', ar: 'ar-SA' };

let tts = null;
let contexte = null;
let lectureEnCours = null;
let jeton = 0;

/* =========================================================
 *  1. CONTEXTE AUDIO (le son ne démarre qu'après un clic ou une touche)
 * ========================================================= */
function ecouterReveil() {
  const reveiller = function () { if (contexte && contexte.state === 'suspended') contexte.resume(); };
  document.addEventListener('pointerdown', reveiller, true);
  document.addEventListener('keydown', reveiller, true);
}

// Contexte audio créé par mascotte.js pendant le clic sur « Active ta voix »
export function utiliserContexte(ctx) {
  if (ctx && !contexte) {
    contexte = ctx;
    ecouterReveil();
  }
}

function creerContexte() {
  if (contexte) return contexte;
  const Ctx = window.AudioContext || window.webkitAudioContext;
  contexte = new Ctx();
  ecouterReveil();
  return contexte;
}

/* =========================================================
 *  2. LANGUE ET TEXTE
 * ========================================================= */
export function detecterLangue(texte) {
  if (/[؀-ۿݐ-ݿࢠ-ࣿ]/.test(texte)) return 'ar';
  const page = (document.documentElement.lang || 'fr').slice(0, 2).toLowerCase();
  return VOIX_PIPER[page] ? page : 'fr';
}

export function nettoyer(texte) {
  return String(texte)
    .replace(/[«»"*_#]/g, ' ')
    .replace(/\p{Extended_Pictographic}/gu, '')
    .replace(/\s+/g, ' ')
    .trim()
    .slice(0, 400);
}

// Découpe en phrases (ponctuation latine et arabe), en regroupant les morceaux trop courts
export function decouper(texte) {
  // On coupe seulement après une ponctuation suivie d'un espace (pas dans « gmail.com » ni « 3.5 »)
  const brutes = texte.split(/(?<=[.!?…؟])\s+/);
  const phrases = [];
  brutes.forEach(function (p) {
    const t = p.trim();
    if (!t) return;
    if (phrases.length && (t.length < 25 || phrases[phrases.length - 1].length < 25)) {
      phrases[phrases.length - 1] += ' ' + t;
    } else {
      phrases.push(t);
    }
  });
  return phrases;
}

/* =========================================================
 *  3. VOIX DU NAVIGATEUR (instantanée, 0 Mo)
 * ========================================================= */
let voixNavigateur = [];

function chargerVoixNavigateur() {
  if (!('speechSynthesis' in window)) return Promise.resolve([]);
  voixNavigateur = speechSynthesis.getVoices();
  if (voixNavigateur.length) return Promise.resolve(voixNavigateur);
  // Chrome charge la liste de façon asynchrone
  return new Promise(function (resolve) {
    const fini = function () { voixNavigateur = speechSynthesis.getVoices(); resolve(voixNavigateur); };
    speechSynthesis.addEventListener('voiceschanged', fini, { once: true });
    setTimeout(fini, 800);
  });
}

// Classe les voix : les voix neuronales (« Natural », « Online », « Neural », Google…) passent devant
export function meilleureVoix(voix, langue) {
  const prefixe = langue.toLowerCase();
  const candidates = voix.filter(function (v) { return v.lang && v.lang.toLowerCase().replace('_', '-').indexOf(prefixe) === 0; });
  const note = function (v) {
    const n = (v.name || '').toLowerCase();
    let s = 0;
    if (/natural|neural|online/.test(n)) s += 50;      // Edge / Windows : voix neuronales
    if (/premium|enhanced|siri/.test(n)) s += 40;       // macOS / iOS
    if (/google/.test(n)) s += 30;                      // Chrome
    if (v.lang.toLowerCase().replace('_', '-') === LANG_NAVIGATEUR[langue].toLowerCase()) s += 5;
    if (v.localService) s += 2;                         // fonctionne hors ligne
    if (/compact|espeak/.test(n)) s -= 30;              // voix robotiques
    return s;
  };
  return candidates.sort(function (a, b) { return note(b) - note(a); })[0] || null;
}

async function direNavigateur(texte, langue, reglages, rappels, monJeton) {
  if (!('speechSynthesis' in window)) return false;
  const voix = meilleureVoix(await chargerVoixNavigateur(), langue);
  if (monJeton !== jeton) return true;
  if (!voix) return false;                               // aucune voix pour cette langue

  return new Promise(function (resolve) {
    const phrase = new SpeechSynthesisUtterance(texte);
    phrase.voice = voix;
    phrase.lang = voix.lang;
    phrase.rate = Math.min(1.4, Math.max(0.8, reglages.vitesse || 1.05));
    phrase.pitch = 1.25;                                  // petite voix de mascotte

    // Pas d'accès au son : la bouche suit les mots (onboundary) + une oscillation douce
    let animation = 0, ouverture = 0, t0 = 0;
    function bouger(t) {
      if (!t0) t0 = t;
      ouverture *= 0.88;
      const base = 0.25 + 0.2 * Math.abs(Math.sin((t - t0) / 90));
      if (rappels && rappels.bouche) rappels.bouche(Math.min(1, base + ouverture));
      animation = requestAnimationFrame(bouger);
    }
    phrase.onboundary = function () { ouverture = 0.6; };

    let fini = false;
    function terminer() {
      if (fini) return;
      fini = true;
      cancelAnimationFrame(animation);
      if (rappels && rappels.bouche) rappels.bouche(0);
      if (rappels && rappels.fin) rappels.fin();
      if (lectureEnCours === terminer) lectureEnCours = null;
      resolve(true);
    }
    phrase.onstart = function () {
      if (rappels && rappels.debut) rappels.debut();
      animation = requestAnimationFrame(bouger);
    };
    phrase.onend = terminer;
    phrase.onerror = terminer;
    lectureEnCours = function () { speechSynthesis.cancel(); terminer(); };

    speechSynthesis.cancel();
    speechSynthesis.speak(phrase);
  });
}

/* =========================================================
 *  4. VOIX PIPER (neuronale) : téléchargement en arrière-plan, une fois
 * ========================================================= */
const preparations = new Map();   // voixId → promesse
const progressions = new Map();   // voixId → fonctions à prévenir
const pretes = new Set();         // voixId prêtes à parler

// Connexion lente ou « économie de données » : pas de téléchargement automatique
function connexionCorrecte() {
  const c = navigator.connection;
  if (!c) return true;
  return !c.saveData && !/(^|-)2g$/.test(c.effectiveType || '');
}

export function preparer(voixId, progression) {
  if (!progressions.has(voixId)) progressions.set(voixId, []);
  if (progression) progressions.get(voixId).push(progression);
  creerContexte();
  if (contexte.state === 'suspended') contexte.resume().catch(function () {});
  if (preparations.has(voixId)) return preparations.get(voixId);

  const prevenir = function (part) { (progressions.get(voixId) || []).forEach(function (f) { f(part); }); };
  const promesse = (async function () {
    tts = tts || await import(BIBLIOTHEQUE);
    // Demande au navigateur de garder le modèle en cache (pas d'effacement automatique)
    if (navigator.storage && navigator.storage.persist) navigator.storage.persist().catch(function () {});
    const dejaLa = await tts.stored();
    if (dejaLa.indexOf(voixId) === -1) {
      await tts.download(voixId, function (p) {
        prevenir(p.total ? p.loaded / p.total : 0);
      });
    }
    // Préchauffage : la 1re vraie phrase n'attend pas l'initialisation du modèle
    await tts.predict({ text: '.', voiceId: voixId }).catch(function () {});
    pretes.add(voixId);
    prevenir(1);
    progressions.set(voixId, []);
  })();

  preparations.set(voixId, promesse);
  // En cas d'échec, on pourra réessayer plus tard
  promesse.catch(function () { preparations.delete(voixId); progressions.set(voixId, []); });
  return promesse;
}

// Téléchargement discret quand le navigateur est au repos
function preparerEnFond(voixId) {
  if (preparations.has(voixId) || !connexionCorrecte()) return;
  const lancer = function () { preparer(voixId).catch(function () { /* on garde la voix du navigateur */ }); };
  if ('requestIdleCallback' in window) requestIdleCallback(lancer, { timeout: 4000 });
  else setTimeout(lancer, 1500);
}

export function prechargerVoix(langue) {
  return preparer(VOIX_PIPER[langue] || VOIX_PIPER.fr);
}

export function etatVoix(langue) {
  const id = VOIX_PIPER[langue] || langue;
  if (pretes.has(id)) return 'prete';
  return preparations.has(id) ? 'telechargement' : 'absente';
}

// Cache des phrases déjà synthétisées (la mascotte répète souvent les mêmes messages)
const cacheAudio = new Map();
const CACHE_MAX = 40;

async function synthetiser(phrase, voixId) {
  const cle = voixId + '|' + phrase;
  if (cacheAudio.has(cle)) {
    const b = cacheAudio.get(cle);
    cacheAudio.delete(cle); cacheAudio.set(cle, b);      // remis en tête (LRU)
    return b;
  }
  const wav = await tts.predict({ text: phrase, voiceId: voixId });
  const son = await contexte.decodeAudioData(await wav.arrayBuffer());
  cacheAudio.set(cle, son);
  if (cacheAudio.size > CACHE_MAX) cacheAudio.delete(cacheAudio.keys().next().value);
  return son;
}

// Joue un morceau avec l'effet « petite voix robot » ; la bouche suit le volume réel
function jouer(son, reglages, rappels) {
  const source = contexte.createBufferSource();
  source.buffer = son;
  source.playbackRate.value = reglages.vitesse || 1;    // plus aigu et plus rapide

  const filtre = contexte.createBiquadFilter();         // voix « petite » : moins de graves
  filtre.type = 'highpass';
  filtre.frequency.value = 160;

  const dosage = reglages.robot || 0;
  const robot = contexte.createGain();                  // modulation = effet robot
  robot.gain.value = 1 - dosage;
  const oscillateur = contexte.createOscillator();
  oscillateur.frequency.value = reglages.frequenceRobot || 30;
  const profondeur = contexte.createGain();
  profondeur.gain.value = dosage;
  oscillateur.connect(profondeur);
  profondeur.connect(robot.gain);

  const analyseur = contexte.createAnalyser();          // mesure du volume
  analyseur.fftSize = 512;

  source.connect(filtre);
  filtre.connect(robot);
  robot.connect(analyseur);
  analyseur.connect(contexte.destination);

  const echantillons = new Float32Array(analyseur.fftSize);
  let animation = 0;
  function suivreBouche() {
    analyseur.getFloatTimeDomainData(echantillons);
    let somme = 0;
    for (let i = 0; i < echantillons.length; i++) somme += echantillons[i] * echantillons[i];
    const volume = Math.sqrt(somme / echantillons.length);   // environ 0 à 0,3
    if (rappels && rappels.bouche) rappels.bouche(Math.min(1, volume * 5));
    animation = requestAnimationFrame(suivreBouche);
  }

  return new Promise(function (resolve) {
    let fini = false;
    function terminer() {
      if (fini) return;
      fini = true;
      cancelAnimationFrame(animation);
      try { source.stop(); } catch (e) { /* déjà arrêté */ }
      try { oscillateur.stop(); } catch (e) { /* déjà arrêté */ }
      [source, filtre, robot, oscillateur, profondeur, analyseur].forEach(function (n) {
        try { n.disconnect(); } catch (e) { /* déjà déconnecté */ }
      });
      if (rappels && rappels.bouche) rappels.bouche(0);
      resolve();
    }
    lectureEnCours = terminer;
    source.onended = terminer;
    oscillateur.start();
    source.start();
    suivreBouche();
  });
}

async function direPiper(texte, voixId, reglages, rappels, monJeton) {
  await preparer(voixId);
  if (monJeton !== jeton) return;

  if (contexte.state !== 'running') {
    try { await contexte.resume(); } catch (e) { /* refusé */ }
    if (contexte.state !== 'running') return;           // pas encore de clic : on reste muet
  }

  const phrases = decouper(texte);
  let suivante = synthetiser(phrases[0], voixId);
  let commence = false;
  for (let i = 0; i < phrases.length; i++) {
    const son = await suivante;
    if (monJeton !== jeton) return;
    // On prépare la phrase suivante PENDANT que celle-ci est jouée
    if (i + 1 < phrases.length) suivante = synthetiser(phrases[i + 1], voixId);
    if (!commence) { commence = true; if (rappels && rappels.debut) rappels.debut(); }
    await jouer(son, reglages, rappels);
    if (monJeton !== jeton) return;
  }
  lectureEnCours = null;
  if (rappels && rappels.fin) rappels.fin();
}

/* =========================================================
 *  5. API PRINCIPALE
 * ========================================================= */
export function arreter() {
  jeton += 1;
  if (lectureEnCours) lectureEnCours();
  lectureEnCours = null;
  if ('speechSynthesis' in window) speechSynthesis.cancel();
}

export async function dire(texte, reglages, rappels) {
  arreter();
  const monJeton = jeton;
  const propre = nettoyer(texte);
  if (!propre) return;

  reglages = reglages || {};
  const langue = reglages.langue || detecterLangue(propre);
  const voixId = reglages.voix || VOIX_PIPER[langue] || VOIX_PIPER.fr;
  const moteur = reglages.moteur || 'auto';

  // Piper déjà prêt (ou explicitement demandé) : meilleure qualité
  if (moteur === 'piper' || (moteur === 'auto' && pretes.has(voixId))) {
    try { return await direPiper(propre, voixId, reglages, rappels, monJeton); }
    catch (e) { if (monJeton !== jeton) return; /* sinon : voix du navigateur */ }
  }

  // Sinon : on parle tout de suite avec le navigateur, et Piper se télécharge en fond
  if (moteur === 'auto') preparerEnFond(voixId);
  const aParle = await direNavigateur(propre, langue, reglages, rappels, monJeton);

  // Aucune voix du navigateur pour cette langue (fréquent pour l'arabe) : on attend Piper
  if (!aParle && moteur !== 'navigateur' && monJeton === jeton) {
    try { await direPiper(propre, voixId, reglages, rappels, monJeton); } catch (e) { /* reste muet : le texte est affiché */ }
  }
}
