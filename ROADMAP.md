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
- [x] PC-10 : Données et images
- [x] PC-11 : Régions et équilibrage
- [x] PC-12 : Fiche Pokémon
- [x] PC-13 : Équipe de 6
- [x] PC-14 : Types et efficacités
- [x] PC-15 : Combat seulement à l'écran
- [x] PC-16 : Rôle des taps
- [x] PC-17 : Choix d'un starter
- [x] PC-18 : Le DPS ne sert plus qu'aux taps
- [x] PC-19 : Évolutions
- [x] PC-20 : Interface de style jeu sur console portable (inspiration entre la 4ème et la 6ème génération de pokémon)
- [x] PC-21 : Boîtes moins claires
- [x] PC-22 : Animations du combat
- [ ] PC-23 : Essais sur téléphone et retouches

## Décisions validées

- **Dépendances :** aucune nouvelle dépendance d'exécution. Node 22 exécute directement le script de données en TypeScript.
- **Sprites :** stockés en local au format WebP, tous mis en cache à l'installation.
- **Sauvegarde :** `localStorage`, avec des compteurs par Pokémon.
- **Équipe :** jusqu'à 6 Pokémon, choisis avant chaque run (« Relancer » compris), à partir de la dernière équipe. Seule l'équipe attaque, et les doublons la renforcent. Chaque espèce capturée ajoute 1 % au DPS de l'équipe. Pendant un run, l'équipe ne change pas, sauf une nouvelle espèce, capturée ou obtenue par évolution, qui prend une place libre.
- **Échec de capture :** le Pokémon fuit, mais le joueur gagne quand même les Pokédollars.
- **Balls :** Poké Ball gratuite et illimitée, Super Ball et Hyper Ball payantes.
- **Apparitions :** environ 50 % des rencontres sont réservées aux Pokémon manquants, tant qu'il en reste. À partir de PC-7, ce biais s'applique dans le biome.
- **Biomes :** Kanto est découpé en 7 biomes. Les 8 autres régions en ont 6 chacune, dans le même ordre, sans la Mer. Une zone est un biome d'une région.
- **Légendaires :** répartis dans les biomes selon leur thème, sans biome dédié.
- **Runs :** 10 Pokémon dont un boss final, sans défaite possible. Les légendaires n'apparaissent qu'en boss, avec 25 % de chance dans leur biome, même déjà capturés.
- **Déblocage :** calculé depuis la collection, sans changer le format de la sauvegarde.
- **Taps :** seuls les taps infligent des dégâts : sans taper, l'adversaire ne perd aucun PV. Un tap inflige 1 + une part du DPS de l'équipe contre l'adversaire : les types comptent donc. Cette part vaut 25 %, et chaque amélioration au clic ajoute 1 point. Le DPS de l'équipe ne sert qu'à renforcer les taps, et s'affiche comme sa « puissance ». À 1 tap/s, un run va environ 3 fois moins vite qu'à 3 taps/s. Il faut au moins un Pokémon dans l'équipe. `npm run simulate` donne les durées.
- **Combat :** l'adversaire ne prend des dégâts que des taps, donc seulement sur l'écran de combat. Ailleurs, le combat reste en l'état et reprend au retour. Le délai entre deux combats et l'apparition du bilan continuent sur les autres vues. Une capture n'a donc jamais lieu pendant que l'écran d'équipe est ouvert.
- **Starter :** une nouvelle partie commence par le choix de Bulbizarre, Salamèche ou Carapuce, capturé comme un autre Pokémon. Le choix s'affiche tant que rien n'est capturé, sans champ dans la sauvegarde.
- **Évolutions :** depuis la fiche, une évolution dépense 3 exemplaires normaux de la forme de base et donne un exemplaire normal de l'évolution, capturée comme un autre Pokémon. La forme de base garde toujours un exemplaire, et les shiny ne sont jamais dépensés. L'évolution n'est possible que si la zone de la forme évoluée est ouverte. Pour une branche (Évoli), le joueur choisit. La sauvegarde ne change pas.
- **Interface :** boîtes gris chaud clair à bordure épaisse sur fond sombre, façon menu de console portable, sans pixel art : les illustrations officielles restent les sprites. Boutons un peu plus clairs que leur boîte. Police Fredoka (SIL OFL 1.1), stockée en local.

