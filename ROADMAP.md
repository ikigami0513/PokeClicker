# Roadmap

Un ticket par conversation, dans l'ordre. Le workflow est décrit dans [CLAUDE.md](CLAUDE.md).

## Suivi

- [x] PC-1 : Types et données
- [x] PC-2 : Logique de jeu et sauvegarde
- [x] PC-3 : Écran de combat
- [x] PC-4 : Capture et boutique
- [x] PC-5 : Pokédex
- [x] PC-6 : Finitions PWA
- [x] PC-7 : Biomes
- [x] PC-8 : Runs
- [x] PC-9 : Menu-monde, déblocage et équilibrage
- [ ] PC-10 : 1 025 Pokémon et régions

## Décisions validées

- **Dépendances :** aucune nouvelle dépendance d'exécution. Node 22 exécute directement le script de données en TypeScript.
- **Sprites :** stockés en local, tous mis en cache à l'installation.
- **Sauvegarde :** `localStorage`, avec des compteurs par Pokémon.
- **Équipe :** tous les Pokémon capturés contribuent au DPS, et les doublons le renforcent. Pas d'écran de gestion d'équipe.
- **Échec de capture :** le Pokémon fuit, mais le joueur gagne quand même les Pokédollars.
- **Balls :** Poké Ball gratuite et illimitée, Super Ball et Hyper Ball payantes.
- **Apparitions :** environ 50 % des rencontres sont réservées aux Pokémon manquants, tant qu'il en reste. À partir de PC-7, ce biais s'applique dans le biome.
- **Biomes :** Kanto est découpé en 7 biomes. Les autres régions arrivent avec PC-10.
- **Légendaires :** répartis dans les biomes selon leur thème, sans biome dédié.
- **Runs :** 10 Pokémon dont un boss final, sans défaite possible. Les légendaires n'apparaissent qu'en boss, avec 25 % de chance dans leur biome, même déjà capturés.
- **Déblocage :** calculé depuis la collection, sans changer le format de la sauvegarde.

**Hors MVP :** évolutions, types et faiblesses, gains hors ligne, sons.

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

## PC-7 : Biomes

**Dépend de :** PC-6

**Objectif :** répartir les 151 Pokémon dans des biomes de difficulté croissante.

| Ordre | Biome | Habitats PokéAPI | Espèces | Légendaire ou fabuleux | Difficulté |
|---|---|---|---|---|---|
| 1 | Prairie | `grassland` | 35 | – | 2 |
| 2 | Forêt | `forest` | 22 | Mew | 15 |
| 3 | Rivages | `waters-edge` | 19 | – | 30 |
| 4 | Ville | `urban` | 23 | Électhor | 45 |
| 5 | Grottes | `cave`, `rough-terrain` | 17 | Mewtwo | 60 |
| 6 | Montagne | `mountain` | 19 | Sulfura | 80 |
| 7 | Mer | `sea` | 16 | Artikodin | 100 |

**À faire**
- Ajouter le biome et l'indicateur légendaire (fabuleux compris) aux données générées. Le biome vient d'une courte table manuelle, sinon de l'habitat PokéAPI.
- Calculer les PV selon la difficulté du biome, et non plus selon le nombre d'espèces capturées.
- Tirer les Pokémon sauvages dans le biome, avec le biais vers les manquants de ce biome.
- Choisir automatiquement le premier biome incomplet, en attendant le menu-monde. Une fois tout capturé, rester dans le dernier.
- Afficher le nom du biome pendant le combat.
- Calculer le prix des Balls selon la difficulté du biome en cours.

**Critères d'acceptation**
- Chacun des 151 Pokémon appartient à un seul biome, et la répartition correspond au tableau.
- Un Pokémon sans biome fait échouer le script clairement.
- Les 151 Pokémon restent accessibles sans menu-monde.
- Une sauvegarde existante reste valide, sans changement de format.
- `npm test` et `npm run build` passent.

## PC-8 : Runs

