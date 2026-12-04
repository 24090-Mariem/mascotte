# Rafig — mascotte d'interface (Nuit de l'Info 2026)

Défi CESI Arras « Faire revenir une mascotte d'antan ».
Une mascotte qui aide au bon moment, sait se taire, parle avec sa propre voix
et reste accessible. HTML, CSS et JavaScript uniquement, sans installation.

## Contenu du dossier

```
mascotte/
├── mascotte.js      la mascotte : bulle, réglages, animations, bouche, voix
├── mascotte.css     styles et animations
├── voix-piper.js    voix de Rafig (chargée seulement si l'utilisateur l'active)
├── detecteurs.js    QUAND la mascotte parle (erreurs, inactivité, clics, 1re visite)
├── images/          les expressions de Rafig (PNG 256 × 256)
├── demo/            pages de test — NE PAS copier dans l'appli finale
│   ├── index.html
│   ├── formulaire.html   démo des détecteurs
│   └── test-bouches.html test de la bouche de chaque expression
└── README.md
```

## Intégrer la mascotte dans l'appli (4 étapes)

### 1. Copier le dossier

Copiez le dossier `mascotte/` dans l'appli. Le dossier `demo/` peut être supprimé.
Les chemins des images et de la voix sont calculés automatiquement :
le dossier peut être placé n'importe où.

### 2. Ajouter 3 lignes dans chaque page HTML

```html
<head>
  ...
  <link rel="stylesheet" href="mascotte/mascotte.css">
</head>
<body data-page="accueil" data-aide-page="Ici, tu peux ...">
  ...
  <!-- À la fin du body, dans CET ordre -->
  <script src="mascotte/mascotte.js" data-nom="Rafig"></script>
  <script src="mascotte/detecteurs.js"></script>
</body>
```

Adaptez `mascotte/...` selon l'emplacement de la page (par exemple `../mascotte/...`).

### 3. Ajouter les aides dans le HTML

