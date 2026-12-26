# Géographie publique et reconstruction optionnelle

## Ce qui est fourni

`02_DONNEES_DEMONSTRATION/geographie.js` contient le fond public utilisé par V006 : deux régions, 18 départements, 19 villes repères et les 18 chefs-lieux communaux nécessaires au jeu fictif du SDK. Les géométries, coordonnées et styles ne sont pas recalculés pour la préparation du kit. Le catalogue communal est limité aux codes utiles à la démonstration ; aucun positionnement d'emprise militaire n'est fourni.

Le fichier est une affectation JavaScript classique de l'objet JSON `window.FE_GEOGRAPHIE`. Cette forme permet son chargement sous `file://` sans `fetch` ni serveur. Le générateur Node.js incorpore ensuite l'objet dans le HTML autonome. **La démonstration et la génération du HTML ne nécessitent ni Python ni QGIS.**

Provenance du fond : IGN, ADMIN EXPRESS, livraison du **15 novembre 2023**, source Lambert-93 (EPSG:2154 ; alias IGNF:LAMB93), export WGS84 (EPSG:4326), simplification topologique de 100 mètres et coordonnées arrondies à cinq décimales. Ces limites sont destinées à l'affichage régional, sans précision cadastrale. Les points sont des chefs-lieux communaux publics. Aucun service de tuiles n'est nécessaire.

## Origine et périmètre des scripts

Les deux scripts sont des adaptations portables des traitements effectivement employés dans le projet ; ils ne sont pas des copies intégrales des scripts d'atelier.

| Script du SDK | Origine et rôle | Dépendances |
|---|---|---|
| `03_GENERATEUR/exporter_geographie_pyqgis.py` | Extraction publique réalisée pour INTERACTIF-002, paramétrée pour un dossier source externe et une sélection de codes ; prévention du défaut UTF-8 corrigé dans V006 | Python fourni/configuré par QGIS ; PyQGIS et ses dépendances GDAL/OGR, GEOS, PROJ et Qt |
| `03_GENERATEUR/verifier_encodage_geographie.py` | Relecture des attributs DBF employée pour COR-02/V006 ; vérification sans correction, sans lecture des unités | Python 3.9 ou supérieur, bibliothèque standard uniquement |

Le script PyQGIS importe le vérificateur situé dans le même dossier. Aucun paquet `pip` ou `npm` supplémentaire n'est requis pour ces deux scripts. Ne pas installer un paquet tiers nommé `qgis` avec `pip` : utiliser l'environnement Python livré ou configuré avec QGIS. Les bibliothèques SIG ne sont pas redistribuées dans le SDK.

Les scripts d'installation et de sauvegarde internes, les paramètres spécifiques à un poste et les corrections documentaires des unités ne sont pas nécessaires à cette reconstruction et sont exclus du kit.

## Vérification sans QGIS

Toutes les commandes ci-dessous sont lancées depuis la racine extraite du SDK. Les sorties de contrôle sont nouvelles ; les scripts refusent d'écraser un fichier existant.

```text
python 03_GENERATEUR/verifier_encodage_geographie.py --geographie 02_DONNEES_DEMONSTRATION/geographie.js --report travail/encodage.json
```

Ce contrôle vérifie la lecture UTF-8, les 18 noms de départements, les deux noms de régions, les codes textuels, les doublons, les rattachements et les motifs usuels de caractères corrompus. Il ne prouve pas à lui seul la qualité géométrique ou l'exactitude de toutes les données d'une nouvelle livraison.

Pour comparer également les noms aux tables IGN originales, fournir le dossier contenant `DEPARTEMENT.dbf`, `DEPARTEMENT.cpg`, `COMMUNE.dbf` et `COMMUNE.cpg` :

```text
python 03_GENERATEUR/verifier_encodage_geographie.py --geographie 02_DONNEES_DEMONSTRATION/geographie.js --source-dir "CHEMIN_VERS_ADMIN_EXPRESS_SHP" --report travail/encodage_dbf.json
```

`CHEMIN_VERS_ADMIN_EXPRESS_SHP` est un emplacement à renseigner par le développeur, pas une dépendance à un poste d'origine. Le contrôle utilise les codes INSEE pour comparer les noms, sans exécuter QGIS et sans modifier les DBF.

## Reconstruction avec PyQGIS

Cette étape est optionnelle. Pour reconstruire le fond de référence, obtenir la même livraison publique ADMIN EXPRESS du 15 novembre 2023. Les sources SHP complètes ne sont pas incluses dans le SDK. Le dossier source doit contenir les ensembles `REGION`, `DEPARTEMENT`, `COMMUNE` et `CHFLIEU_COMMUNE`, avec leurs fichiers SHP, SHX, DBF, PRJ et CPG UTF-8.

Lancer la commande suivante avec **le Python de QGIS**. Sous Windows, utiliser le terminal fourni/configuré avec QGIS ou son script `python-qgis-ltr.bat` selon l'installation. Sous les autres systèmes, utiliser l'environnement PyQGIS configuré par l'installation locale. Aucun lanceur supplémentaire n'est fourni.

```text
python 03_GENERATEUR/exporter_geographie_pyqgis.py --source-dir "CHEMIN_VERS_ADMIN_EXPRESS_SHP" --output travail/geographie_reconstruite.js --livraison 2023-11-15 --selection-geographie 02_DONNEES_DEMONSTRATION/geographie.js
```

