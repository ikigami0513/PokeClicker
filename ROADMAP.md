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
- [x] PC-23 : Essais sur téléphone et retouches
- [x] PC-24 : Menu, export et import de la partie
- [x] PC-25 : Achats par lots
- [x] PC-26 : Laboratoire shiny
- [x] PC-27 : Étoiles et Pokémon de la zone
- [x] PC-28 : Leurre à légendaire
- [x] PC-29 : Filtres du Pokédex et de l'équipe
- [x] PC-30 : Cartes de dresseurs à collectionner
- [x] PC-31 : Badges
- [x] PC-32 : Ma carte de dresseur
- [x] PC-33 : Souvenirs de voyage
- [x] PC-34 : Runs à défi
- [x] PC-35 : Barre du haut avec une grosse somme
- [x] PC-36 : Master Ball
- [x] PC-37 : Pokémon déjà possédé, signalé en combat
- [ ] PC-38 : Journal de statistiques
- [ ] PC-39 : Capacités de l'équipe
- [ ] PC-40 : Arènes

## Décisions validées

- **Dépendances :** aucune nouvelle dépendance d'exécution. Node 22 exécute directement le script de données en TypeScript.
- **Sprites :** stockés en local au format WebP, tous mis en cache à l'installation.
- **Sauvegarde :** `localStorage`, avec des compteurs par Pokémon.
- **Équipe :** jusqu'à 6 Pokémon, choisis avant chaque run (« Relancer » compris), à partir de la dernière équipe. Seule l'équipe attaque, et les doublons la renforcent. Chaque espèce capturée ajoute 1 % à la puissance de l'équipe. Pendant un run, l'équipe ne change pas, sauf une nouvelle espèce, capturée ou obtenue par évolution, qui prend une place libre.
- **Échec de capture :** le Pokémon fuit, mais le joueur gagne quand même les Pokédollars.
- **Balls :** Poké Ball gratuite et illimitée, Super Ball, Hyper Ball et Master Ball payantes. La Master Ball capture toujours et coûte 200 000 ₽ dans toutes les zones. Elle s'achète une par une et se choisit pour un seul combat : la Ball précédente revient ensuite. La sauvegarde (version 6) garde son stock. Dans la boutique et le choix de la Ball, une icône remplace le nom.
- **Pokémon déjà possédé :** pendant un combat, une Poké Ball à gauche de l'image signale une espèce possédée, et une Poké Ball dorée à droite une espèce possédée en shiny. Une espèce possédée seulement en shiny a les deux. Elles suivent la collection : après une capture, elles apparaissent avec le résultat. La sauvegarde ne change pas.
- **Apparitions :** environ 50 % des rencontres sont réservées aux Pokémon manquants, tant qu'il en reste. À partir de PC-7, ce biais s'applique dans le biome.
- **Biomes :** Kanto est découpé en 7 biomes. Les 8 autres régions en ont 6 chacune, dans le même ordre, sans la Mer. Une zone est un biome d'une région.
- **Légendaires :** répartis dans les biomes selon leur thème, sans biome dédié. Un leurre, proposé sur l'écran d'équipe dans les zones qui en ont, coûte 60 ₽ × la difficulté de la zone et vaut pour un seul run. Il est décoché à chaque run, payé au lancement, et perdu si le joueur quitte le run ou recharge la page. La sauvegarde ne change pas.
- **Runs :** 10 Pokémon dont un boss final, sans défaite possible. Les légendaires n'apparaissent qu'en boss, avec 25 % de chance dans leur biome, ou 75 % avec un leurre, même déjà capturés.
- **Déblocage :** calculé depuis la collection, sans changer le format de la sauvegarde.
- **Taps :** seuls les taps infligent des dégâts : sans taper, l'adversaire ne perd aucun PV. Un tap inflige 1 + une part de la puissance de l'équipe contre l'adversaire : les types comptent donc. Cette part vaut 25 %, et chaque amélioration au clic ajoute 1 point. La puissance de l'équipe ne sert qu'à renforcer les taps. À 1 tap/s, un run va environ 3 fois moins vite qu'à 3 taps/s. Il faut au moins un Pokémon dans l'équipe. `npm run simulate` donne les durées.
- **Combat :** l'adversaire ne prend des dégâts que des taps, donc seulement sur l'écran de combat. Ailleurs, le combat reste en l'état et reprend au retour. Le délai entre deux combats et l'apparition du bilan continuent sur les autres vues. Une capture n'a donc jamais lieu pendant que l'écran d'équipe est ouvert.
- **Starter :** une nouvelle partie commence par le choix de Bulbizarre, Salamèche ou Carapuce, capturé comme un autre Pokémon. Le choix s'affiche tant que rien n'est capturé, sans champ dans la sauvegarde.
- **Évolutions :** depuis la fiche, une évolution dépense 3 exemplaires normaux de la forme de base et donne un exemplaire normal de l'évolution, capturée comme un autre Pokémon. La forme de base garde toujours un exemplaire, et les shiny ne sont jamais dépensés. L'évolution n'est possible que si la zone de la forme évoluée est ouverte. Pour une branche (Évoli), le joueur choisit. La sauvegarde ne change pas.
- **Laboratoire :** depuis la fiche, une conversion dépense 10 exemplaires normaux et 200 ₽ × la difficulté de la zone de l'espèce, et donne un shiny de la même espèce, légendaires compris. La puissance ne change pas. Il peut ne rester aucun exemplaire normal. Une confirmation est demandée. La sauvegarde ne change pas.
- **Étoiles :** chaque zone en a une pour toutes ses espèces non légendaires, une pour tous ses légendaires s'il y en a, et une pour cinq espèces en shiny, légendaires compris. La première porte la chance de shiny de 1 % à 2 % dans la zone, boss compris. Le bilan annonce les nouvelles étoiles de la zone du run. Tout est calculé depuis la collection, sans changer la sauvegarde.
- **Liste d'une zone :** elle s'ouvre en touchant la partie gauche de sa carte dans le menu-monde, même si la zone est verrouillée. Le total d'étoiles s'affiche pour la région et pour le monde.
- **Cartes de dresseurs :** 229 cartes, de 19 à 34 par région, dans un album ouvert depuis le Menu. Une pochette contient une carte de sa région et coûte 100 ₽ × la difficulté de la dernière zone de la région. Le deuxième exemplaire rend la carte brillante, et elle quitte alors le tirage. La sauvegarde (version 3) garde le nombre d'exemplaires par identifiant de dresseur : un identifiant ne change jamais.
- **Badges :** 57 badges en 7 familles (Pokédex, régions, types, shiny, légendaires, étoiles, album), calculés depuis la sauvegarde, sans la changer. Les régions ne comptent pas les légendaires, les types les comptent. Un badge gagné ne se perd pas, et son identifiant ne change jamais. Pas de récompense en argent : chaque badge débloque un cadre.
- **Ma carte :** ouverte depuis le Menu. Une carte de dresseur possédée débloque son décor et son titre, « Élève de… », et un badge débloque son cadre. Jusqu'à 3 cartes exposées, pseudo de 12 caractères au maximum. La sauvegarde (version 4) ne garde que les choix : un choix invalide revient à sa valeur par défaut.
- **Souvenirs :** un par zone, soit 55, dans une vitrine ouverte depuis le Menu, qui montre la même région que le menu-monde. Prix : 300 ₽ × la difficulté de la zone, environ 5,2 M₽ en tout. Achat unique, dans une zone ouverte, sans bonus ni revente. Un souvenir acheté peut être exposé sur « Ma carte », depuis la vitrine. La sauvegarde (version 5) garde les identifiants des souvenirs achetés : un identifiant ne change jamais.
- **Défis :** un seul par run, facultatif, choisi sur l'écran d'équipe et cumulable avec un leurre. Il double la chance de shiny du run, y compris celle de l'étoile de zone (4 %). « Boss géant » : 3 fois plus de PV et 2 fois plus d'argent qu'un boss normal. « Équipe d'un seul type » : chaque membre possède le type choisi, et une nouvelle espèce sans ce type ne rejoint pas l'équipe pendant le run. « Relancer » garde le défi, le menu-monde repart sans défi. La sauvegarde ne change pas.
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

