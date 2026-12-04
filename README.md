# Projet intégrateur — Inscriptions, équipes et Rafig

Site d'inscription des étudiants, de formation des équipes de 3 et d'attribution des sujets
du projet intégrateur, avec **Rafig**, notre mascotte d'interface.
HTML, CSS et JavaScript uniquement : aucune installation, aucun serveur de données.

- **Application en ligne :** https://VOTRE-COMPTE.github.io/VOTRE-DEPOT/  ← à remplacer
- **Dépôt :** https://github.com/VOTRE-COMPTE/VOTRE-DEPOT  ← à remplacer

---

## Défi CESI — Mascotte

### Le concept

**Rafig est une ampoule avec un casque de support.** Elle « s'allume » (son filament brille)
quand elle a une vraie idée à te donner, et sinon elle reste éteinte dans son coin.
Elle connaît l'état du site (champs remplis, équipes pleines, sujets libres) et propose des
**raccourcis en un clic** plutôt que de longs discours. Elle reste lisible sans le son :
chaque message est écrit, et la voix est désactivée par défaut.

### Scénario de test (environ 1 minute)

La page d'accueil contient un encadré **« Tester Rafig en 1 minute »** qui reprend ces étapes.

| # | Situation | Comment la déclencher | Ce que fait Rafig |
|---|---|---|---|
| 1 | **Arrivée sur une page clé** | Ouvrir le site, puis faire défiler jusqu'à *Inscription*, *Équipes* ou *Projet* | Il se présente une fois, puis présente chaque section à la 1re visite (sans couper un message en cours) |
| 2 | **Réussite d'une action** | Remplir le formulaire d'inscription et valider | Il félicite et propose **« Choisir mon équipe »**. Ce bouton sélectionne l'étudiant, défile jusqu'aux équipes et propose **« Rejoindre Équipe X »** (l'équipe à compléter en priorité) |
| 3 | **Erreur de saisie** | Taper `nom@gmial.com` dans l'e-mail puis changer de champ, **ou** valider le formulaire vide | Il marche jusqu'au champ, explique le problème et propose **« Corriger en nom@gmail.com »** (correction en un clic). Formulaire vide : il liste ce qui manque et place le curseur sur le premier champ |
| 4 | **Blocage** | Section *Équipes* : cliquer 3 fois sur « Rejoindre » sans avoir choisi son nom | Il explique pourquoi le bouton est bloqué |
| 5 | **Inactivité** (30 s) | Ne plus toucher à rien pendant 30 s (bouton **« Tester avec 5 s »** sur l'accueil pour aller plus vite) | Il dit ce qu'il reste à faire **dans la section affichée**, avec un raccourci : « Il reste : E-mail, Filière » → *Aller à « E-mail »* ; « Équipe Corail a 3 places » → *Rejoindre* ; etc. |

**Aide réellement utile :** correction de l'e-mail en un clic, enchaînement inscription → équipe → sujet
en deux clics, détection des doublons (« Voir son inscription »), et avertissement quand une équipe
choisit un sujet alors qu'il lui manque des membres.

### Régler ou couper la mascotte

- **Ouvrir les réglages :** bouton « Réglages » dans la bulle, ou bouton **« Ouvrir ses réglages »** sur l'accueil.
- **Niveau d'intrusion :** curseur **Discrète ↔ Normale ↔ Bavarde**
  (Discrète = seulement les erreurs importantes).
- **Réduire :** bouton « Réduire » (bulle ou réglages), ou <kbd>Alt</kbd>+<kbd>Maj</kbd>+<kbd>M</kbd>.
  Il ne reste qu'un petit onglet « Rafig ». Une **pastille** compte les conseils reçus pendant ce temps, sans les imposer.
- **Faire taire :** « Silence 10 min », ou « Dormir » (<kbd>Alt</kbd>+<kbd>Maj</kbd>+<kbd>P</kbd>).
- **« Ne plus me dire ça »** masque un conseil précis.
- **Mémorisation :** tous les réglages sont enregistrés dans `localStorage`.
  Rechargez la page : la mascotte reste réduite, endormie ou au niveau choisi.
- **Rappeler :** onglet « Rafig » en bas à droite, ou bouton **« Aide de Rafig »** dans le menu.
- **Bonus « mode Clippy » :** interrupteur **« Mode Clippy »** dans les réglages. Rafig devient
  volontairement insistant : il gigote, ignore le niveau choisi et interrompt toutes les 12 s.
  Comparez avec le réglage sobre. Même en mode Clippy, Réduire, Silence et Dormir restent prioritaires.
- **Tout remettre à zéro** (accueil) : efface les données de démo et les réglages, pour rejouer la 1re visite.

### Accessibilité

- **Au clavier :** <kbd>Tab</kbd> jusqu'à Rafig puis <kbd>Entrée</kbd> ; tous les boutons de la bulle et des réglages
  sont atteignables ; <kbd>Échap</kbd> ferme la bulle ; le curseur se règle avec les flèches ;
  le focus ne se perd jamais (il revient sur Rafig ou sur l'onglet).
- **Sans le son :** tout est écrit, et les messages sont lus par les lecteurs d'écran (`aria-live`).
  La voix française est **désactivée par défaut**.

- **`prefers-reduced-motion` :** plus de marche, de saut, de gigotement ni de défilement doux.

## Langue et voix

L’application et Rafig sont disponibles uniquement en français.
La voix se règle dans le panneau de Rafig. Elle utilise le modèle Piper
`fr_FR-siwis-medium`, avec la voix française du navigateur en secours.


---

## Structure du projet

```
index.html
css/theme.css          couleurs, polices, tailles — LE design commun (verrouillé)
css/components.css     boutons, champs, cartes, badges, tableaux
css/layout.css         mise en page + couleurs de la mascotte accordées au site
js/store.js            données partagées + App.dire() pour faire parler Rafig
js/langues.js          traductions, langue mémorisée et direction d’écriture
js/inscription.js      Personne 1
js/equipes.js          Personne 2
js/projet.js           Personne 3
js/contexte.js         lien site ↔ mascotte : section affichée, aides calculées, raccourcis
mascotte/              Rafig (voir mascotte/README.md)
```

## Mettre en ligne (GitHub Pages, gratuit)

1. Créer un dépôt **public** sur GitHub et y envoyer tous les fichiers (`index.html` à la racine).
2. Sur GitHub : **Settings → Pages → Branch : `main` / `(root)` → Save**.
3. Attendre 1 minute : le site est à l'adresse `https://VOTRE-COMPTE.github.io/VOTRE-DEPOT/`.
4. Remplacer les deux liens en haut de ce README.

La voix de Rafig a besoin d'un vrai serveur web (GitHub Pages convient) et d'Internet.
Elle ne marche pas si on ouvre le fichier par double-clic.

## Travailler à 3 avec le même design

1. **Jamais de couleur, police ou taille « en dur »** : on écrit `var(--blue)`, `var(--fs-3)`…
2. **On réutilise les composants** (`.btn`, `.field`, `.card`, `.badge`). Un nouveau composant va dans `components.css`.
3. **`theme.css` est verrouillé** : une modification se décide à 3.
4. **La mascotte parle avec `App.dire(texte, { type, importance, element, actions })`** : même ton (tutoiement, phrases courtes).
5. **Une branche par personne** (`inscription`, `equipes`, `projet`), Pull Request relue par un autre membre.

```bash
git checkout -b inscription
git add . && git commit -m "Inscription : correction de l'e-mail"
git push origin inscription
```
