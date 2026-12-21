# Installer et mettre à jour le jeu

PokeClicker n'a pas d'hébergement. Le jeu s'installe sur un téléphone Android, par USB, depuis le build servi par l'ordinateur. Une fois installé, il fonctionne entièrement hors ligne.

## Pré-requis

- Node 22 et les dépendances du projet (`npm install`).
- Les données et les sprites générés (`npm run data`, environ 1 min, demande ImageMagick). `public/data` et `public/sprites` ne sont pas versionnés.
- Les artworks des cartes de dresseurs (`npm run trainers`, quelques secondes, demande aussi ImageMagick). Ils viennent de [Poképédia](https://www.pokepedia.fr) et appartiennent à Nintendo / The Pokémon Company : `public/trainers` n'est pas versionné. Une image déjà présente n'est pas remplacée. Pour en choisir une autre, déposez `public/trainers/<id>.webp`, où `<id>` est l'identifiant du dresseur dans `src/trainers.ts`. Si une image manque, la carte affiche le Pokémon emblématique.
- `adb` (Android platform-tools) sur l'ordinateur.
- Un téléphone Android avec Chrome, les options pour les développeurs et le débogage USB activés.

## Pourquoi `http://localhost:4173`

- Le mode hors ligne et l'installation demandent un service worker, qui n'est permis qu'en HTTPS ou sur `localhost`. `adb reverse` fait passer `localhost:4173` du téléphone vers l'ordinateur.
- La sauvegarde est liée à l'origine exacte `http://localhost:4173`. `127.0.0.1:4173`, l'IP de l'ordinateur ou `localhost:5173` (le serveur de dev) sont d'autres origines, donc une autre sauvegarde, vide. C'est pour cela que le port de prévisualisation est fixé dans `vite.config.ts`.

## Première installation

1. Branchez le téléphone et acceptez l'autorisation de débogage.
2. Sur l'ordinateur, dans le dossier du projet :
   ```sh
   npm run build
   npm run preview
   ```
   Laissez `npm run preview` tourner. Dans un autre terminal :
   ```sh
   adb devices
   adb reverse tcp:4173 tcp:4173
   ```
   `adb devices` doit lister le téléphone avec l'état `device`.
3. Dans Chrome sur le téléphone, ouvrez `http://localhost:4173`. Attendez la fin du premier chargement : tous les sprites et les données sont mis en cache, environ 40 Mo.
4. Menu ⋮ → **Ajouter à l'écran d'accueil** (ou **Installer l'application**).
5. Vérifiez en mode avion : le jeu doit démarrer depuis son icône et afficher les sprites.

## Mettre à jour

La partie est enregistrée dans le `localStorage` de l'origine, et non dans les fichiers du jeu. Une mise à jour ne remplace que les fichiers en cache : la partie est conservée.

1. Sur l'ordinateur : `npm run build`, `npm run preview`, puis `adb reverse tcp:4173 tcp:4173`, téléphone branché.
2. Ouvrez le jeu sur le téléphone. Le service worker télécharge la nouvelle version et la page se recharge d'elle-même, parfois au lancement suivant seulement.
3. Si l'ancienne version reste affichée, fermez complètement le jeu (applications récentes), puis relancez-le, toujours branché.

Sans le câble, le jeu garde la dernière version installée.

Le jeu convertit les anciens formats de sauvegarde au chargement. Une mise à jour qui change ce format garde donc la partie.

## À ne jamais faire

- Ouvrir le jeu depuis une autre adresse ou un autre port.
- Effacer les données du site : Chrome → Paramètres → Paramètres des sites → localhost. Évitez aussi de vider les données de Chrome.
- Désinstaller puis réinstaller pour mettre à jour : c'est inutile, et selon la version d'Android cela peut effacer les données du site.

## Sauvegarde de secours

Conseillée avant une mise à jour importante. Elle se fait dans le jeu, sans câble ni connexion.

1. Dans le jeu, touchez ☰, puis **Enregistrer un fichier**. Le fichier `pokeclicker-<date>.json` arrive dans les téléchargements du téléphone. **Copier le texte** permet plutôt de coller la partie dans une note ou un message.
2. Gardez-en une copie ailleurs que sur le téléphone.
3. Pour restaurer, touchez ☰, puis **Choisir un fichier**, ou collez le texte et touchez **Vérifier le texte**. Sur un nouveau téléphone, passez par **Importer une partie**, sous le choix du premier Pokémon.
4. Vérifiez l'argent et le nombre d'espèces affichés, puis confirmez. Le jeu redémarre avec la partie importée.

La partie remplacée est mise de côté : **Reprendre la partie remplacée**, dans le même menu, échange les deux parties. Une seule partie est gardée ainsi, et elle disparaît avec les données du site : elle ne remplace pas un fichier.

### Par la console

Utile si la version installée n'a pas encore le menu ☰, ou si le jeu ne démarre plus.

1. Téléphone branché et jeu ouvert, allez sur `chrome://inspect` dans Chrome sur l'ordinateur, puis cliquez **inspect** sous la page du jeu.
2. Dans la console :
   ```js
   copy(localStorage.getItem("pokeclicker-save"))
   ```
   Collez le texte copié dans un fichier sur l'ordinateur.
3. Pour restaurer, dans la même console :
   ```js
   localStorage.setItem("pokeclicker-save", '<texte collé>')
   ```
   puis rechargez la page.

## En développement

`npm run dev` sert le jeu sur le port 5173, avec le service worker actif. Après un changement de CSS, il peut falloir désinscrire le service worker (DevTools → Application → Service workers), sans « Clear site data », qui effacerait la sauvegarde de cette origine.
