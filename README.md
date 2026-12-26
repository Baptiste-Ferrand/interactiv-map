# FOR ENGAGEMENT

Carte interactive des unités et de leurs métiers en Auvergne-Rhône-Alpes et Provence-Alpes-Côte d’Azur : points cliquables, fiches unités et métiers, recherche et filtres.

Application exclusivement front-end (React, TypeScript, Vite, Leaflet) : ni back-end, ni base de données, ni service externe. **Les unités, métiers et associations livrés sont entièrement fictifs.**

![Accueil sur ordinateur](docs/captures/ordinateur-accueil.png)

## Tester avec Docker

Seul Docker est nécessaire.

```sh
docker compose up --build
```

Ouvrir <http://localhost:8080>. Arrêter avec `Ctrl+C`, puis `docker compose down`. Si le port 8080 est déjà pris, définir la variable `PORT` (par exemple `PORT=8090` dans un fichier `.env`).

## Développer

Node.js 24 (voir `.nvmrc`).

```sh
npm ci
npm run dev
```

| Commande                          | Rôle                                                                 |
| --------------------------------- | -------------------------------------------------------------------- |
| `npm run dev`                     | Serveur de développement, avec rechargement automatique              |
| `npm run build`                   | Vérification des types et compilation dans `dist/`                   |
| `npm run lint` / `npm run format` | Contrôle / correction du style de code                               |
| `npm test`                        | Règles métier, données, filtre de publication, panneaux              |
| `npm run test:e2e`                | Parcours, clavier, adaptation aux écrans, accessibilité (navigateur) |
| `npm run test:charte`             | Comparaison pixel par pixel avec la version V006 validée             |
| `npm run captures`                | Régénère `docs/captures/`                                            |

Les tests dans le navigateur demandent une compilation préalable (`npm run build`) et, la première fois, `npx playwright install chromium`. Pour tester un site déjà lancé, comme le conteneur, définir `BASE_URL=http://localhost:8080`.

## Organisation

```text
data/                 Données JSON (voir data/README.md)
vite/catalogue/       Validation des données et filtre de publication, à la compilation
src/
├── main.tsx, App.tsx Point d'entrée et routes
├── pages/            Carte et fiches ; sources et licences
├── components/       layout/, map/, panel/
├── hooks/, context/  Filtres dans l'adresse, navigation, catalogue, annonces vocales
├── lib/              Modèle et recherche, carte Leaflet, libellés, routes
├── styles/           theme.css et interface.css (charte), app.css (compléments)
└── types/
tests/                Tests unitaires (Vitest)
e2e/                  Tests dans le navigateur (Playwright) et référence visuelle V006
docker/               Configuration nginx et test de démarrage de l'image
tools/geographie/     Reconstruction facultative du fond de carte (Python, QGIS)
```

- **La carte** (`src/lib/carte.ts`) utilise Leaflet directement. React lui transmet les points à afficher et reçoit les clics. `react-leaflet` n'est volontairement pas utilisé, à cause de sa licence (Hippocratic 2.1).
- **L'adresse de la page** contient la fiche ouverte et les filtres (`/unites/demo-unite-04?region=84`). Les anciens liens `#regiment=…` restent valides.

## Charte graphique

`src/styles/theme.css` et `src/styles/interface.css` sont repris sans modification de la V006. `npm run test:charte` ouvre l'ancienne version (`e2e/reference/charte-v006.html`) et la nouvelle dans le même navigateur, sur 7 tailles d'écran et 12 situations : un seul pixel différent fait échouer le test.

Seule adaptation : sur un téléphone tenu à l'horizontale, où la carte ne faisait plus que 64 px de large, `app.css` réorganise l'en-tête et le titre avec les dimensions déjà prévues par la charte pour les petits écrans.

Si la charte évolue officiellement, mettre à jour les styles, puis la référence ou les empreintes de `tests/reference-v006.json`.

## Données et confidentialité

Le site étant statique, **tout ce qui est compilé est lisible par ses visiteurs**. Le filtre de publication élimine donc les contenus non autorisés pendant la compilation ; il ne les masque pas. Voir [data/README.md](data/README.md).

Ce dépôt est public : n'y déposer aucune donnée réelle non autorisée.

## Intégration continue et versions

`.github/workflows/ci.yml` exécute tous les contrôles, construit l'image pour `linux/amd64` et `linux/arm64`, démarre chacune d'elles, puis publie sur `ghcr.io/baptiste-ferrand/interactiv-map` :

| Événement          | Image publiée                            |
| ------------------ | ---------------------------------------- |
| Pull request       | Aucune : construction et tests seulement |
| Fusion dans `main` | `main` et `sha-<commit>`                 |
| Étiquette `v1.2.3` | `1.2.3`, `1.2`, `1` et `latest`          |

Publier une version :

```sh
git tag v1.0.0
git push origin v1.0.0
```

Aucun secret n'est à créer : la CI utilise le jeton fourni par GitHub.

## Déployer

Sur le serveur, un `docker-compose.yml` suffit :

```yaml
services:
  web:
    image: ghcr.io/baptiste-ferrand/interactiv-map:1
    restart: unless-stopped
    ports:
      - "127.0.0.1:8080:8080"
```

Un nouveau paquet GHCR est privé par défaut : le rendre public dans ses réglages GitHub, ou exécuter `docker login ghcr.io` sur le serveur avec un jeton `read:packages`.

Le conteneur sert du HTTP sur le port 8080, sans droits root. Le HTTPS est à la charge du proxy placé devant (Caddy, Traefik, nginx…). Le site doit être servi à la racine d'un domaine ou d'un sous-domaine. Un Raspberry Pi doit utiliser un système **64 bits**.

La page demande aux moteurs de recherche de ne pas l'indexer (balise `robots` de `index.html`) : à retirer le jour d'une publication officielle.

## Sources et droits

- **Fond de carte :** IGN, ADMIN EXPRESS, édition du 15 novembre 2023, Licence Ouverte Etalab 2.0. Attribution obligatoire, affichée sur la carte et dans la page Sources.
- **Bibliothèques :** licences réunies dans `licences-tierces.md`, générée à la compilation et servie avec le site.
- **Code, textes et visuels du projet :** aucune licence attribuée ; droits à préciser par leur titulaire. Les visuels fournis sont des emplacements neutres, sans insigne ni photographie officiels.
