# Reconstruction du fond de carte (facultatif)

`data/geographie.json` est fourni : ces scripts ne servent qu'à le vérifier ou à le reconstruire.

## Vérifier

Python 3.9 ou plus, sans dépendance :

```sh
python tools/geographie/verifier_encodage_geographie.py --geographie data/geographie.json
```

Ajouter `--source-dir DOSSIER_ADMIN_EXPRESS` pour comparer aussi les noms aux tables IGN d'origine.

## Reconstruire

Avec le Python fourni par QGIS, et la livraison ADMIN EXPRESS de l'IGN du 15 novembre 2023 (couches `REGION`, `DEPARTEMENT`, `COMMUNE` et `CHFLIEU_COMMUNE` au format SHP, encodage UTF-8) :

```sh
python tools/geographie/exporter_geographie_pyqgis.py --source-dir DOSSIER_ADMIN_EXPRESS --output travail/geographie.json --livraison 2023-11-15
```

Les communes retenues sont celles de `data/geographie.json`. Pour en ajouter, fournir la liste complète avec `--communes 01032,13001,…`. Le script refuse d'écraser un fichier : contrôler la sortie, puis la copier dans `data/`.

Traitement : simplification topologique à 100 m en Lambert-93 (EPSG:2154), puis conversion en WGS84 (EPSG:4326), coordonnées arrondies à cinq décimales. Ces limites conviennent à un affichage régional, sans précision cadastrale.

Le script d'export provient du kit V006, où il a été validé avec QGIS 3.28.5. Seule l'écriture du fichier de sortie (JSON au lieu de JavaScript) a changé depuis ; elle n'a pas été réexécutée avec QGIS.