## PC-24 : Menu, export et import de la partie

**Dépend de :** PC-23

**Objectif :** sauvegarder et restaurer sa partie depuis le jeu, sans câble ni console.

**À faire**
- Créer une vue « Menu », accessible depuis la barre du haut. Elle accueillera les écrans des tickets suivants.
- Exporter la partie : copier le texte ou enregistrer un fichier.
- Importer la partie depuis un texte collé ou un fichier.
- Mettre à jour la section « Sauvegarde de secours » de `DEPLOY.md`.

**Décisions**
- L'import passe par `parseSave` : les anciennes versions sont donc acceptées.
- Une confirmation affiche l'argent et le nombre d'espèces de la partie importée avant tout remplacement.
- La page se recharge après l'import.

**À trancher**
- Place du lien « Menu » dans la barre du haut, qui a déjà jusqu'à trois liens.

**Hors périmètre :** synchronisation en ligne, plusieurs parties, remise à zéro.

**Critères d'acceptation**
- Une partie exportée puis importée est identique.
- Un texte invalide affiche une erreur et ne change rien.
- L'export et l'import fonctionnent hors ligne.
- `npm test` et `npm run build` passent.

## PC-25 : Achats par lots

**Dépend de :** PC-24

**Objectif :** acheter plusieurs Balls ou améliorations d'un coup.

