# Documentation développeur — FOR ENGAGEMENT SDK V006

## Objet et périmètre

FOR ENGAGEMENT est une application cartographique statique AURA–PACA : carte régionale, repères communaux regroupés, recherche et filtres, fiches d’unités, fiches métiers et navigation par fragment d’URL. Un générateur produit un HTML unique contenant toutes les ressources nécessaires. Il n’existe ni serveur applicatif, ni base de données distante, ni compte utilisateur, ni service de géocodage dans ce kit.

Le SDK permet la revue du code de V006 et la reproduction d’une démonstration représentative avec **21 unités fictives, 63 fiches métiers fictives, 63 associations fictives et 18 points publics**. Trois communes regroupent deux unités : Béligneux, Varces-Allières-et-Risset et Montferrat. Ces localisations n’indiquent aucune implantation réelle d’une unité fictive.

Le code applicatif `app.js`, `content-model.js`, `panels.js`, les CSS, les SVG et Leaflet sont conservés à l’identique de V006. Le kit adapte seulement ses données, les chemins de chargement HTML, les notices et l’intégration du générateur dans l’arborescence. Ce n’est pas une nouvelle version du produit.

## Technologies et dépendances

| Usage | Technologies réellement utilisées | Installation nécessaire |
|---|---|---|
| Consultation du HTML autonome | HTML5, CSS, JavaScript natif, Leaflet 1.9.4 | Navigateur avec JavaScript autorisé |
| Projet source | Les mêmes ressources en fichiers séparés, chemins relatifs | Navigateur ; un aperçu HTTP local est facultatif |
| Génération et tests principaux | Node.js, modules standard `fs`, `path`, `crypto`, `vm`, assertions | Node.js 20+ ; recette exécutée avec 24.22.3 |
| Vérification des noms IGN | Python et bibliothèque standard | Python, seulement pour cette étape facultative |
| Reconstruction géographique | Python de QGIS, PyQGIS, fournisseur OGR/GDAL, GEOS et PROJ de QGIS | Environnement QGIS correctement initialisé ; détails dans GEOGRAPHIE.md |

Aucun React, Vue, framework CSS, bundler npm, service worker, API de recrutement ou moteur de tuiles distant n’est nécessaire. Les photographies et insignes sont des SVG neutres de démonstration ou d’attente, pas des médias officiels.

## Arborescence

```text
FOR_ENGAGEMENT_SDK_V006/
├── README.md
├── MANIFEST_SHA256.json
├── 01_CODE_SOURCE/
│   └── site/
│       ├── index.html              notice SDK ; vivier professionnel exclu
│       ├── demo.html               application source fonctionnelle
│       ├── informations.html       provenance et limites de la démonstration
│       └── assets/
│           ├── css/                charte et mise en page V006
│           ├── js/
│           │   ├── content-model.js
│           │   ├── panels.js
│           │   └── app.js
│           ├── images/             SVG neutres
│           └── vendor/leaflet/     bibliothèque et licence BSD
├── 02_DONNEES_DEMONSTRATION/
│   ├── config.js
│   ├── geographie.js
│   ├── regiments.js
│   ├── metiers.js
│   ├── postes.js
│   ├── presentation.js             modèles documentaires séparés
│   └── MODELE.md
├── 03_GENERATEUR/
│   ├── generer_autonome.cjs
│   ├── exporter_geographie_pyqgis.py
│   └── verifier_encodage_geographie.py
├── 04_TESTS/
│   ├── tester_sdk.cjs
│   ├── reference_v006_sha256.json
│   └── resultats_tests.json
├── 05_DOCUMENTATION/
│   ├── README.md
│   ├── GEOGRAPHIE.md
│   ├── SOURCES_ET_DROITS.md
│   └── RAPPORT_RECETTE.md
└── 06_DEMONSTRATION/
    ├── FOR_ENGAGEMENT_V006_DEMO_AUTONOME.html
    └── FOR_ENGAGEMENT_V006_DEMO_AUTONOME.html.controle.json
```

## Flux de données

```mermaid
flowchart LR
  IGN[ADMIN EXPRESS public] --> PY[Export PyQGIS facultatif]
  PY --> GEO[geographie.js]
  GEO --> MODEL[FE_MODEL]
  DATA[Config, unités, métiers, associations fictifs] --> MODEL
  MODEL --> APP[app.js : Leaflet et routes]
  MODEL --> PANELS[panels.js : fiches et contrôles]
  APP --> SOURCE[demo.html et ressources locales]
  PANELS --> SOURCE
  SOURCE --> GEN[Générateur Node.js]
  GEN --> AUTO[HTML autonome : données, CSS, JS, médias et CSP]
  AUTO --> TESTS[Tests automatisés et recette humaine]
```