**Dépend de :** PC-7

**Objectif :** jouer par runs de 10 Pokémon, terminés par un boss et un bilan.

**À faire**
- Enchaîner 9 Pokémon du biome, puis un boss avec plus de PV et une meilleure récompense.
- Réserver les légendaires au rôle de boss.
- Choisir automatiquement le biome au début du run, en attendant le menu-monde : d'abord les biomes où il manque un non-légendaire, puis ceux où il manque un légendaire.
- Afficher l'avancement du run.
- Afficher un bilan (captures, argent gagné) avec un bouton « Relancer ».
- Arrêter le DPS passif pendant le bilan.

**Décisions**
- Dans un biome avec légendaire, il a 25 % de chance d'être le boss, déjà capturé ou non. Sinon, tous les non-légendaires du biome ont la même probabilité.
- Le boss a 5 fois plus de PV et rapporte 7,5 fois plus.
- Un run interrompu par un rechargement est perdu. Les captures et l'argent sont conservés, car ils sont sauvegardés à chaque K.-O.

**Critères d'acceptation**
- Un run compte exactement 10 Pokémon, dont le boss en dernier.
- Le biome ne change pas pendant un run.
- Le bilan correspond aux gains du run.
- Aucun combat ne démarre tant que le run suivant n'est pas lancé, même pendant la consultation du Pokédex.
- `npm test` et `npm run build` passent.

## PC-9 : Menu-monde, déblocage et équilibrage

**Dépend de :** PC-8

**Objectif :** choisir son biome et débloquer les suivants.

**À faire**
- Créer le menu-monde : liste des biomes avec progression, verrou et condition d'ouverture.
- Ouvrir un biome quand 60 % des espèces du précédent sont capturées, sans compter les légendaires.
- Remplacer le choix automatique du biome par celui du joueur.
- Calculer le prix des Balls selon le biome débloqué le plus avancé, pour qu'il ne baisse pas en revenant en arrière.
- Régler les difficultés, le boss et le seuil de déblocage, avec les runs inclus.

**Décisions**
- Le déblocage se fait en chaîne : un biome reste verrouillé tant que le précédent l'est.
- Le joueur peut quitter un run à tout moment depuis le menu-monde. Les gains sont conservés, l'avancement vers le boss est perdu.
- Au chargement, le jeu s'ouvre toujours sur le menu-monde, sans combat en cours.
- La difficulté de la Montagne passe de 80 à 70. Le boss (PV x5) et le seuil de 60 % ne changent pas.

**Critères d'acceptation**
- Un biome verrouillé ne peut pas être lancé, et sa condition d'ouverture est visible.
- Le déblocage est calculé depuis la collection, sans changer le format de la sauvegarde.
- Une sauvegarde existante retrouve les biomes correspondant à sa collection.
- Le menu-monde tient sur un téléphone en portrait.
- `npm test` et `npm run build` passent.

## PC-10 : 1 025 Pokémon et régions

**Dépend de :** PC-9

**Objectif :** proposer la collection complète, région par région.

**À faire**
- Relancer le script avec une limite de 1 025.
- Ajouter les régions et leurs biomes au menu-monde.
- Déduire le biome du type principal quand l'habitat manque (absent après le n° 386), puis corriger la répartition avec la table manuelle.
- Traiter les noms ou sprites manquants dans PokéAPI.
- Réduire les images : environ 271 Mo, trop pour tout mettre en cache à l'installation.
- Contrôler le poids du build et la fluidité du Pokédex.
- Revoir l'équilibrage pour une collection plus longue.

**Critères d'acceptation**
- Les 1 025 Pokémon ont un nom français et un sprite normal. Les shiny absents ont une solution de repli.
- Chaque Pokémon appartient à un biome, et aucun biome n'est vide ou presque.
- Une sauvegarde commencée avec 151 Pokémon reste valide.
- Le Pokédex défile sans saccade sur téléphone.
- `npm run build` passe.
