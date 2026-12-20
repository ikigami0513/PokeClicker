# Roadmap

Un ticket par conversation, dans l'ordre. Le workflow est décrit dans [CLAUDE.md](CLAUDE.md).

## Suivi

- [x] PC-1 : Types et données
- [x] PC-2 : Logique de jeu et sauvegarde
- [x] PC-3 : Écran de combat
- [x] PC-4 : Capture et boutique
- [x] PC-5 : Pokédex
- [x] PC-6 : Finitions PWA
- [ ] PC-7 : Passage à 1 025 Pokémon

## Décisions validées

- **Dépendances :** aucune nouvelle dépendance d'exécution. Node 22 exécute directement le script de données en TypeScript.
- **Sprites :** stockés en local, tous mis en cache à l'installation.
- **Sauvegarde :** `localStorage`, avec des compteurs par Pokémon.
- **Équipe :** tous les Pokémon capturés contribuent au DPS, et les doublons le renforcent. Pas d'écran de gestion d'équipe.
- **Échec de capture :** le Pokémon fuit, mais le joueur gagne quand même les Pokédollars.
- **Balls :** Poké Ball gratuite et illimitée, Super Ball et Hyper Ball payantes.
- **Apparitions :** environ 50 % des rencontres sont réservées aux Pokémon manquants, tant qu'il en reste.

**Hors MVP :** évolutions, types et faiblesses, zones, gains hors ligne, sons.

---

## PC-1 : Types et données

**Objectif :** disposer de données Pokémon locales et typées, générées par un script.

**À faire**
- Définir le type d'un Pokémon : identifiant, nom français, statistiques utiles aux PV et au DPS, `capture_rate`.
- Définir les types de la sauvegarde : argent, améliorations, Balls, collection (normaux et shiny).
- Créer le script qui récupère les données depuis PokéAPI et écrit un JSON compact.
- Télécharger les sprites normaux et shiny.
- Ajouter la commande `npm run data`, avec 151 Pokémon par défaut et une limite en paramètre.

**À trancher**
- Versionner les sprites, ou les ignorer dans git et les régénérer. Le dépôt sera public et ces images appartiennent à Nintendo / The Pokémon Company.
- Vérifier les types du script avec `tsc`, ce qui demande `@types/node` en dépendance de développement, ou s'en passer.

**Critères d'acceptation**
- `npm run data` génère 151 entrées, avec noms français et sprites.
- Une autre limite fonctionne sans modifier le code.
- Le script limite les requêtes simultanées et ne retélécharge pas les sprites déjà présents.
- Une erreur réseau fait échouer le script clairement, sans écrire de JSON incomplet.
- `npm run build` passe.

## PC-2 : Logique de jeu et sauvegarde

**Dépend de :** PC-1

**Objectif :** écrire les règles du jeu, indépendamment de l'interface.

**À faire**
- Écrire les formules : PV, dégâts par clic, DPS de l'équipe, chance de capture, gains, coût des améliorations.
- Choisir le prochain Pokémon sauvage, avec le biais vers les manquants et une chance de shiny.
- Charger et sauvegarder l'état, avec un numéro de version.

**À trancher**
- Valeurs de départ de l'équilibrage, dont la chance de shiny.
- Chance minimale de capture : certains légendaires ont un `capture_rate` de 3 sur 255.

**Critères d'acceptation**
- Les règles du jeu n'accèdent pas au DOM.
- Les constantes d'équilibrage sont regroupées au même endroit.
- Une sauvegarde absente ou illisible démarre une nouvelle partie sans planter.
- `npm run build` passe.

## PC-3 : Écran de combat

**Dépend de :** PC-2

**Objectif :** obtenir le premier build jouable.

**À faire**
- Supprimer la démo Vite : `counter.ts`, le contenu de `main.ts` et les assets inutilisés.
- Passer `index.html` en `lang="fr"` avec le bon titre.
- Afficher le sprite, le nom français et la barre de PV.
- Gérer le tap, avec animation du sprite et dégâts flottants.
- Appliquer le DPS passif et enchaîner sur un nouveau Pokémon quand les PV tombent à 0.
- Brancher la sauvegarde automatique.

