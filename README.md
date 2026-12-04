# Défi CESI — Mascotte d'interface

## 1. Présentation du concept

Dans le cadre de la 20ᵉ édition de la Nuit de l'Info, notre équipe a développé une mascotte d'interface originale, intégrée directement à notre application.

Notre objectif est de faire revivre le concept des anciennes mascottes d'assistance, tout en proposant une expérience plus moderne, intelligente et respectueuse de l'utilisateur.

Notre mascotte n'est pas un simple élément décoratif : elle observe le contexte de navigation, identifie certaines situations et intervient lorsqu'une aide peut être utile.

Elle possède différentes expressions et réactions visuelles qui lui permettent de communiquer avec l'utilisateur sans rendre l'expérience dépendante du son.

L'application est entièrement disponible en français.

## 2. Fonctionnement et réactions contextuelles

La mascotte utilise des détecteurs contextuels pour adapter ses interventions à l'activité réelle de l'utilisateur.

Voici les principales situations à tester :

| Situation | Déclencheur | Réaction de la mascotte |
|---|---|---|
| Première visite | Premier accès à l'application | Accueil et présentation de son rôle |
| Erreur de saisie | Champ obligatoire vide ou information invalide | Expression adaptée et indication pour corriger l'erreur |
| Blocage utilisateur | Plusieurs clics infructueux | Intervention pour proposer une aide |
| Inactivité | Absence d'interaction pendant environ 30 secondes | Réaction visuelle pour attirer doucement l'attention |
| Réussite | Réalisation d'une action importante | Expression positive et félicitations |

## 3. Une assistance réellement utile

La mascotte intervient pour faciliter la navigation et accompagner l'utilisateur dans les différentes fonctionnalités de l'application.

Ses interventions peuvent notamment :
- Expliquer une erreur de saisie et indiquer comment la corriger.
- Orienter l'utilisateur vers une fonctionnalité.
- Donner des indications adaptées à l'étape actuelle.
- Signaler la réussite d'une action.
- Proposer de l'aide lorsqu'un blocage est détecté.

Les interventions sont déclenchées en fonction du contexte et non de manière aléatoire.

## 4. Contrôle et personnalisation

L'utilisateur conserve le contrôle de son compagnon grâce à plusieurs réglages :

- **Réduire :** masquer la mascotte tout en conservant la possibilité de la rappeler.
- **Mode silencieux :** désactiver les interventions vocales.
- **Fréquence d'intervention :** ajuster son comportement entre discret et bavard.
- **Réactivation :** rappeler la mascotte à tout moment.
- **Mémorisation :** conserver les préférences de l'utilisateur après le rechargement de la page grâce à `localStorage`.

Un éventuel mode « Clippy » permet également de découvrir une mascotte volontairement plus insistante.

## 5. Accessibilité et expérience utilisateur

Une attention particulière est portée à l'accessibilité et au confort d'utilisation :

- Navigation et commandes accessibles au clavier.
- Messages compréhensibles sans activation du son.
- Expressions visuelles permettant de comprendre les réactions.
- Respect de la préférence `prefers-reduced-motion` pour limiter les animations.
- Possibilité de désactiver les interventions vocales.

La voix constitue une fonctionnalité complémentaire et non une condition nécessaire à l'utilisation de la mascotte.

## 6. Technologies utilisées

- HTML5 : structure de l'application.
- CSS3 : interface, animations et expressions visuelles.
- JavaScript : gestion des interactions et détection du contexte.
- LocalStorage : mémorisation des préférences.
- Piper TTS : génération vocale locale dans le navigateur, lorsque la voix est activée.

## 7. Scénario de démonstration pour le jury

Pour tester rapidement les fonctionnalités du défi CESI :

1. **Découverte :** ouvrir l'application et observer l'accueil de la mascotte.
2. **Aide contextuelle :** réaliser une tâche principale et observer ses interventions.
3. **Gestion des erreurs :** provoquer volontairement une erreur de saisie ou plusieurs clics infructueux.
4. **Inactivité :** ne plus interagir avec l'application pendant environ 30 secondes.
5. **Personnalisation :** réduire la mascotte, désactiver sa voix et modifier sa fréquence d'intervention.
6. **Persistance :** recharger la page et vérifier que les préférences sont conservées.
7. **Rappel :** réactiver la mascotte et poursuivre la navigation.

 
---

**Notre philosophie :** une bonne mascotte ne doit pas chercher à attirer constamment l'attention. Elle doit comprendre quand intervenir, apporter une aide pertinente et savoir rester discrète lorsque l'utilisateur n'en a pas besoin.