**Constat**
- Une partie jouée à l'Hyper Ball demande environ 1 150 achats, un appui à chaque fois.

**À faire**
- Ajouter un choix de quantité à la boutique : ×1, ×10, Max.
- Afficher le prix total de la quantité choisie.
- Rendre la boutique accessible depuis le bilan de run.

**Décisions**
- Un lot ×10 est acheté en entier ou pas du tout.
- Les prix unitaires ne changent pas : aucune remise.

**À trancher**
- « Max » pour les Balls : tout l'argent, ou une limite pour éviter de se ruiner par erreur.

**Hors périmètre :** nouveaux articles.

**Critères d'acceptation**
- Un lot coûte exactement la somme des achats à l'unité, y compris pour les taps, dont le prix augmente.
- L'argent ne devient jamais négatif.
- L'écran de combat tient toujours sans défilement en portrait.
- `npm test` et `npm run build` passent.

## PC-26 : Laboratoire shiny

**Dépend de :** PC-25

**Objectif :** transformer des doublons et de l'argent en shiny.

**Constat**
- Une fois les 931 non-légendaires capturés, seules 14 à 24 espèces sont shiny, et environ 117 M₽ s'accumuleraient pendant la chasse aux légendaires.

**À faire**
- Ajouter à la fiche une section « Laboratoire », avec le coût et l'avancement.
- Convertir des exemplaires normaux en un shiny de la même espèce.
- Afficher dans `npm run simulate` l'argent gagné, dépensé et restant.

**Décisions**
- Coût : 10 exemplaires normaux (`SHINY_COPIES`) et 200 ₽ × la difficulté de la zone de l'espèce.
- La puissance ne change pas, car un shiny compte comme 10 exemplaires.
- Aucun exemplaire normal n'est à garder : le shiny obtenu maintient l'espèce capturée.
- La sauvegarde ne change pas.

**À trancher**
- Confirmation avant la conversion, ou non : les mêmes exemplaires servent aux évolutions.

**Hors périmètre :** conversion en série, conversion d'un shiny en exemplaires normaux.

**Critères d'acceptation**
- La conversion est impossible s'il manque des exemplaires ou de l'argent, et rien ne change alors.
- La puissance de l'équipe est identique avant et après.
- Le Pokédex, la fiche et l'argent se mettent à jour aussitôt.
- `npm test` et `npm run build` passent.

## PC-27 : Étoiles et Pokémon de la zone

**Dépend de :** PC-26

**Objectif :** voir ce qu'il reste à capturer dans une zone, et avoir une raison de rejouer celles qui sont terminées.

**À faire**
- Ouvrir depuis chaque carte du menu-monde la liste des Pokémon de la zone, avec les manquants masqués comme dans le Pokédex.
- Afficher en haut de cette liste les étoiles de la zone et leurs conditions.
- Afficher les étoiles de chaque zone dans le menu-monde.
- Doubler la chance de shiny dans une zone qui a sa première étoile.
- Annoncer une nouvelle étoile dans le bilan de run.

**Décisions**
- La liste reprend les cases du Pokédex : image, nom, exemplaires et shiny, ou silhouette et « ??? » pour un manquant.
- Les légendaires sont dans la liste, signalés comme tels, car ils n'apparaissent qu'en boss.
- Toucher un Pokémon capturé ouvre sa fiche. Le retour ramène à la liste de la zone, à la même position.
- La liste d'une zone verrouillée est consultable, comme les régions verrouillées.
- Étoiles : toutes les espèces non légendaires, tous les légendaires, cinq espèces en shiny. Elles s'obtiennent dans n'importe quel ordre.
- Seule l'étoile des espèces a un effet : 2 % de chance de shiny au lieu de 1 %, boss compris.
- Les 9 zones sans légendaire n'ont que deux étoiles.
- Tout est calculé depuis la collection : la sauvegarde ne change pas.

