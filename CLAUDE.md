# PokeClicker

Petit jeu Pokémon clicker / collection, jouable sur téléphone en mode portrait. PWA 100 % front-end en Vite + Vanilla TypeScript, sans backend. Les tickets sont dans [ROADMAP.md](ROADMAP.md). L'installation sur téléphone et les mises à jour sans perte de la sauvegarde sont décrites dans [DEPLOY.md](DEPLOY.md).

Le propriétaire du projet veut maîtriser tout le code : il valide l'idée, puis le code, avant toute écriture.

## Workflow obligatoire

Une conversation = un ticket. Les deux validations sont distinctes : valider l'idée n'autorise pas à écrire le code dans les fichiers.

1. **Lecture.** Au premier prompt, lire les fichiers mentionnés et le ticket demandé dans `ROADMAP.md`.
2. **Proposition.** Présenter une idée claire : approche, fichiers touchés, choix à trancher. Pas encore de code. Attendre la validation.
3. **Diff.** Une fois l'idée validée, fournir le code sous forme de diff dans la conversation, sans modifier les fichiers. Attendre la validation.
4. **Écriture.** Une fois le diff validé, l'écrire tel quel dans les fichiers. Si un écart devient nécessaire, même pour corriger une erreur, montrer d'abord le nouveau diff et attendre sa validation.
5. **Vérification.** Lancer `npm run build` et contrôler les critères d'acceptation du ticket. Signaler ce qui n'a pas pu être vérifié.
6. **Clôture.** Quand le ticket est fini :
   - cocher le ticket dans `ROADMAP.md` ;
   - fournir un message de commit ;
   - fournir le prompt pour l'instance suivante.

Ces règles couvrent tous les fichiers du projet, y compris la configuration et les dépendances (`npm install`). Seule exception : cocher un ticket terminé dans `ROADMAP.md`.

### Message de commit

- En anglais, au format Conventional Commits (`feat: ...`, `fix: ...`, `chore: ...`).
- Le dépôt est public : aucune information personnelle, aucun secret, aucun chemin local.
- Fournir le message seulement. Le propriétaire fait lui-même les commits et les push.

### Prompt pour l'instance suivante

Il doit se suffire à lui-même, car l'instance suivante ne voit pas la conversation. Il contient :
- le ticket à traiter ;
- les fichiers à lire ;
- les décisions prises pendant le ticket terminé qui ne se voient pas dans le code ;
- les points restés ouverts.

## Conventions

- Répondre en français. Écrire le code, les identifiants et les commentaires en anglais.
- Les textes affichés dans le jeu sont en français.
- TypeScript typé proprement : pas de `any`, pas d'assertion de type pour masquer une erreur.
- Rester simple : pas de framework, pas d'abstraction anticipée, pas de nouvelle dépendance sans accord explicite.
- S'en tenir au ticket. Signaler les améliorations hors périmètre au lieu de les faire.
- Ne jamais appeler PokéAPI pendant le jeu : les données viennent du JSON généré et des sprites locaux.

## Commandes

- `npm run dev` : serveur de développement sur le port 5173, accessible depuis le réseau local.
- `npm run build` : vérification des types, puis build de production.
- `npm run preview` : sert le build de production.