**Hors MVP :** gains hors ligne, sons.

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

## PC-10 : Données et images

**Dépend de :** PC-9

**Objectif :** disposer des 1 025 Pokémon, de leurs descriptions et d'images légères. Le jeu reste limité à Kanto.

**À faire**
- Générer les 1 025 Pokémon, avec leur région et leur biome.
- Télécharger les informations de la future fiche : catégorie, types, taille, poids, description.
- Convertir les images en WebP, à leur taille d'origine.

**Décisions**
- La région vient de la génération. Après Kanto, chaque région a 6 biomes : les mêmes thèmes, avec la Mer fusionnée dans les Rivages.
- Après Kanto, le biome vient du type principal, car les habitats manquent après le n° 386. La table manuelle corrige la répartition : au moins 8 espèces et au plus 3 légendaires par biome.
- Les informations de la fiche vont dans `public/data/details.json`, ignoré par git comme les sprites : le dépôt est public et ces textes appartiennent à Nintendo / The Pokémon Company.
- La conversion des images demande ImageMagick (commande `magick`).

**Critères d'acceptation**
- Les 1 025 Pokémon ont un nom français, une description, un sprite normal et un shiny. Une donnée manquante fait échouer le script.
- Chaque Pokémon appartient à un biome, et la répartition de Kanto ne change pas.
- Le cache hors ligne est plus léger qu'avec les 302 images PNG (43 Mo).
- Une sauvegarde existante reste valide.
- `npm test` et `npm run build` passent.

## PC-11 : Régions et équilibrage

**Dépend de :** PC-10

**Objectif :** jouer les 1 025 Pokémon, région par région.

**À faire**
- Ajouter un sélecteur de région au menu-monde, à la place du titre, et au Pokédex.
- Étendre le déblocage en chaîne : le premier biome d'une région s'ouvre quand 60 % du dernier biome de la précédente est capturé.
- Régler les difficultés après Kanto, avec une hausse régulière de 110 à 600 comme point de départ.
- Quand un biome a plusieurs légendaires, tirer d'abord un manquant. La chance de 25 % ne change pas.
- Ajouter 5 % du DPS de l'équipe à chaque tap, pour que les taps comptent encore en fin de partie.

**Décisions**
- Le menu-monde et le Pokédex affichent la même région : la plus avancée au chargement, puis la dernière consultée. Elle ne change jamais toute seule.
- Les régions verrouillées sont consultables.
- Le Pokédex affiche la progression de la région et le total.

**Critères d'acceptation**
- Les 1 025 Pokémon sont accessibles.
- Une sauvegarde commencée avec 151 Pokémon reste valide, sans changement de format.
- À 3 taps/s, une simulation donne environ 30 h pour les non-légendaires.
- Le menu-monde et le Pokédex restent fluides et lisibles sur téléphone.
- `npm test` et `npm run build` passent.

## PC-12 : Fiche Pokémon

**Dépend de :** PC-11

**Objectif :** consulter le détail d'un Pokémon capturé.

**À faire**
- Ouvrir la fiche en touchant un Pokémon capturé du Pokédex. Les manquants ne sont pas cliquables.
- Afficher l'image (normale ou shiny si possédé), le numéro, le nom, la catégorie, les types, la taille, le poids et la description.
- Afficher la région, le biome, le statut légendaire, les exemplaires, l'apport au DPS et la chance de capture par Ball.

**Critères d'acceptation**
- Le bouton retour ramène à la grille, à la même position.
- La fiche fonctionne hors ligne. Sans `details.json`, elle s'affiche sans la description et sans planter.
- `npm test` et `npm run build` passent.

## PC-13 : Équipe de 6

**Dépend de :** PC-12

**Objectif :** préparer une équipe de 6 Pokémon avant de lancer un run.