**À trancher**
- Ouverture de la liste : en touchant la carte de la zone, ou par un bouton à côté de « Partir ».
- Affichage du total d'étoiles : par région, pour le monde, ou les deux.

**Hors périmètre :** récompense en argent, chance d'apparition de chaque Pokémon.

**Critères d'acceptation**
- La liste contient exactement les Pokémon de la zone et se met à jour après une capture ou une évolution.
- Consulter la liste pendant un run ne l'interrompt pas.
- Une sauvegarde existante affiche aussitôt les étoiles méritées.
- La durée de `npm run simulate` à 3 taps/s reste proche de la référence (33,7 h).
- Le menu-monde et la liste restent lisibles en portrait.
- `npm test` et `npm run build` passent.

## PC-28 : Leurre à légendaire

**Dépend de :** PC-27

**Objectif :** payer pour rencontrer plus souvent les légendaires.

**Constat**
- Avec des Hyper Balls, capturer les légendaires manquants demande environ 3 000 runs après les autres espèces, soit 42 h à 3 taps/s et 100 h à 1 tap/s.

**À faire**
- Proposer le leurre sur l'écran d'équipe, dans les zones qui ont un légendaire.
- Indiquer pendant le run que le leurre est actif.
- Mesurer la chasse aux légendaires dans `npm run simulate`, avec et sans leurre.
- Mettre à jour les décisions « Légendaires » et « Runs ».

**Décisions**
- Le leurre fait passer la chance d'un boss légendaire de 25 % à 75 %, pour un seul run. Avec 50 %, la chasse simulée n'était que 1,5 fois plus courte.
- Prix : 60 ₽ × la difficulté de la zone, soit environ la moitié du gain d'un run.
- Il est payé au lancement, et perdu si le joueur quitte le run ou recharge la page. La sauvegarde ne change pas.

**Hors périmètre :** stock de leurres, leurres à shiny ou à type.

**Critères d'acceptation**
- Sans leurre, la chance reste de 25 %.
- Le leurre ne peut pas être acheté sans l'argent nécessaire ni dans une zone sans légendaire.
- La chasse simulée est environ deux fois plus courte avec le leurre.
- `npm test` et `npm run build` passent.

## PC-29 : Filtres du Pokédex et de l'équipe

**Dépend de :** PC-26

**Objectif :** retrouver vite un Pokémon ou une action possible.

**À faire**
- Filtrer le Pokédex : tous, manquants, sans shiny, évolution prête, laboratoire prêt.
- Filtrer la liste de l'écran d'équipe par type.
- Afficher un message quand un filtre ne donne aucun résultat.

**Décisions**
- Les filtres du Pokédex s'appliquent à la région affichée.
- Les filtres ne sont pas sauvegardés.

**À trancher**
- Présentation : rangée de boutons ou liste déroulante.
- « Évolution prête » : toutes les évolutions possibles, ou seulement celles vers une espèce manquante.

**Hors périmètre :** recherche par nom, tri.

**Critères d'acceptation**
- Le retour depuis une fiche garde le filtre et la position dans la grille.
- L'équipe choisie ne change pas quand le filtre change.
- Les écrans restent fluides avec 1 025 Pokémon capturés.
- `npm test` et `npm run build` passent.

## PC-30 : Cartes de dresseurs à collectionner

**Dépend de :** PC-24, PC-26

**Objectif :** dépenser son argent pour collectionner les cartes des dresseurs connus de l'univers Pokémon.

**Constat**
- PokéAPI ne propose aucune donnée sur les dresseurs : ni noms, ni équipes, ni images.

**À faire**
- Rédiger la liste des dresseurs : nom français, région, rôle, type et Pokémon emblématique. La faire valider avant d'écrire le code.
- Ajouter le dossier des artworks à `.gitignore` avant d'y déposer la moindre image.
- Télécharger les artworks avec un script, `npm run trainers`.
- Vendre des pochettes par région et montrer la carte tirée.
- Créer l'album dans le Menu : cartes par région, manquantes masquées, progression.
- Passer la sauvegarde en version 3, avec le nombre d'exemplaires de chaque carte.
- Décrire le dossier des artworks dans les pré-requis de `DEPLOY.md`.

