/* =========================================================
 *  VOIX DE LA MASCOTTE — Piper TTS dans le navigateur (gratuit, sans serveur)
 *
 *  Ce module est chargé SEULEMENT quand l'utilisateur active la voix.
 *  1. Piper fabrique la voix à partir du texte (dans le navigateur).
 *  2. On applique les réglages audio de la mascotte.
 *  3. On mesure le volume en direct pour faire bouger la bouche.
 * ========================================================= */

// Bibliothèque Piper (peut être remplacée pour les tests)
const BIBLIOTHEQUE = window.MASCOTTE_PIPER_LIB ||
 'https://cdn.jsdelivr.net/npm/@realtimex/piper-tts-web@1.1.1/+esm';

let tts = null;
let contexte = null;
let lectureEnCours = null;
let jeton = 0;

/* ---------- Le son ne peut démarrer qu'après un clic ou une touche ---------- */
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

/* ---------- Téléchargement de la voix française (une seule fois) ---------- */
const preparations = new Map();   // voixId → promesse
const progressions = new Map();   // voixId → fonctions à prévenir

export function preparer(voixId, progression) {
  if (!progressions.has(voixId)) progressions.set(voixId, []);
  if (progression) progressions.get(voixId).push(progression);
  creerContexte();
  if (contexte.state === 'suspended') contexte.resume().catch(function () {});
  if (preparations.has(voixId)) return preparations.get(voixId);

  const prevenir = function (part) { (progressions.get(voixId) || []).forEach(function (f) { f(part); }); };
  const promesse = (async function () {
    tts = tts || await import(BIBLIOTHEQUE);
    const dejaLa = await tts.stored();
    if (dejaLa.indexOf(voixId) === -1) {
      await tts.download(voixId, function (p) {
        prevenir(p.total ? p.loaded / p.total : 0);
      });
    }
    prevenir(1);
    progressions.set(voixId, []);
  })();

  preparations.set(voixId, promesse);
  // En cas d'échec, on pourra réessayer plus tard
  promesse.catch(function () { preparations.delete(voixId); progressions.set(voixId, []); });
  return promesse;
}

/* ---------- Nettoyage du texte avant lecture ---------- */
function nettoyer(texte) {
  return String(texte)
    .replace(/[«»"*_#]/g, ' ')
    .replace(/\p{Extended_Pictographic}/gu, '')
    .replace(/\s+/g, ' ')
    .trim()
    .slice(0, 400);
}

/* ---------- Arrêter la voix ---------- */
export function arreter() {
  jeton += 1;
  if (lectureEnCours) lectureEnCours();
  lectureEnCours = null;
}

/* =========================================================
 *  dire(texte, reglages, rappels)
 *    reglages : { voix, vitesse, robot, frequenceRobot }
 *    rappels  : { debut(), bouche(niveau 0..1), fin() }
 * ========================================================= */
export async function dire(texte, reglages, rappels) {
  arreter();
  const monJeton = jeton;
  const propre = nettoyer(texte);
  if (!propre) return;

  await preparer(reglages.voix);
  if (monJeton !== jeton) return;

  // 1. Piper fabrique la voix (fichier WAV)
  const wav = await tts.predict({ text: propre, voiceId: reglages.voix });
  if (monJeton !== jeton) return;
  const son = await contexte.decodeAudioData(await wav.arrayBuffer());
  if (monJeton !== jeton) return;

  // Pas encore de clic sur la page : le navigateur refuse le son, on reste muet
  if (contexte.state !== 'running') {
    try { await contexte.resume(); } catch (e) { /* refusé */ }
    if (contexte.state !== 'running') return;
  }

  // 2. Chaîne d'effets : voix plus aiguë + effet robot
  const source = contexte.createBufferSource();
  source.buffer = son;
  source.playbackRate.value = reglages.vitesse;         // plus aigu et plus rapide

  const filtre = contexte.createBiquadFilter();          // voix "petite" : moins de graves
  filtre.type = 'highpass';
  filtre.frequency.value = 160;

  const robot = contexte.createGain();                   // modulation = effet robot
  robot.gain.value = 1 - reglages.robot;
  const oscillateur = contexte.createOscillator();
  oscillateur.frequency.value = reglages.frequenceRobot;
  const profondeur = contexte.createGain();
  profondeur.gain.value = reglages.robot;
  oscillateur.connect(profondeur);
  profondeur.connect(robot.gain);

  const analyseur = contexte.createAnalyser();           // 3. mesure du volume
  analyseur.fftSize = 512;

  source.connect(filtre);
  filtre.connect(robot);
  robot.connect(analyseur);
  analyseur.connect(contexte.destination);

  // 3. La bouche suit le volume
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
      if (rappels && rappels.fin) rappels.fin();
      if (lectureEnCours === terminer) lectureEnCours = null;
      resolve();
    }
    lectureEnCours = terminer;
    source.onended = terminer;
    oscillateur.start();
    source.start();
    if (rappels && rappels.debut) rappels.debut();
    suivreBouche();
  });
}