Les données sont des objets JSON encapsulés dans des affectations JavaScript `window.FE_*`. Le chargement utilise des balises `script` locales, ce qui évite les restrictions de `fetch()` sur `file://`. Les fichiers sont encodés en UTF-8 ; le générateur décode les données strictement et sérialise les caractères incompatibles avec une inclusion sûre dans un script.

## Responsabilités des composants

- **content-model.js** : validation des identifiants, champs et relations ; séparation réel/fictif ; sélection visible selon le mode ; recherche normalisée sans accents ; filtrage ; regroupement par code communal.
- **panels.js** : construction des panneaux et boutons, échappement des textes, présentation des images et documents, listes, fiches, états d’attente et mentions de démonstration.
- **app.js** : création de la carte Leaflet, contours et labels, marqueurs, routage `#regiment=…&metier=…` ou `#commune=…`, commandes clavier, zoom, déplacement et retour à la vue initiale. Recherche, région et famille restent dans l’état en mémoire pendant les changements de fiche ; un rechargement complet réinitialise cet état.
- **generer_autonome.cjs** : chargement et sélection des données, validation par le même modèle, incorporation des ressources et compilation du document autonome.

Les 44 pixels des zones de clic sont conservés. Quand plusieurs marqueurs se recouvrent, le clic et l’infobulle sont arbitrés par le centre le plus proche dans les zones concernées. L’activation clavier utilise le marqueur focalisé.

## Modèle relationnel

```mermaid
erDiagram
  COMMUNE ||--o{ UNITE : repere
  UNITE ||--o{ ASSOCIATION : regiment
  METIER ||--o{ ASSOCIATION : metier
```

`regiments` reste le nom technique historique de la table des unités. `postes` désigne la table de liaison, pas un nombre de postes ouverts. Les identifiants sont des chaînes stables en minuscules, chiffres et tirets ; les codes INSEE et départementaux sont également des chaînes afin de préserver les zéros initiaux. Voir [MODELE.md](../02_DONNEES_DEMONSTRATION/MODELE.md) pour les champs et invariants.

Chaque unité possède trois fiches métiers distinctes dans ce jeu. Les trois titres se répètent volontairement, mais les identifiants sont uniques. Ce choix évite que la navigation affiche une longue liste d’autres unités associées au même métier, tout en conservant la relation plusieurs-à-plusieurs du moteur.

## Mode fictif et emplacements provisoires V006

Le SDK utilise le mode **demonstration**, déjà présent dans V006. Les données portent `fictif: true`, les visas de publication restent faux et les associations portent `validee: false`. La bannière et le filtre « Famille de métiers » sont ceux de ce mode existant. Les dimensions, couleurs et composants sont ceux de V006 ; les libellés de statut ne prétendent pas reproduire un catalogue approuvé.

Les trois emplacements provisoires documentaires de V006 sont conservés séparément dans `presentation.js`, pour inspection et tests. `forDisplay(id)` ne les utilise qu’en mode documentaire lorsqu’aucune association réelle validée n’est disponible. Ils ne sont jamais ajoutés à `FE_METIERS` ou `FE_POSTES`. Une association réelle validée remplace automatiquement les modèles, sans reprogrammation. Le SDK ne falsifie pas `fictif` pour activer ce mode sur des unités inventées ; les tests de ce mécanisme utilisent exclusivement une fixture structurelle en mémoire.

Le lien historique du projet source vers le vivier documentaire ouvre une notice SDK : ce vivier est délibérément absent. Le monofichier supprime déjà ce lien de changement de jeu, comme le générateur V006.

## Exécution, modification et génération

Toutes les commandes suivantes sont lancées à la racine du kit extrait. Le monofichier s’ouvre seul ; le projet source exige de conserver ses dossiers frères 01 et 02.

```sh
node 03_GENERATEUR/generer_autonome.cjs --source 01_CODE_SOURCE --mode demo --output sortie/FOR_ENGAGEMENT_V006_DEMO_AUTONOME.html
node 04_TESTS/tester_sdk.cjs
```

Le générateur refuse une sortie existante et son fichier de contrôle pour éviter les écrasements accidentels. Choisir un nouveau répertoire de sortie après chaque modification. Les chemins de médias doivent être locaux, sous `assets/images/` ou `assets/documents/`, dans le projet source. Les références distantes nécessaires et les chemins sortant du projet sont refusés.

Pour une revue, modifier une copie du SDK. Les tests fixent volontairement la référence livrée : un changement intentionnel de données ou de code peut rendre un contrôle rouge. Analyser l’écart et documenter la nouvelle attente ; ne pas supprimer un contrôle pour obtenir artificiellement un résultat positif.