**Décisions**
- La liste est un fichier du dépôt, écrit à la main. `npm run data` ne change pas.
- Chaque carte montre l'artwork officiel du dresseur, sur un décor CSS. `npm run trainers` les télécharge depuis Poképédia et les convertit en WebP avec ImageMagick. Le nom de chaque fichier est écrit dans la liste, et une image déjà présente n'est pas remplacée.
- Les artworks vont dans `public/trainers`, ignoré par git comme les sprites : le dépôt est public et ces images appartiennent à Nintendo / The Pokémon Company.
- Les artworks sont mis en cache à l'installation, comme les sprites.
- Si un artwork manque, la carte affiche le sprite du Pokémon emblématique à la place.
- 229 cartes, de 19 à 34 par région, au lieu des 54 prévues au départ.
- Une pochette contient une carte, tirée au hasard dans la région avec la même chance pour chacune, sauf les cartes déjà brillantes, retirées du tirage. Elle s'achète uniquement avec l'argent du jeu.
- Le deuxième exemplaire rend la carte brillante. Il n'y en a jamais de troisième.
- Une pochette est en vente dès que la première zone de sa région est ouverte.
- Prix : 100 ₽ × la difficulté de la dernière zone de la région, soit de 10 000 à 60 000 ₽. L'album complet coûte en moyenne 15,7 M₽, et 16,9 M₽ avec toutes les cartes brillantes (458 pochettes).
- Les cartes ne donnent aucun bonus en combat.

**Hors périmètre :** raretés, échanges, combats contre les dresseurs.

**Critères d'acceptation**
- Les noms français et les Pokémon emblématiques ont été vérifiés sur une source fiable.
- Chaque Pokémon emblématique existe dans `src/data/pokemon.json`, ce qu'un test vérifie.
- `git status` ne montre aucun artwork, et aucun n'est versionné.
- Les sauvegardes des versions 1 et 2 gardent toute leur progression.
- La carte tirée est sauvegardée avant d'être affichée.
- L'album et ses artworks s'affichent hors ligne. Un artwork absent n'empêche ni le build ni la lecture de la carte.
- Les textes des cartes atteignent 4,5:1.
- `npm test` et `npm run build` passent.

## PC-31 : Badges

**Dépend de :** PC-27, PC-30

**Objectif :** proposer des objectifs à long terme.

**À faire**
- Définir les badges et leurs conditions dans un module de règles sans accès au DOM.
- Les afficher dans le Menu, avec leur avancement.
- Annoncer un nouveau badge.

**Décisions**
- Familles : région complète, type complet, nombre de shiny, légendaires, étoiles de zone, album de cartes.
- Les badges sont calculés depuis la sauvegarde, sans nouveau champ.
- Pas de récompense en argent : les badges débloqueront des cadres dans PC-32.
- Dessins originaux en CSS ou SVG, sans reprendre les badges d'arène officiels.

**À trancher**
- Liste et paliers exacts.
- Une région ou un type complet : légendaires compris, ou non.

**Hors périmètre :** objectifs quotidiens, bonus en combat.

**Critères d'acceptation**
- Une sauvegarde existante affiche aussitôt les badges mérités, sans série d'annonces au chargement.
- Chaque badge manquant indique sa condition et son avancement.
- `npm test` et `npm run build` passent.

## PC-32 : Ma carte de dresseur

**Dépend de :** PC-30, PC-31

**Objectif :** créer sa propre carte et la personnaliser avec sa collection.

**À faire**
- Créer l'écran « Ma carte » dans le Menu.
- Afficher le pseudo, le Pokémon favori, les espèces capturées, les shiny, les étoiles et les badges.
- Permettre de choisir le décor, le titre, le cadre et les cartes exposées.
- Passer la sauvegarde en version 4.

**Décisions**
- Chaque carte de dresseur possédée débloque son décor et un titre lié au dresseur. Sa version brillante débloque un décor brillant.
- Les badges débloquent les cadres.
- Le joueur peut exposer jusqu'à 3 cartes de sa collection.
- La sauvegarde ne garde que les choix : ce qui est débloqué se calcule.
- Le pseudo reste sur l'appareil et s'affiche comme du texte simple.

**À trancher**
- Longueur maximale du pseudo, et pseudo par défaut.
- Forme des titres, par exemple « Élève de Pierre ».

**Hors périmètre :** export en image, partage, avatar dessiné.

**Critères d'acceptation**
- Une ancienne sauvegarde obtient une carte par défaut et garde sa progression.
- Un élément non débloqué ne peut pas être choisi, et la sauvegarde reste valide si un choix n'existe plus.
- Les textes atteignent 4,5:1 sur tous les décors.
- La carte tient en portrait sur téléphone.
- `npm test` et `npm run build` passent.

## PC-33 : Souvenirs de voyage

**Dépend de :** PC-32

**Objectif :** acheter un objet de collection dans chaque zone et l'exposer.

