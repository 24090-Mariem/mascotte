/* Configuration de la langue française de l'application. */
(function () {
  'use strict';

  document.documentElement.lang = 'fr';
  document.documentElement.dir = 'ltr';

  window.Langues = {
    courante: function () { return 'fr'; },
    voix: function () { return 'fr-FR'; },
    traduire: function (texte) { return String(texte); }
  };
})();