Si nécessaire, compléter avec `--qgis-prefix "PREFIXE_INSTALLATION_QGIS"`. Ce paramètre renseigne QGIS ; il ne remplace pas la configuration du chemin d'importation Python et des bibliothèques natives fournie par l'environnement QGIS.

À défaut de `--selection-geographie`, la sélection utilise les communes du fichier géographique fourni dans le SDK. Il est également possible de fournir une liste explicite avec `--communes 01032,13001` ; cette option remplace la sélection par fichier et ne crée aucune coordonnée. Les deux options de sélection sont mutuellement exclusives. Les deux régions, 18 départements et 19 villes repères restent le périmètre fixe du fond.

Le script impose `SHAPE_ENCODING=UTF-8` pour GDAL/OGR et `setProviderEncoding("UTF-8")` pour chaque couche QGIS avant la lecture des attributs. Les CPG doivent annoncer UTF-8. Il utilise un profil QGIS temporaire isolé, des couches en lecture seule et désactive les téléchargements PROJ. Ces réglages ne concernent que son processus. Il refuse de placer la sortie dans le dossier source.

Contrôles avant écriture :

- Deux régions et 18 départements attendus, sans omission ni doublon.
- Géométries initiales et finales valides ; correction topologique en mémoire si nécessaire après simplification.
- Écart de surface inférieur à 0,25 % pour chaque polygone simplifié.
- Couverture de chaque région par ses départements avec écart inférieur à 0,01 %.
- Chaque ville repère dans sa commune et son département ; chaque chef-lieu demandé dans son département.
- Présence unique de chaque code communal sélectionné.
- Orthographe des noms comparée directement aux DBF UTF-8.
- Empreintes SHA-256 des fichiers sources identiques avant/après.

Les seules sorties sont le JavaScript demandé et le fichier voisin `geographie_reconstruite.controle.json`. Le rapport contient les versions logicielles, les contrôles et les empreintes des fichiers IGN identifiés par leurs seuls noms publics ; il ne contient aucun chemin personnel. Il ne faut pas changer arbitrairement `--livraison` : ce champ doit décrire les sources réellement utilisées. Une édition différente exige un contrôle de compatibilité des codes et peut produire des positions ou limites différentes.

## Contrôles réellement exécutés pour ce kit

Contrôles réalisés le 8 décembre 2026 dans un dossier de recette indépendant, sans modifier la référence V006 :

| Contrôle | Résultat observé |
|---|---|
| Vérificateur Python standard contre les DBF IGN publics | PASS, Python 3.12.16 |
| Noms comparés aux DBF | 55 concordances : 18 départements, 19 villes et 18 communes ; certains lieux sont présents dans deux collections |
| Injection en mémoire d'un libellé de département mal décodé | Rejet effectif ; aucune source réécrite |
| Export réel par PyQGIS | PASS, QGIS 3.28.5-Firenze, Python 3.9.5, GDAL 3.6.3 |
| Résultat géographique | 2 régions, 18 départements, 19 villes, 18 communes |
| Intégrité des sources publiques | 20 fichiers contrôlés par empreinte, inchangés |
| Écart maximal de surface après simplification | 0,048358 %, sous le seuil de 0,25 % |
| Validité rétablie après simplification | Région 93 ; départements 06, 13 et 83, comme dans le traitement historique |
| Comparaison des objets JSON reconstruits et préembarqués | Égalité complète observée, géométries et coordonnées comprises |

Le JavaScript reconstruit pèse **593 368 octets**. Le fichier de données du SDK est formaté avec indentation pour la revue de code ; leurs objets sont identiques, mais leurs octets diffèrent à cause de cette présentation. SHA-256 de l'export compact contrôlé : `9ed7f1e7ecd321e153bed699a023b2315496691d5cd61ec5be0928a3aa24f8b3`.

Cette égalité a été observée sur l'environnement indiqué. Une identité binaire n'est pas garantie entre versions de QGIS/GDAL/GEOS/PROJ : ordre des sommets, réparations géométriques ou transformations peuvent varier. L'exécution sur Linux/macOS, avec d'autres versions de QGIS ou avec une nouvelle livraison IGN n'a pas été testée dans cette recette. Le HTML de démonstration continue d'utiliser son fond préembarqué indépendamment de ces reconstructions optionnelles.

## Sources et licences

- **Géographie** : IGN, ADMIN EXPRESS, livraison du 15 novembre 2023, Licence Ouverte Etalab 2.0. Conserver cette attribution, la date de livraison et la description des transformations. [Page du produit IGN](https://geoservices.ign.fr/adminexpress) — Internet requis.
- **Leaflet** : version 1.9.4, BSD 2-Clause ; le texte de licence tiers reste livré avec la bibliothèque dans le code source. Les scripts géographiques ne changent pas cette licence.
- **Code propre et adaptations du projet** : aucune nouvelle licence n'est attribuée par ce document ; se référer à la décision du titulaire des droits. La licence des données IGN ne constitue pas une licence du moteur applicatif.
- **Documentation des API utilisées** : [QGIS 3.28, QgsVectorLayer](https://api.qgis.org/api/3.28/classQgsVectorLayer.html) et [GDAL, pilote Shapefile/DBF](https://gdal.org/en/stable/drivers/vector/shapefile.html) — Internet requis.

Ces liens servent à la provenance et à la documentation. Aucun accès réseau à ces sites n'est nécessaire pour consulter la démonstration, générer son monofichier ou exécuter les scripts sur des données locales déjà disponibles.