| Attribut | Où | Effet |
| --- | --- | --- |
| `data-page="nom"` | `<body>` | Nom de la page |
| `data-aide-page="..."` | `<body>` | Message à la 1re visite de la page |
| `data-aide="..."` | un champ | Aide si l'utilisateur reste bloqué 30 s |
| `data-erreur="..."` | un champ | Message si le champ est mal rempli |
| `aria-disabled="true"` | un bouton bloqué | Bouton désactivé (n'utilisez pas `disabled`) |
| `data-aide-desactive="..."` | un bouton bloqué | Message après 3 clics |

```html
<input name="email" type="email" required
       data-aide="Ton e-mail, par exemple nom@exemple.fr"
       data-erreur="Il manque le @ dans ton e-mail.">

<button aria-disabled="true"
        data-aide-desactive="Remplis d'abord les champs avec *">Valider</button>
```

⚠️ Tout bouton avec `aria-disabled="true"` est bloqué par la mascotte (ses clics sont annulés).
Pour le réactiver : `bouton.setAttribute('aria-disabled', 'false')`.

### 4. Faire parler la mascotte depuis le code de l'appli

```js
// Avec un événement (l'appli n'a pas besoin de connaître la mascotte)
window.dispatchEvent(new CustomEvent('mascotte', {
  detail: { type: 'succes', message: 'Bravo, c’est enregistré !' }  // type : succes, erreur, aide
}));

// Ou directement
Mascotte.parler('Bravo !', { type: 'succes' });
Mascotte.parler('Ce champ pose problème.', { type: 'erreur', importance: 1, element: champ });
```

## Cas particuliers

### Appli à une seule page (React, Vue, Svelte…)

- Mettez le dossier `mascotte/` dans `public/` et ajoutez les balises de l'étape 2
  dans le `index.html` principal.
- À chaque changement de page **sans rechargement**, appelez :
  ```js
  Detecteurs.nouvellePage('profil', 'Ici, tu peux modifier ton profil.');
  ```
- Si l'appli vérifie ses formulaires en JavaScript (`novalidate`, validation maison),
  le détecteur d'erreurs ne voit rien : appelez `Mascotte.parler(..., { type: 'erreur', element: champ })`
  dans votre code de validation.
- Testez la voix **dès le début** : si l'appli a déjà sa propre « import map »
  (`<script type="importmap">`), ajoutez-y la ligne
  `"onnxruntime-web": "https://cdn.jsdelivr.net/npm/onnxruntime-web@1.18.0/+esm"`.

### La voix

- Coupée par défaut : l'utilisateur l'active dans **Réglages → Voix**.
- **Voix française Piper** : modèle `fr_FR-siwis-medium`, téléchargé à la première utilisation.
- **Secours :** si Piper ne peut pas se charger (pas d'Internet), la mascotte utilise la voix
  française du navigateur. Si aucune voix française n'est disponible, elle affiche ses messages sans les lire.
- Elle a besoin d'**Internet** la première fois pour télécharger le modèle vocal.
- Elle ne fonctionne **pas** en ouvrant la page par double-clic : utilisez un serveur
  (GitHub Pages, Live Server de VS Code…).
- Pour la démo devant le jury : activez la voix **avant**, dans les 3 langues, sur l'ordinateur de démo.
- Réglages : blocs `VOIX_PIPER` et `EFFET_VOIX` dans `mascotte.js`.
- Voix générée par un modèle d'IA (Piper) : à mentionner dans la note d'ergonomie.

## Fonctions utiles

| Code | Effet |
| --- | --- |
| `Mascotte.parler(texte, options)` | Fait parler la mascotte (si elle en a le droit) |
| `Mascotte.changerExpression('bravo')` | Change l'image (nom d'un fichier de `images/`) |
| `Mascotte.allerVers(element)` | Marche jusqu'à un élément et le montre |
| `Mascotte.endormir()` / `Mascotte.reveiller()` | Mode sommeil |
| `Mascotte.taire(10)` | Silence pendant 10 minutes |
| `Mascotte.testerBouche('coucou', 0.8)` | Teste la bouche d'une expression |
| `Mascotte.reinitialiser()` | Efface les réglages enregistrés |
| `Detecteurs.nouvellePage(nom, texte)` | Signale un changement de page (applis à une page) |
| `Detecteurs.reinitialiser()` | Efface les pages déjà vues |

Options de `parler()` :
`type` (`accueil`, `erreur`, `aide`, `bouton-bloque`, `succes`),
`importance` (`1` = important, `2` = normal),
`element` (champ ou bouton concerné),
`image` (forcer une expression), `muet` (`true` = sans voix).

## Bras et poses

La mascotte est une **marionnette** : le corps (`images/<expression>.png`) n'a pas de bras,
et chaque bras est une image séparée qui tourne autour de l'épaule.

| Fichier | Rôle |
| --- | --- |
| `bras-g-ouvert.png`, `bras-d-ouvert.png` | bras avec la main ouverte |
| `bras-g-plie.png`, `bras-d-plie.png` | bras plié, poing sur la hanche |
| `lueur.png` | lueur du filament (s'allume quand la mascotte parle) |

Chaque expression prend automatiquement une pose (tableau `POSE_PAR_EXPRESSION`) :

| Expression | Pose | Les bras |
| --- | --- | --- |
| neutre | repos | un bras le long du corps, une main sur la hanche |
| coucou | salut | salue de la main (animé) |
| satisfait | hanches | les deux mains sur les hanches |
| bravo | joie | les deux bras levés, qui s'agitent |
| surpris | surpris | bras écartés |
| inquiet | inquiet | bras serrés le long du corps, qui tremblent |
| pensif | pensif | une main levée, l'autre sur la hanche |
| confus | haussement | haussement d'épaules, paumes ouvertes |
| montre | montrer-g / montrer-d | bras tendu vers le champ concerné |
| endormi | dodo | bras ballants |
| baille | etirement | s'étire, bras levés |

Pendant la parole, les bras accompagnent la voix et le filament s'allume.
Pour imposer une pose : `Mascotte.poser('joie')`. Liste : `Mascotte.poses`.
Pour régler les angles : tableau `POSES` en haut de `mascotte.js`.

## Régler une bouche

Tableau `BOUCHES` en haut de `mascotte.js` (valeurs en % de l'image).
Vérifiez le résultat avec `demo/test-bouches.html`.

## Tester

1. Ouvrir `demo/index.html` avec un serveur.
2. `demo/formulaire.html` : erreur dans l'e-mail, 3 clics sur le bouton bloqué,
   30 s sans bouger (`?rapide` à la fin de l'adresse = 5 s), envoi réussi.
3. `demo/test-bouches.html` : chaque expression, curseur et « fausse voix ».
4. Console (F12) : aucune ligne rouge commençant par `[Mascotte]`.

## Ajouts pour le défi CESI (réduire, curseur, raccourcis, mode Clippy)

| Code | Effet |
| --- | --- |
| `Mascotte.parler(texte, { actions: [{ texte: 'Corriger', faire() {…} }] })` | Ajoute jusqu'à 2 boutons utiles dans la bulle |
| `Mascotte.reduire()` / `Mascotte.rappeler()` | Réduit en petit onglet / rappelle (même endormie ou en silence) |
| `Mascotte.ouvrirReglages()` | Ouvre directement le panneau Réglages |
| `Mascotte.clippy(true)` | Active le mode Clippy (bonus, volontairement insistant) |
| `Mascotte.estOccupee()` | `true` si une bulle est affichée |
| `Detecteurs.aideInactivite = (zone) => ({ texte, actions })` | Aide calculée par l'appli après inactivité |
| `Detecteurs.config.delaiInactivite = 5000` | Délai d'inactivité (30 s par défaut) |

- Le niveau se règle avec un **curseur Discrète ↔ Normale ↔ Bavarde**.
- Si aucun champ n'a le focus, l'aide d'inactivité utilise la zone marquée `data-en-vue` (posée par l'appli).
- Pendant que la mascotte est réduite, les conseils sont comptés sur une pastille au lieu d'être affichés.
- Raccourci clavier : <kbd>Alt</kbd>+<kbd>Maj</kbd>+<kbd>M</kbd> pour réduire / rappeler.