Le DPS reste à 0 jusqu'aux premières captures, ajoutées en PC-4.

**Critères d'acceptation**
- Les taps rapides, y compris à plusieurs doigts, sont tous comptés, sans zoom ni sélection.
- Un Pokémon vaincu ne déclenche qu'une seule fin de combat.
- Le DPS dépend du temps écoulé, pas du nombre d'images par seconde.
- Revenir sur l'onglet après une pause ne donne pas de gains hors ligne.
- L'affichage tient sans défilement sur un téléphone en portrait.
- `npm run build` passe.

## PC-4 : Capture et boutique

**Dépend de :** PC-3

**Objectif :** compléter la boucle de jeu : vaincre, capturer, s'améliorer.

**À faire**
- Tenter la capture quand les PV tombent à 0 et afficher le résultat.
- Ajouter les Pokédollars gagnés, que la capture réussisse ou non.
- Permettre de choisir la Ball utilisée.
- Créer la boutique : amélioration des dégâts au clic, Super Ball et Hyper Ball.

**À trancher**
- Comportement quand la Ball choisie est épuisée. Proposition : revenir à la Poké Ball.

**Critères d'acceptation**
- Une capture augmente le compteur du Pokémon et le DPS.
- Un achat est impossible sans l'argent nécessaire, et l'argent ne devient jamais négatif.
- Une Super Ball ou une Hyper Ball est consommée à chaque tentative, même ratée.
- Argent, Balls, améliorations et captures sont conservés après rechargement.
- `npm run build` passe.

## PC-5 : Pokédex

**Dépend de :** PC-4

**Objectif :** suivre l'avancement de la collection.

**À faire**
- Afficher une grille de tous les Pokémon, avec une silhouette pour les manquants.
- Afficher le nombre d'exemplaires et signaler les shiny obtenus.
- Afficher la progression globale.
- Ajouter la navigation entre combat, boutique et Pokédex.

**À trancher**
- Continuer ou suspendre le combat pendant la consultation du Pokédex.

**Critères d'acceptation**
- Les compteurs correspondent à la sauvegarde et se mettent à jour après une capture.
- Les sprites se chargent au défilement, pas tous à l'ouverture.
- `npm run build` passe.

## PC-6 : Finitions PWA

**Dépend de :** PC-5

**Objectif :** installer le jeu sur téléphone et y jouer hors ligne.

**À faire**
- Créer les icônes `pwa-192x192.png` et `pwa-512x512.png`, déclarées dans le manifest mais absentes.
- Mettre en cache tous les sprites à l'installation.
- Gérer les zones sûres de l'écran (encoche, barre de navigation).
- Ajuster l'équilibrage selon les essais.

**Décision**
- Pas d'hébergement : le jeu s'installe en local sur Android, par USB (`npm run build`, `npm run preview`, `adb reverse tcp:4173 tcp:4173`, puis `http://localhost:4173` dans Chrome).

**Critères d'acceptation**
- Le jeu s'installe sur un téléphone Android depuis `http://localhost:4173`, par USB.
- Après une première visite, il démarre hors ligne et affiche tous les sprites.
- Un sprite indisponible hors ligne ne bloque pas la partie.
- `npm run build` passe.

## PC-7 : Passage à 1 025 Pokémon

**Dépend de :** PC-6

**Objectif :** proposer la collection complète.

**À faire**
- Relancer le script avec une limite de 1 025.
- Traiter les noms ou sprites manquants dans PokéAPI.
- Réduire les images : environ 271 Mo, trop pour tout mettre en cache à l'installation.
- Contrôler le poids du build et la fluidité du Pokédex.
- Revoir l'équilibrage pour une collection plus longue.

**Critères d'acceptation**
- Les 1 025 Pokémon ont un nom français et un sprite normal. Les shiny absents ont une solution de repli.
- Une sauvegarde commencée avec 151 Pokémon reste valide.
- Le Pokédex défile sans saccade sur téléphone.
- `npm run build` passe.