**À faire**
- Créer une vitrine dans le Menu, rangée par région.
- Vendre un souvenir par zone, soit 55.
- Dessiner un objet SVG par biome, soit 7, décliné aux couleurs de chaque région.
- Passer la sauvegarde en version 5, avec la liste des souvenirs achetés.

**Décisions**
- Un souvenir s'achète une seule fois, quand sa zone est ouverte.
- Prix de départ : 300 ₽ × la difficulté de la zone, soit environ 5 M₽ pour les 55.
- Les souvenirs sont décoratifs, sans bonus.
- Dessins originaux, versionnés dans le dépôt.

**À trancher**
- Les 7 objets et les 9 palettes, à choisir sur captures d'écran.
- Exposer un souvenir sur « Ma carte », ou non.

**Hors périmètre :** revente, souvenirs aléatoires.

**Critères d'acceptation**
- Les sauvegardes des versions 1 à 4 gardent toute leur progression.
- Un souvenir ne peut être acheté ni deux fois, ni sans l'argent nécessaire, ni dans une zone fermée.
- La vitrine fonctionne hors ligne et reste lisible en portrait.
- `npm test` et `npm run build` passent.

## PC-34 : Runs à défi

**Dépend de :** PC-28

**Objectif :** varier les runs et les équipes avec des contraintes facultatives.

**À faire**
- Proposer un défi facultatif sur l'écran d'équipe.
- Vérifier la contrainte avant le lancement et afficher le défi pendant le run et dans le bilan.
- Comparer chaque défi au run normal dans `npm run simulate`.

**Décisions**
- Deux défis au départ : équipe d'un seul type, où chaque membre possède le type choisi, et boss géant, avec 3 fois plus de PV.
- Un seul défi par run.
- Récompense : chance de shiny doublée pendant le run.
- Aucune défaite possible, comme pour les autres runs.
- La sauvegarde ne change pas.

**À trancher**
- Cumul avec l'étoile de zone, qui donnerait 4 % de chance de shiny.
- Argent du boss géant : selon ses PV réels, donc 3 fois plus, ou comme un boss normal.
- Nouvelle espèce capturée pendant un défi d'un seul type : elle prend aujourd'hui une place libre, même sans avoir le bon type.

**Hors périmètre :** limite de temps, défis quotidiens, classements.

**Critères d'acceptation**
- Un run sans défi garde les mêmes règles et la même durée.
- Un défi ne peut pas être lancé si l'équipe ne respecte pas sa contrainte.
- La simulation montre un intérêt réel, sans rendre le run normal inutile.
- `npm test` et `npm run build` passent.

## PC-35 : Barre du haut avec une grosse somme

**Dépend de :** PC-26

**Objectif :** garder la barre du haut lisible, quelle que soit la somme.

**Constat**
- À 360 px de large, sur l'écran d'équipe avec un combat en cours et 117 M₽, « ₽ » passe à la ligne et les liens dépassent.

**À faire**
- Garder la somme sur une ligne et les liens dans la barre, sur toutes les vues.

**À trancher**
- Abréger les grosses sommes (« 117 M₽ »), ou réduire la place des liens.

**Hors périmètre :** affichage des prix dans la boutique et sur la fiche.

**Critères d'acceptation**
- À 360 px, rien ne dépasse ni ne passe à la ligne avec 999 999 999 ₽, sur toutes les vues, avec ou sans combat en cours.
- Les liens gardent une hauteur d'au moins 44 px.
- `npm test` et `npm run build` passent.

## PC-36 : Master Ball

**Dépend de :** PC-34

**Objectif :** offrir une capture garantie, chère, surtout utile contre les légendaires et les shiny.

**À faire**
- Ajouter la Master Ball au choix de la Ball et à la boutique, avec une capture réussie à coup sûr.
- Ajouter son stock à la sauvegarde (version 6), à 0 pour une sauvegarde plus ancienne.
- Vérifier son effet sur la chasse aux légendaires dans `npm run simulate`.

**Décisions**
- Prix élevé, de l'ordre de 100 000 ₽.
- Comme les autres Balls payantes, elle est dépensée à chaque utilisation.

**À trancher**
- Prix fixe, ou lié à la difficulté de la zone comme les autres Balls. En fin de partie, une Hyper Ball coûte 18 000 ₽ et capture un légendaire rare 1 fois sur 10 : à 100 000 ₽, la Master Ball reviendrait moins cher.
- Place d'un quatrième bouton dans le choix de la Ball et dans la boutique, à 360 px de large.
- Protection contre un usage par erreur : la Ball choisie sert à chaque combat, même contre un Pokémon commun.
- Achat par lots (×10, Max), ou une par une.