**À faire**
- Créer l'écran de préparation : choisir jusqu'à 6 Pokémon capturés, et retrouver la dernière équipe.
- Calculer le DPS avec l'équipe choisie.
- Sauvegarder l'équipe, en convertissant les sauvegardes existantes.
- Refaire l'équilibrage par simulation.

**À trancher**
- Rôle des Pokémon hors de l'équipe. Aujourd'hui, toute la collection fait le DPS (environ 1 000 pour 931 espèces) : 6 Pokémon seuls n'en feraient qu'une petite part. Piste : l'équipe fait l'essentiel des dégâts, et la collection donne un bonus.
- Relance d'un run : garder la même équipe sans repasser par la préparation, ou non.
- Équipe modifiable pendant un run, ou non.

**Critères d'acceptation**
- Une sauvegarde existante garde sa progression et peut lancer un run.
- Un run peut être lancé avec moins de 6 Pokémon, même sans aucun au début du jeu.
- `npm test` et `npm run build` passent.

## PC-14 : Types et efficacités

**Dépend de :** PC-13

**Objectif :** tenir compte des types de l'équipe et du Pokémon affronté dans les dégâts.

**À faire**
- Ajouter les types de chaque Pokémon à `src/data/pokemon.json` : ils ne sont aujourd'hui que dans `details.json`, ignoré par git.
- Ajouter la table des 18 types.
- Calculer les dégâts de chaque membre de l'équipe selon les types du Pokémon affronté.
- Afficher les types et l'efficacité en combat, et aider au choix dans l'écran de préparation.
- Vérifier l'équilibrage par simulation.

**À trancher**
- Cas des immunités : aucun dégât comme dans les jeux, ou dégâts réduits.
- Effet des types sur les taps, ou seulement sur l'équipe.

**Critères d'acceptation**
- Une équipe adaptée au biome est nettement plus rapide, mais aucune équipe ne bloque un run.
- `npm test` et `npm run build` passent.

## PC-15 : Combat seulement à l'écran

**Dépend de :** PC-13

**Objectif :** le Pokémon adverse ne prend des dégâts que lorsque l'écran de combat est affiché.

**À faire**
- Suspendre le DPS de l'équipe sur les autres vues : menu-monde, Pokédex, fiche, équipe.
- Remplacer la décision « Ouvrir le menu-monde, le Pokédex ou une fiche n'arrête pas le combat ».

**À trancher**
- Le délai entre deux combats et l'apparition du bilan : suspendus aussi, ou non.
- Le sort de l'ajout automatique dans l'équipe, qui ne pourra plus avoir lieu pendant que l'écran d'équipe est ouvert.

**Critères d'acceptation**
- Sur toute autre vue que le combat, les PV de l'adversaire ne baissent pas.
- De retour sur le combat, il reprend là où il en était.
- `npm test` et `npm run build` passent.

## PC-16 : Rôle des taps

**Dépend de :** PC-15

**Objectif :** rendre les taps indispensables. Aujourd'hui, l'équipe fait presque tous les dégâts et le jeu se joue tout seul.

**Constat**
- Un tap vaut le niveau d'amélioration + 5 % du DPS de l'équipe. À 3 taps/s, les taps font environ 15 % du DPS de l'équipe : ne pas taper ralentit à peine un run.

**À faire**
- Revoir le partage des dégâts entre les taps et l'équipe.
- Adapter l'affichage si la formule change (barre du haut, boutique).
- Refaire l'équilibrage par simulation, sans changer la durée totale visée à 3 taps/s.

**À trancher**
- Mécanisme : une plus grande part du DPS de l'équipe par tap, une équipe qui ne frappe que si le joueur a tapé récemment, une équipe plus faible et des taps plus forts, ou un mélange.
- Rôle de l'amélioration des dégâts au clic dans la nouvelle formule.
- Écart visé entre jouer à 3 taps/s et ne pas taper.

