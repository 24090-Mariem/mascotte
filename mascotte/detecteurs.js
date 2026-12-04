/* =========================================================
 *  DÉTECTEURS — ils décident QUAND la mascotte parle.
 *  Travail de la personne 3.
 *
 *  4 détecteurs :
 *    1. un champ est mal rempli        → la mascotte explique l'erreur
 *    2. l'utilisateur ne bouge plus    → la mascotte propose de l'aide
 *    3. 3 clics sur un bouton bloqué   → la mascotte explique pourquoi
 *    4. première visite d'une page     → la mascotte se présente
 *  + bonus : l'appli peut envoyer un message avec l'événement "mascotte".
 * ========================================================= */
(function () {
  'use strict';

  /* ---------- Réglages faciles à changer ---------- */
  const CONFIG = {
    // 30 s d'inactivité. Ajoute ?rapide à l'adresse pour tester avec 5 s.
    delaiInactivite: location.search.includes('rapide') ? 5000 : 30000,
    clicsMax: 3,          // nombre de clics rapides avant de réagir
    fenetreClics: 1500,   // ... en moins de 1,5 seconde
    presentation:
      "Salut ! Je suis la mascotte. Je t'aide quand tu bloques. " +
      'Clique sur moi pour me régler ou me faire taire.'
  };

  /* ---------- Faire parler la mascotte ----------
   * Si la personne 2 a fini son code, on utilise sa fonction.
   * Sinon, on écrit simplement dans la console.
   */
  function dire(texte, options) {
    options = options || {};
    if (window.Mascotte && typeof window.Mascotte.parler === 'function') {
      return window.Mascotte.parler(texte, options);
    } else if (typeof window.parler === 'function') {
      window.parler(texte, options);
    } else {
      console.log('[Mascotte]', texte, options);
    }
  }

  /* ---------- Petits outils ---------- */
  function lire(cle) {
    try { return JSON.parse(localStorage.getItem(cle)); } catch (e) { return null; }
  }
  function ecrire(cle, valeur) {
    try { localStorage.setItem(cle, JSON.stringify(valeur)); } catch (e) { /* stockage bloqué : tant pis */ }
  }
  function nomDuChamp(champ) {
    if (champ.labels && champ.labels[0]) {
      return champ.labels[0].textContent.replace('*', '').trim();
    }
    return champ.getAttribute('aria-label') || champ.name || 'ce champ';
  }

  /* =========================================================
   * 1. DÉTECTEUR D'ERREURS
   *    Utilise data-erreur="..." sur le champ si présent.
   * ========================================================= */
  function detecteurErreurs() {
    let derniereErreur = 0;

    // Le navigateur envoie "invalid" quand un champ ne respecte pas ses règles
    document.addEventListener('invalid', function (e) {
      const champ = e.target;
      const maintenant = Date.now();
      // Un seul message à la fois (le premier champ en erreur)
      if (maintenant - derniereErreur < 500) return;
      derniereErreur = maintenant;

      const message = champ.dataset.erreur ||
        'Le champ « ' + nomDuChamp(champ) + ' » pose problème : ' + champ.validationMessage;

      dire(message, { type: 'erreur', importance: 1, expression: 'inquiet', element: champ });
    }, true);

    // On vérifie aussi quand l'utilisateur QUITTE un champ déjà rempli
    document.addEventListener('focusout', function (e) {
      const champ = e.target;
      if (!champ.matches || !champ.matches('input, select, textarea')) return;
      if (champ.value !== '') champ.checkValidity(); // déclenche "invalid" si besoin
    }, true);
  }

  /* =========================================================
   * 2. DÉTECTEUR D'INACTIVITÉ
   *    Utilise data-aide="..." sur le champ (ou sur un bloc parent).
   * ========================================================= */
  function detecteurInactivite() {
    let minuteur = null;
    const dejaAides = new Set(); // une seule aide par zone (sauf en mode Clippy)

    function modeClippy() {
      return !!(window.Mascotte && window.Mascotte.reglages && window.Mascotte.reglages().clippy);
    }

    function relancer() {
      clearTimeout(minuteur);
      minuteur = setTimeout(quandInactif, modeClippy() ? Math.min(8000, CONFIG.delaiInactivite) : CONFIG.delaiInactivite);
    }

    function quandInactif() {
      if (document.hidden) { relancer(); return; }
      const actif = document.activeElement;
      // 1. le champ (ou bloc) qui a le focus ; 2. sinon la zone visible à l'écran (data-en-vue)
      const zone = (actif && actif.closest ? actif.closest('[data-aide]') : null) ||
        document.querySelector('[data-aide][data-en-vue]');
      if (!zone) return;
      if (dejaAides.has(zone) && !modeClippy()) return;

      // L'appli peut fournir une aide calculée selon l'état réel (avec un raccourci)
      let aide = null;
      if (typeof window.Detecteurs.aideInactivite === 'function') {
        try { aide = window.Detecteurs.aideInactivite(zone); } catch (e) { aide = null; }
      }
      const texte = (aide && aide.texte) || zone.dataset.aide;
      const affiche = dire(texte, {
        type: 'aide', importance: 2, expression: 'pensif',
        element: zone.matches('input, select, textarea, button') ? zone : null,
        actions: aide && aide.actions, id: 'inactif-' + (zone.id || zone.dataset.page || texte)
      });
      // Une zone n'est « déjà aidée » que si le message a vraiment été affiché
      if (affiche) dejaAides.add(zone);
      if (modeClippy() || (affiche === false && !(window.Mascotte && Mascotte.reglages().reduite))) relancer();
    }

    ['keydown', 'pointerdown', 'input', 'scroll'].forEach(function (ev) {
      document.addEventListener(ev, relancer, { capture: true, passive: true });
    });
    relancer();
  }

  /* =========================================================
   * 3. DÉTECTEUR DE CLICS RÉPÉTÉS
   *    Pour un bouton bloqué, utilisez aria-disabled="true"
   *    (et pas disabled) : certains navigateurs ne signalent
   *    AUCUN clic sur un bouton "disabled".
   *    Message : data-aide-desactive="..." sur le bouton.
   * ========================================================= */
  function detecteurClics() {
    let clics = [];

    document.addEventListener('click', function (e) {
      const bouton = e.target.closest('[aria-disabled="true"]');
      if (!bouton) { clics = []; return; }

      // Le bouton est bloqué : on empêche son action
      e.preventDefault();
      e.stopPropagation();

      const maintenant = Date.now();
      clics = clics.filter(function (c) {
        return c.bouton === bouton && maintenant - c.temps < CONFIG.fenetreClics;
      });
      clics.push({ bouton: bouton, temps: maintenant });

      if (clics.length >= CONFIG.clicsMax) {
        clics = [];
        const message = bouton.dataset.aideDesactive ||
          "Ce bouton n'est pas encore disponible. Vérifie que tous les champs obligatoires sont remplis.";
        dire(message, { type: 'bouton-bloque', importance: 2, expression: 'pensif', element: bouton });
      }
    }, true);
  }

  /* =========================================================
   * 4. DÉTECTEUR DE PREMIÈRE VISITE
   *    Sur <body> : data-page="nom" et data-aide-page="à quoi sert la page"
   * ========================================================= */
  function detecteurPremiereVisite(pageForcee, texteForce) {
    const page = pageForcee || document.body.dataset.page || location.pathname;
    const vues = lire('mascotte-pages-vues') || [];
    if (vues.indexOf(page) !== -1) return; // page déjà vue

    const toutPremier = vues.length === 0;
    vues.push(page);
    ecrire('mascotte-pages-vues', vues);

    const textePage = texteForce !== undefined ? texteForce : (document.body.dataset.aidePage || '');
    const presentation = window.Mascotte && window.Mascotte.nom
      ? CONFIG.presentation.replace('la mascotte', window.Mascotte.nom)
      : CONFIG.presentation;
    const texte = toutPremier
      ? presentation + (textePage ? ' ' + textePage : '')
      : textePage;

    if (texte) {
      setTimeout(function () {
        dire(texte, { type: 'accueil', importance: 1, expression: 'content' });
      }, 1000);
    }
  }

  /* =========================================================
   * BONUS. L'appli peut faire parler la mascotte elle-même :
   *   window.dispatchEvent(new CustomEvent('mascotte', {
   *     detail: { type: 'succes', message: 'Bravo !' }
   *   }));
   * ========================================================= */
  function ecouterAppli() {
    window.addEventListener('mascotte', function (e) {
      const d = e.detail || {};
      if (!d.message) return;
      const expressions = { erreur: 'inquiet', succes: 'content', aide: 'pensif' };
      dire(d.message, {
        type: d.type || 'info',
        importance: d.type === 'erreur' ? 1 : 2,
        expression: expressions[d.type] || 'content'
      });
    });
  }

  /* ---------- Démarrage ---------- */
  function demarrer() {
    detecteurErreurs();
    detecteurInactivite();
    detecteurClics();
    detecteurPremiereVisite();
    ecouterAppli();
  }

  // Accessible depuis la console pour tester
  window.Detecteurs = {
    config: CONFIG,
    // L'appli peut remplacer cette fonction : (zone) => ({ texte, actions }) ou null
    aideInactivite: null,
    // Pour les applis à une seule page (React, Vue…) : à appeler à chaque changement de page.
    //   Detecteurs.nouvellePage('profil', 'Ici, tu peux modifier ton profil.');
    nouvellePage: function (nom, texteAide) {
      if (nom) document.body.dataset.page = nom;
      if (texteAide !== undefined) document.body.dataset.aidePage = texteAide;
      detecteurPremiereVisite(nom, texteAide);
    },
    reinitialiser: function () {
      try { localStorage.removeItem('mascotte-pages-vues'); } catch (e) { /* rien */ }
      console.log('[Mascotte] Pages vues effacées : recharge la page.');
    }
  };

  if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', demarrer);
  } else {
    demarrer();
  }
})();