**Hors périmètre :** autres nouvelles Balls, Master Ball offerte en récompense.

**Critères d'acceptation**
- Une Master Ball capture toujours, et son stock baisse de 1.
- Une sauvegarde en version 5 se charge sans perte.
- À 360 × 640, le combat et la boutique restent lisibles, sans défilement en plus.
- `npm test` et `npm run build` passent.

## PC-37 : Pokémon déjà possédé, signalé en combat

**Dépend de :** PC-26

**Objectif :** voir d'un coup d'œil, pendant un combat, si le Pokémon est déjà possédé, et s'il l'est en shiny.

**À faire**
- Afficher une Poké Ball normale en haut à gauche de la case du Pokémon si l'espèce est déjà possédée.
- Afficher une Poké Ball dorée en haut à droite si elle est possédée en shiny.
- Donner à chaque Ball un texte pour les lecteurs d'écran.

**Décisions**
- Les deux Balls peuvent s'afficher ensemble.
- Tout vient de la collection. La sauvegarde ne change pas.

**À trancher**
- Case du Pokémon : la zone de l'image, ou tout le cadre du combat. En haut du cadre, le nom de la zone peut occuper presque toute la largeur à 360 px.
- Espèce possédée seulement en shiny, par exemple après une conversion au laboratoire : les deux Balls, ou la dorée seule.
- Après une capture : la Ball apparaît avec le résultat, ou seulement au prochain combat contre cette espèce.

**Hors périmètre :** nombre d'exemplaires pendant le combat, autres écrans.

**Critères d'acceptation**
- Aucune Ball pour une espèce jamais capturée.
- Les Balls sont justes après une capture, une évolution ou une conversion faite pendant un combat.
- À 360 × 640, elles ne cachent ni le Pokémon ni un texte, et ne gênent pas les taps.
- `npm test` et `npm run build` passent.

## PC-38 : Journal de statistiques

**Dépend de :** PC-37

**Objectif :** garder une trace de sa partie, et savoir quand elle n'est plus enregistrée.

**Constat**
- Aucun compteur n'existe : ce qui n'est pas compté aujourd'hui ne pourra pas être retrouvé.
- Si le stockage est plein ou bloqué, `saveGame` n'écrit qu'un message dans la console : le joueur peut perdre sa progression sans le savoir.

**À faire**
- Créer l'écran « Journal » dans le Menu.
- Compter les runs terminés, les combats gagnés, les taps, l'argent gagné en combat, les captures et les fuites.
- Compter les shiny et les légendaires, rencontrés et capturés.
- Garder deux records : le tap le plus fort et le run qui a rapporté le plus.
- Passer la sauvegarde en version 7.
- Afficher un avertissement quand la sauvegarde échoue, avec un lien vers l'export du Menu.

**Décisions**
- Les compteurs partent de zéro pour une partie existante : rien n'est estimé depuis la collection.
- Un compteur absent de la sauvegarde vaut 0 : les tickets suivants pourront en ajouter.
- Les taps sont enregistrés à la fin du combat, avec les gains, et non à chaque tap.
- L'avertissement reste affiché tant que la sauvegarde échoue, et disparaît quand elle réussit de nouveau.

**À trancher**
- Temps de jeu : le compter ou non, et si oui, seulement en combat ou sur tous les écrans.
- Date de début du journal, affichée ou non.

**Hors périmètre :** graphiques, historique par jour, nouveaux badges, remise à zéro du journal.

**Critères d'acceptation**
- Les sauvegardes des versions 1 à 6 gardent toute leur progression.
- Une partie exportée puis importée garde son journal.
- Un combat ne compte qu'une fois, et un run abandonné ne compte pas comme terminé.
- Un stockage bloqué affiche l'avertissement, et le jeu continue.
- Le journal fonctionne hors ligne et reste lisible à 360 px.
- `npm test` et `npm run build` passent.

## PC-39 : Capacités de l'équipe

**Dépend de :** PC-38

**Objectif :** voir son équipe pendant le combat, et utiliser une fois par run la capacité de chaque Pokémon.

**À faire**
- Afficher les membres de l'équipe pendant le combat, chacun avec un bouton pour sa capacité.
- Donner à chacun des 18 types une capacité, avec un nom français et un effet. Faire valider la liste avant d'écrire le code.
- Ajouter au journal le nombre de capacités utilisées.
- Mesurer l'effet des capacités dans `npm run simulate`.
- Mettre à jour les décisions « Équipe », « Taps » et « Combat ».