**Critères d'acceptation**
- À 3 taps/s, un run va nettement plus vite que sans taper, selon l'écart choisi.
- Sans taper, un run reste possible.
- Une sauvegarde existante reste valide.
- `npm test` et `npm run build` passent.

## PC-17 : Choix d'un starter

**Dépend de :** PC-16

**Objectif :** commencer la partie avec un Pokémon, pour ne jamais lancer de run avec une équipe vide.

**À faire**
- Au début d'une nouvelle partie, faire choisir un starter avant le menu-monde.
- Ajouter le starter à la collection et à l'équipe.
- Traiter les sauvegardes existantes dont la collection est vide.
- Adapter `npm run simulate`, qui tape aujourd'hui jusqu'à la première capture.

**À trancher**
- Starters proposés : les trois de Kanto, ceux des neuf régions, ou une autre liste.
- Statut du starter : capturé comme un autre, donc compté dans le Pokédex et pour le déblocage de son biome, ou non.
- Mémoriser le choix : déduit d'une collection vide, sans changer le format, ou un champ dédié (sauvegarde en version 3).

**Critères d'acceptation**
- Une nouvelle partie ne peut pas lancer de run sans Pokémon dans l'équipe.
- Une sauvegarde existante avec des Pokémon garde sa progression et n'affiche pas le choix.
- `npm test` et `npm run build` passent.

## PC-18 : Le DPS ne sert plus qu'aux taps

**Dépend de :** PC-17

**Objectif :** sans taper, l'adversaire ne prend plus aucun dégât. Le DPS de l'équipe ne sert plus qu'à renforcer les taps.

**Constat**
- L'équipe inflige son DPS en continu sur l'écran de combat. Un run se termine donc sans taper, environ 3 fois moins vite qu'à 3 taps/s.

**À faire**
- Supprimer les dégâts passifs de l'équipe.
- Garder le DPS de l'équipe contre l'adversaire, types compris, comme base des taps.
- Refaire l'équilibrage par simulation, sans changer la durée totale à 3 taps/s. Supprimer seulement les dégâts passifs la fait passer d'environ 35 h à 49,5 h.
- Adapter `npm run simulate`, dont la mesure sans taper n'a plus de sens.
- Mettre à jour les décisions « Taps » et « Combat ».