## Incorporation, sécurité et reproductibilité

Les CSS et scripts sont incorporés. Les médias sont encodés en URI `data:` Base64 et dédupliqués par chemin. Les SVG actifs ou contenant des références imbriquées sont refusés. Les fins de ligne du script incorporé sont normalisées avant calcul de l’empreinte CSP.

La CSP du monofichier interdit par défaut les ressources externes : `default-src 'none'`, script autorisé par SHA-256, images et fontes en `data:`, `connect-src 'none'`, `object-src 'none'`, `base-uri 'none'`, `form-action 'none'`. Les styles en ligne restent permis pour Leaflet et la présentation existante. Les liens externes documentaires sont facultatifs et signalés comme nécessitant Internet. Aucune protection du navigateur n’est désactivée.

Le rapport du générateur consigne tailles et SHA-256 des ressources, effectifs des tables et empreinte du HTML. Le manifeste du kit porte les chemins relatifs et empreintes des fichiers, sans s’auto-inclure. Ce sont des contrôles d’intégrité, pas une signature ni une preuve d’origine cryptographique. Vérifier le manifeste avant les essais : les tests actualisent `04_TESTS/resultats_tests.json`, dont l’empreinte peut changer avec la version de Node.js consignée, sans modifier les sources.

À ressources identiques, la recette vérifie une génération HTML byte-identique, y compris depuis un dossier d’extraction différent. La reconstruction optionnelle de la géographie peut varier selon QGIS/GDAL/GEOS/PROJ : elle est contrôlée sémantiquement et géométriquement, sans promesse de résultat binaire identique entre toutes les versions.

## Autorisation de publication

Le mode publication conserve la règle V006 : exactement neuf unités sélectionnées, distinctes, actives, non fictives, autorisées, avec repères confirmés et textes approuvés. Les médias exigent un visa et un crédit. Les associations retenues doivent être validées, non fictives et liées à des unités et métiers autorisés.

Une liste blanche extrait les champs permis et élimine physiquement les contenus non sélectionnés, les notes et les exemples de présentation. Ce n’est pas un simple masquage de l’interface. Le jeu fictif du SDK ne satisfait pas ces critères et sa publication doit être refusée. Le test positif de ce filtre se déroule uniquement en mémoire avec des fixtures ; il ne crée ni autorisation ni fichier de diffusion réel.

## Tests et recette indépendante

Les tests Node n’ont pas besoin d’un navigateur ni d’une dépendance tierce. Ils contrôlent les composants de référence, UTF-8, les tables et relations, groupes et filtres, rendus des fiches, navigation et ciblage, ressources incorporées, empreintes CSP, génération déterministe, refus et exclusion de publication. Les tests de panneaux utilisent un environnement DOM minimal : ils ne constituent pas une recette visuelle à eux seuls.

Le [rapport de recette](RAPPORT_RECETTE.md) distingue les contrôles exécutés depuis l’archive extraite, les essais navigateur et les validations humaines restantes. Avant un échange, vérifier le ZIP reçu avec son empreinte communiquée séparément. Tester également sur le navigateur et le système ciblés ; ne pas contourner les règles de sécurité ou de messagerie.

## Organisation du développement assisté par IA

La conception définit les usages, les priorités, la charte et les critères de réception. L’acquisition identifie les sources publiques, leurs millésimes, leur structure et leurs droits. L’atelier technique réalise les scripts, les intégrations, les contrôles et les livraisons indépendantes. Le directeur valide humainement les résultats et les conditions de diffusion.

L’assistance IA sert à analyser les directives, proposer et écrire du code, comparer les versions et exécuter des tests. Les revues parallèles portent notamment sur les données, le code et la recette. Les contrôles automatisés, les empreintes des références, les essais dans le navigateur et les validations humaines sont des preuves distinctes. Ni une génération IA ni un test réussi n’accordent un droit sur des contenus ou une autorisation de publication.

## Limites et droits

Les limites IGN sont généralisées à 100 m pour l’échelle régionale ; les points sont des chefs-lieux publics, sans précision cadastrale ou militaire. La démonstration ne contient aucun poste de recrutement réel, visuel officiel, contact personnel ou donnée métier interne. Les fiches métiers sont volontairement schématiques.

Voir [SOURCES_ET_DROITS.md](SOURCES_ET_DROITS.md) pour IGN, Leaflet et les droits du code propre. Aucune licence n’a été attribuée arbitrairement au code du projet. Aucune publication en ligne ni aucun envoi extérieur automatique n’accompagne ce kit.
