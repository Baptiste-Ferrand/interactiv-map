# FOR ENGAGEMENT — SDK V006

Kit de revue de code et de reproduction de la démonstration. Référence fonctionnelle : INTERACTIF-006, validée par le directeur du projet. Constitution : 8 décembre 2026.

**Les unités, métiers et associations de ce kit sont entièrement fictifs.** Les contours et repères communaux sont des données publiques IGN. Le vivier documentaire professionnel et son HTML autonome ne font pas partie du kit.

## Démarrage rapide

1. Extraire entièrement l’archive.
2. Ouvrir `06_DEMONSTRATION/FOR_ENGAGEMENT_V006_DEMO_AUTONOME.html` par double-clic pour consulter le monofichier ; aucune installation ni connexion n’est nécessaire à son fonctionnement.
3. Pour examiner le projet en fichiers séparés, ouvrir `01_CODE_SOURCE/site/demo.html`. `01_CODE_SOURCE/site/index.html` est une notice qui explique l’absence du vivier réel.
4. Depuis la racine du dossier extrait, exécuter avec Node.js 20 ou plus :

```sh
node 04_TESTS/tester_sdk.cjs
node 03_GENERATEUR/generer_autonome.cjs --source 01_CODE_SOURCE --mode demo --output sortie/FOR_ENGAGEMENT_V006_DEMO_AUTONOME.html
```

Le générateur refuse d’écraser une sortie déjà présente. Il utilise uniquement les modules standard de Node.js ; aucun `npm install` n’est requis. La version utilisée pour la recette du kit est Node.js 24.22.3.

- [Documentation développeur complète](05_DOCUMENTATION/README.md)
- [Modèle de données](02_DONNEES_DEMONSTRATION/MODELE.md)
- [Reconstruction géographique optionnelle](05_DOCUMENTATION/GEOGRAPHIE.md)
- [Rapport de constitution et de recette](05_DOCUMENTATION/RAPPORT_RECETTE.md)
- [Sources, licences et droits](05_DOCUMENTATION/SOURCES_ET_DROITS.md)

Le projet source, le générateur et les tests sont portables ; ils ne supposent aucun dossier du poste d’origine. Python et QGIS ne servent qu’à reconstruire ou vérifier la géographie, déjà fournie.