**À trancher**
- Formule : garder « 1 + part × DPS » et augmenter la puissance de l'équipe, ou augmenter la part.
- Affichage : garder « DPS » (barre du haut, combat, écran d'équipe), ou afficher des dégâts par tap.
- Mesure de la simulation qui remplace « sans taper », par exemple 1 tap/s.

**Critères d'acceptation**
- Sans taper, les PV de l'adversaire ne baissent jamais.
- À 3 taps/s, la durée totale reste proche de la référence.
- Une sauvegarde existante reste valide.
- `npm test` et `npm run build` passent.

## PC-19 : Évolutions

**Dépend de :** PC-18

**Objectif :** faire évoluer les Pokémon capturés.

**À faire**
- Ajouter à `src/data/pokemon.json` l'espèce dont chaque Pokémon évolue (`evolvesFrom`), tirée de `evolves_from_species` dans `pokemon-species`, que le script télécharge déjà.
- Permettre de faire évoluer un Pokémon capturé quand la condition est remplie, depuis la fiche ou l'écran d'équipe.
- Enregistrer l'évolution dans la collection et le Pokédex.
- Afficher la condition d'évolution et son avancement.
- Vérifier l'équilibrage par simulation.

**À trancher**
- Condition d'évolution : un nombre d'exemplaires de l'espèce de base, de l'expérience gagnée en équipe, ou de l'expérience gagnée par les taps.
- Effet : l'évolution coûte des exemplaires de la forme de base et donne un exemplaire de l'évolution, ou elle remplace la forme de base.
- Statut de l'espèce évoluée : comptée comme capturée dans le Pokédex et pour le déblocage, ou non.
- Évolutions d'une autre région (Phyllali, Pichu…) : possibles dès le départ, ou seulement une fois la région débloquée.
- Branches (Évoli) : le joueur choisit, ou non.
- Sort des shiny à l'évolution.

**Critères d'acceptation**
- Chaque espèce qui évolue connaît son ancêtre. Une donnée invalide fait échouer le script.
- Les Pokémon sans évolution ne sont pas concernés.
- Une sauvegarde existante reste valide.
- `npm test` et `npm run build` passent.

## PC-20 : Interface de style jeu sur console portable

**Dépend de :** PC-18

**Objectif :** donner au jeu une interface de jeu vidéo, inspirée des RPG de collection sur console portable, sans reprendre de graphismes officiels.

**Constat**
- L'interface actuelle ressemble à une application web : textes simples, boutons plats.

**À faire**
- Choisir une police libre de droits, stockée en local et mise en cache par la PWA.
- Encadrer les panneaux (barre du haut, combat, boutique, bilan, écran d'équipe) dans des boîtes à bordure épaisse, façon boîte de dialogue.
- Donner aux barres de PV un style de jeu, avec un changement de couleur selon les PV restants.
- Harmoniser la palette des couleurs, badges de types compris.
- Garder la lisibilité en mode portrait sur téléphone et les zones de toucher actuelles.

**À trancher**
- Police : laquelle, et sa licence. Une nouvelle police est un fichier, pas une dépendance npm.
- Portée : tous les écrans dans ce ticket, ou d'abord le combat.
- Animations (entrée du Pokémon, K.-O.) : dans ce ticket ou à part.

**Critères d'acceptation**
- Aucun graphisme ni aucune police tirés d'un jeu existant.
- Tous les écrans restent utilisables sur téléphone en mode portrait.
- Le jeu fonctionne hors ligne avec la nouvelle police.
- `npm run build` passe.

## PC-21 : Boîtes moins claires

**Dépend de :** PC-20

**Objectif :** des boîtes moins éblouissantes, qui restent bien distinctes du fond sombre.

**Constat**
- Les boîtes crème très clair (`#f8f4e6`) et les boutons blancs purs tranchent trop sur le fond bleu nuit : l'interface paraît trop claire et trop vive.

**À faire**
- Choisir une teinte de boîte plus douce, moins lumineuse et moins saturée, qui garde un net contraste avec le fond.
- Ajuster en conséquence les couleurs liées : lignes intérieures, boutons, sélection, équipe, piste des barres.
- Revérifier le contraste des textes dans les boîtes (texte, texte atténué, argent, efficacités) et des badges de types.
- Mettre à jour la décision « Interface » si la description des boîtes change.

**À trancher**
- Teinte : gris-bleu clair, beige plus soutenu ou gris chaud. Le choix se fait sur des captures d'écran.
- Le fond : le garder tel quel, ou l'assombrir un peu pour conserver l'écart.
- Les boutons : plus clairs que la boîte, ou de la même teinte avec un relief plus marqué.

**Critères d'acceptation**
- Les changements restent dans les variables de `:root`, sauf exception justifiée.
- Les textes des boîtes ont un contraste d'au moins 4,5:1, et les boîtes d'au moins 3:1 avec le fond.
- Les badges de types restent lisibles, avec les mêmes règles de texte blanc ou foncé.
- Tous les écrans restent lisibles sur téléphone en mode portrait.
- `npm run build` passe.

## PC-22 : Animations du combat

**Dépend de :** PC-21

**Objectif :** rendre le combat plus vivant, sans changer les règles ni le rythme.

**Constat**
- L'entrée est un fondu de 200 ms avec agrandissement. Le K.-O. est le même fondu de 400 ms, que le Pokémon soit capturé ou non.
- La barre de PV change de taille d'un coup.
- `prefers-reduced-motion` n'est pris en compte nulle part.

**À faire**
- Entrée : l'adversaire glisse depuis le côté. Le boss a une entrée plus marquée.
- Shiny : un scintillement en CSS à l'entrée, sans image.
- Fin de combat : le sprite rétrécit jusqu'à disparaître en cas de capture, et sort par le côté en cas de fuite.
- PV : la barre descend par une transition courte, mais ne s'anime pas quand elle se remplit au début d'un combat.
- Mouvement réduit : avec `prefers-reduced-motion`, garder de simples fondus, sans déplacement.

**Décisions**
- API Web Animations dans `battle-screen.ts` pour le sprite, comme aujourd'hui. Transition CSS pour la barre de PV.
- Les taps comptent pendant l'entrée, pour ne pas changer le rythme ni les durées de `npm run simulate`.
- `NEXT_FIGHT_DELAY_MS` reste à 1 000 ms. La fin de combat tient dans environ 500 ms.

**À trancher**
- Durées et courbes exactes, à régler à l'écran.
- Forme du scintillement shiny, et sa durée : à l'entrée seulement, ou pendant tout le combat.

**Hors périmètre :** Ball qui tremble (graphisme à créer), animations des autres écrans, sons.

**Critères d'acceptation**
- Les taps rapides restent tous comptés, y compris pendant l'entrée et pendant la descente de la barre.
- Un K.-O. ne déclenche qu'une seule fin de combat, et son animation se termine avant le combat suivant ou le bilan.
- Quitter l'écran de combat pendant une animation, puis y revenir, ne laisse pas le sprite caché ou figé.
- Avec `prefers-reduced-motion`, rien ne se déplace.
- `npm run build` passe.

## PC-23 : Essais sur téléphone et retouches

**Dépend de :** PC-22

**Objectif :** vérifier le jeu sur un vrai téléphone Android, et corriger les petits écarts laissés de côté par les tickets précédents.

**Constat**
- PC-7 à PC-22 n'ont pas été essayés sur téléphone : installation, mode hors ligne, fluidité de l'écran d'équipe.
- PC-20 à PC-22 ont été réglés sur des captures de Chromium sans interface : encoche, relief des boutons au toucher, luminosité réelle des boîtes, durées des animations et étoiles du shiny restent à voir sur un vrai écran. Le bilan, « Shiny capturé ! » et la section « Évolution » remplie n'ont pas été vus.
- Contrastes sous 4,5:1 : badges Eau (4,19) et Psy (4,13) en texte foncé, texte blanc du bouton vert (4,33).
- Le jeu affiche « puissance », mais le code parle encore de « DPS » (`teamDps`, `getTeamDps`, `TEAM_DPS_MULTIPLIER`…).
- `npm audit` signale des vulnérabilités dans les dépendances de `vite-plugin-pwa`, qui ne sert qu'au build.
- Les icônes de la PWA et le favicon datent d'avant l'interface de PC-20.

**À faire**
- Installer le build sur téléphone par USB et parcourir tous les écrans, en ligne puis hors ligne. Noter ce qui ne va pas, puis le corriger dans ce ticket si c'est petit, sinon en faire un ticket.
- Vérifier qu'une mise à jour du jeu installé garde la partie.
- Atteindre 4,5:1 sur les badges Eau et Psy et sur le bouton vert, en fonçant leur fond sans changer leur teinte.
- Renommer les identifiants « DPS » en « power », sans changer la sauvegarde ni les règles.

**À trancher**
- Vulnérabilités de `vite-plugin-pwa` : mettre à jour la dépendance, ou les accepter, puisqu'elles ne touchent que le build.
- Icônes et favicon : les refaire dans le style de PC-20, ou les garder.
- Découper ce ticket si les essais sur téléphone font apparaître beaucoup de corrections.

**Hors périmètre :** formes spéciales (formes d'Alola, Méga-évolutions…), Ball qui tremble à la capture, animations des autres écrans, sons.

**Critères d'acceptation**
- Le jeu s'installe depuis `http://localhost:4173` par USB, démarre hors ligne et affiche tous les sprites.
- Une mise à jour installée garde l'argent, la collection et l'équipe.
- Les combats, l'écran d'équipe et les animations restent fluides sur le téléphone.
- Les badges Eau et Psy et le bouton vert atteignent 4,5:1.
- Plus aucun identifiant ne parle de « DPS », et `npm test` passe.
- `npm run build` passe.