**Décisions**
- La capacité dépend du type principal du Pokémon.
- Trois effets :
  - Frappe : dégâts immédiats, selon la puissance du Pokémon et l'efficacité de son type principal ;
  - Élan : les 10 prochains taps font double dégât ;
  - Piège : meilleure chance de capture pour le combat en cours.
- Chaque membre utilise sa capacité une fois par run. Elle est grisée ensuite, et revient au run suivant.
- Une nouvelle espèce qui rejoint l'équipe pendant le run arrive avec sa capacité prête.
- Toucher un membre ne compte pas comme un tap.
- Seule une action du joueur inflige des dégâts : rien ne se déclenche seul.
- Une capacité ne peut pas être utilisée entre deux combats.
- Objectif d'équilibrage : une Frappe vaut 4 ou 5 taps, et les six capacités raccourcissent un run d'environ 20 %.
- La sauvegarde ne garde que le compteur du journal : l'état des capacités est perdu avec le run.

**À trancher**
- Répartition des trois effets entre les 18 types.
- Force du Piège, et son comportement avec une Master Ball.
- Deux Élans lancés à la suite : ils s'ajoutent, ou le second attend la fin du premier.
- Présentation de l'effet avant usage : sur l'écran d'équipe, en combat, ou les deux.

**Hors périmètre :** capacités propres à une espèce, choix de la capacité, amélioration des capacités.

**Critères d'acceptation**
- Une capacité ne sert qu'une fois par run, même après un passage par un autre écran.
- Une Frappe qui met l'adversaire K.O. termine le combat une seule fois, avec les mêmes gains qu'un tap.
- Un run joué sans capacité garde les mêmes règles et la même durée.
- À 360 × 640, l'équipe, le combat et la boutique tiennent sans défilement, avec des boutons d'au moins 44 px.
- Chaque bouton donne le nom du Pokémon, sa capacité et son état aux lecteurs d'écran.
- `npm test` et `npm run build` passent.

## PC-40 : Arènes

**Dépend de :** PC-30, PC-39

**Objectif :** affronter les dresseurs de l'album, avec un vrai risque d'échec.

**À faire**
- Faire valider la conception et les premiers résultats de simulation avant d'écrire l'interface.
- Composer l'équipe de chaque dresseur à partir de son type, de sa région et de son Pokémon emblématique.
- Créer l'écran des arènes, avec les dresseurs à affronter et ceux déjà vaincus.
- Ajouter le combat en temps limité, avec sa victoire et sa défaite.
- Ajouter au journal les victoires et les défaites en arène.
- Passer la sauvegarde en version 8, avec les dresseurs vaincus.
- Ajouter les arènes à `npm run simulate`.

**Décisions**
- Le combat garde les règles des runs : taps, types et équipe de 6. Les capacités servent une fois par combat d'arène.
- Le temps s'arrête quand le joueur quitte l'écran de combat ou met le jeu en arrière-plan.
- Une défaite ne fait rien perdre, sauf le temps passé. Le joueur peut réessayer aussitôt.
- Les Pokémon des dresseurs ne se capturent pas.
- L'équipe d'un dresseur est toujours la même : elle ne change pas d'un essai à l'autre.
- Les identifiants des dresseurs sont ceux de l'album.

**À trancher**
- Dresseurs concernés : les 229, ou seulement une partie, comme les champions et les maîtres.
- Accès : posséder la carte du dresseur, ouvrir sa région, ou les deux.
- Taille des équipes, durée du combat et difficulté par région, d'après la simulation à 1 et à 3 taps/s.
- Récompense : argent, carte, Ball ou badge, et gain ou non pour une revanche.
- Place de l'écran : le Menu, le menu-monde ou l'album.

**Hors périmètre :** combats entre joueurs, attaques de l'adversaire, classement, défis quotidiens.

**Critères d'acceptation**
- Les sauvegardes des versions 1 à 7 gardent toute leur progression.
- Une victoire est sauvegardée avant d'être affichée, et sa récompense n'est donnée qu'une fois.
- Quitter l'écran ou mettre le jeu en arrière-plan ne fait ni perdre ni gagner de temps.
- Une arène adaptée à la progression est gagnable à 1 tap/s, avec une bonne équipe.
- Les runs gardent les mêmes règles et la même durée.
- Les arènes fonctionnent hors ligne et restent lisibles à 360 px.
- `npm test` et `npm run build` passent.
