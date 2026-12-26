"""Reconstruction optionnelle du fond public AURA–PACA avec PyQGIS.

Adaptation paramétrée du traitement géographique utilisé en INTERACTIF-002,
avec la prévention UTF-8 issue de COR-02/V006. Aucune donnée d'unité n'est lue.
Exécuter dans l'environnement Python fourni/configuré par QGIS ; pas avec pip.
Les données géographiques du SDK fonctionnent sans exécuter ce traitement.
"""
import argparse
import gc
import hashlib
import json
import os
import sys
import tempfile
from pathlib import Path
sys.dont_write_bytecode = True
if hasattr(sys.stdout, 'reconfigure'):
    sys.stdout.reconfigure(encoding='utf-8')
from verifier_encodage_geographie import REGIONS, load_geography, require, verify

EXPECTED = {'84': {'01', '03', '07', '15', '26', '38', '42', '43', '63', '69', '73', '74'},
            '93': {'04', '05', '06', '13', '83', '84'}}
CITIES = {'01053': 'Bourg-en-Bresse', '03190': 'Moulins', '07186': 'Privas',
          '15014': 'Aurillac', '26362': 'Valence', '38185': 'Grenoble',
          '42218': 'Saint-Étienne', '43157': 'Le Puy-en-Velay',
          '63113': 'Clermont-Ferrand', '69123': 'Lyon', '73065': 'Chambéry',
          '74010': 'Annecy', '04070': 'Digne-les-Bains', '05061': 'Gap',
          '06088': 'Nice', '13055': 'Marseille', '83137': 'Toulon',
          '84007': 'Avignon', '13001': 'Aix-en-Provence'}
TABLES = ('REGION', 'DEPARTEMENT', 'CHFLIEU_COMMUNE', 'COMMUNE')


def fingerprints(source):
    # Les clés sont des noms publics de fichiers, jamais des chemins personnels.
    return {p.name: hashlib.sha256(p.read_bytes()).hexdigest()
            for name in TABLES for p in sorted(source.glob(name + '.*')) if p.is_file()}


def build(args, selected):
    from qgis.core import (Qgis, QgsCoordinateReferenceSystem, QgsCoordinateTransform,
                           QgsFeatureRequest, QgsGeometry, QgsProject, QgsVectorLayer)
    from osgeo import gdal, ogr
    # Configuration limitée au processus ; aucune préférence de QGIS utilisateur.
    gdal.SetConfigOption('SHAPE_ENCODING', 'UTF-8')
    options = QgsVectorLayer.LayerOptions()
    options.forceReadOnly = True
    layers = {}
    for name in TABLES:
        cpg = (args.source_dir / (name + '.cpg')).read_text(encoding='ascii').strip().upper()
        require(cpg in ('UTF-8', 'UTF8', '65001'), name + ' : source non déclarée UTF-8.')
        layer = QgsVectorLayer(str(args.source_dir / (name + '.shp')), name, 'ogr', options)
        require(layer.isValid(), name + ' : couche illisible.')
        layer.setProviderEncoding('UTF-8')
        require(layer.dataProvider().encoding().upper().replace('-', '') == 'UTF8', name + ' : UTF-8 non appliqué.')
        require(layer.crs().authid() in ('EPSG:2154', 'IGNF:LAMB93'), name + ' : Lambert-93 attendu.')
        layers[name] = layer
    transform = QgsCoordinateTransform(layers['REGION'].crs(), QgsCoordinateReferenceSystem('EPSG:4326'), QgsProject.instance())
    checks = []

    def lonlat(geometry):
        out = QgsGeometry(geometry)
        out.transform(transform)
        return json.loads(out.asJson(5))

    def feature(geometry, properties):
        return {'type': 'Feature', 'properties': properties, 'geometry': lonlat(geometry)}

    def simplify(geometry, level, code):
        require(geometry.isGeosValid(), level + '/' + code + ' : source invalide.')
        raw = ogr.CreateGeometryFromWkb(bytes(geometry.asWkb())).SimplifyPreserveTopology(100)
        require(raw is not None, level + '/' + code + ' : simplification échouée.')
        simple = QgsGeometry()
        simple.fromWkb(bytes(raw.ExportToWkb()))
        repaired = not simple.isGeosValid()
        if repaired:
            simple = simple.makeValid()
        require(not simple.isEmpty() and simple.isGeosValid(), level + '/' + code + ' : résultat invalide.')
        delta = 100 * abs(simple.area() - geometry.area()) / geometry.area()
        require(delta < 0.25, level + '/' + code + ' : écart surfacique >= 0,25 %.')
        checks.append({'niveau': level, 'code': code, 'ecart_surface_pourcent': round(delta, 6),
                       'valide': True, 'validite_retablie_apres_simplification': repaired})
        return simple

    regions, departments, cities = [], [], []
    reg_geoms, dep_geoms = {}, {}
    seen = {key: set() for key in REGIONS}
    for item in layers['REGION'].getFeatures():
        code = str(item['INSEE_REG'])
        if code in REGIONS:
            reg_geoms[code] = QgsGeometry(item.geometry())
            regions.append(feature(simplify(item.geometry(), 'region', code), {'code': code, 'nom': REGIONS[code]}))
    for item in layers['DEPARTEMENT'].getFeatures():
        code, region = str(item['INSEE_DEP']), str(item['INSEE_REG'])
        if region not in REGIONS:
            continue
        seen[region].add(code)
        geometry = item.geometry()
        dep_geoms[code] = QgsGeometry(geometry)
        properties = {'code': code, 'nom': str(item['NOM']), 'region': region,
                      'etiquette': lonlat(geometry.pointOnSurface())['coordinates']}
        departments.append(feature(simplify(geometry, 'departement', code), properties))
    require(seen == EXPECTED and len(regions) == 2 and len(departments) == 18, 'Périmètre AURA–PACA incomplet.')
    city_filter = '"INSEE_COM" IN (' + ','.join("'" + code + "'" for code in CITIES) + ')'
    city_polygons = {str(f['INSEE_COM']): QgsGeometry(f.geometry())
                     for f in layers['COMMUNE'].getFeatures(QgsFeatureRequest().setFilterExpression(city_filter))}
    for item in layers['CHFLIEU_COMMUNE'].getFeatures(QgsFeatureRequest().setFilterExpression(city_filter)):
        code = str(item['INSEE_COM'])
        geometry, dep = item.geometry(), code[:2]
        require(geometry.intersects(city_polygons[code]) and geometry.intersects(dep_geoms[dep]), 'Chef-lieu hors territoire : ' + code)
        region = next(key for key in EXPECTED if dep in EXPECTED[key])
        cities.append({'code': code, 'nom': CITIES[code], 'departement': dep, 'region': region,
                       'coordonnees': lonlat(geometry)['coordinates'],
                       'precision': 'Chef-lieu communal public IGN 2023 ; aucune emprise militaire'})
    require({c['code'] for c in cities} == set(CITIES), 'Villes repères incomplètes.')
    catalogue = {str(f['INSEE_COM']): {'code': str(f['INSEE_COM']), 'nom': str(f['NOM']),
                 'departement': str(f['INSEE_DEP']), 'region': str(f['INSEE_REG'])}
                 for f in layers['COMMUNE'].getFeatures(QgsFeatureRequest().setFilterExpression(
                     '"INSEE_REG" IN (\'84\',\'93\')').setFlags(QgsFeatureRequest.NoGeometry))}
    require(selected <= catalogue.keys(), 'Commune demandée absente du périmètre public.')
    communes = []
    for item in layers['CHFLIEU_COMMUNE'].getFeatures():
        code = str(item['INSEE_COM'])
        if code not in selected:
            continue
        commune = catalogue[code]
        require(item.geometry().intersects(dep_geoms[commune['departement']]), 'Repère hors département : ' + code)
        communes.append(dict(commune, coordonnees=lonlat(item.geometry())['coordinates']))
    require(len(communes) == len(selected) and {c['code'] for c in communes} == selected, 'Repères demandés incomplets ou dupliqués.')
    for region, geometry in reg_geoms.items():
        union = QgsGeometry.unaryUnion([g for dep, g in dep_geoms.items() if dep in EXPECTED[region]])
        mismatch = 100 * geometry.symDifference(union).area() / geometry.area()
        require(mismatch < 0.01, 'Couverture région/départements incohérente : ' + region)
    geo = {'source': {'producteur': 'IGN', 'produit': 'ADMIN EXPRESS', 'livraison': args.livraison,
                     'licence': 'Licence Ouverte Etalab 2.0', 'url': 'https://geoservices.ign.fr/adminexpress',
                     'projection_source': 'EPSG:2154', 'projection_export': 'EPSG:4326',
                     'simplification_metres': 100,
                     'precision_affichage': 'Limites généralisées pour une carte régionale, sans précision cadastrale'},
           'regions': {'type': 'FeatureCollection', 'features': regions},
           'departements': {'type': 'FeatureCollection', 'features': sorted(departments, key=lambda f: f['properties']['code'])},
           'villes': sorted(cities, key=lambda c: c['nom']),
           'communes': sorted(communes, key=lambda c: c['code'])}
    # Le millésime des chefs-lieux est une provenance, jamais une date inventée.
    if args.livraison != '2023-11-15':
        for city in geo['villes']:
            city['precision'] = 'Chef-lieu communal public IGN ' + args.livraison + ' ; aucune emprise militaire'
    text_check = verify(geo, args.source_dir)
    report = dict(text_check, controle_geometries=checks,
                  chefs_lieux_dans_communes=True, departements_couvrent_regions=True,
                  selection_communes=sorted(selected), livraison=args.livraison,
                  versions={'python': sys.version.split()[0], 'qgis': Qgis.QGIS_VERSION,
                            'gdal': gdal.VersionInfo('RELEASE_NAME')})
    return geo, report


def main():
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument('--source-dir', type=Path, required=True, help='Dossier public contenant REGION/DEPARTEMENT/COMMUNE/CHFLIEU_COMMUNE en SHP Lambert-93.')
    parser.add_argument('--output', type=Path, required=True, help='Nouveau fichier JS ; refus d’écraser une sortie.')
    parser.add_argument('--livraison', required=True, help='Date effective de livraison IGN, AAAA-MM-JJ.')
    parser.add_argument('--qgis-prefix', type=Path, help='Facultatif : préfixe QGIS si non configuré par son environnement Python.')
    selection = parser.add_mutually_exclusive_group()
    selection.add_argument('--selection-geographie', type=Path, help='Lire seulement les codes de communes dans un FE_GEOGRAPHIE existant.')
    selection.add_argument('--communes', help='Codes INSEE séparés par des virgules ; aucune coordonnée saisie à la main.')
    args = parser.parse_args()
    from datetime import date
    date.fromisoformat(args.livraison)
    args.source_dir = args.source_dir.resolve()
    args.output = args.output.resolve()
    report_path = args.output.with_suffix('.controle.json')
    require(args.source_dir.is_dir(), 'Dossier source absent.')
    require(not args.output.exists() and not report_path.exists(), 'Une sortie existe déjà ; choisir un nouveau nom.')
    require(args.source_dir not in args.output.parents, 'La sortie doit rester hors des sources IGN.')
    if args.communes:
        selected = set(args.communes.split(','))
    else:
        reference = args.selection_geographie or Path(__file__).resolve().parents[1] / '02_DONNEES_DEMONSTRATION/geographie.js'
        selected = {c['code'] for c in load_geography(reference)['communes']}
    import re
    require(bool(selected) and all(re.fullmatch(r'\d{5}', code) for code in selected), 'Codes communaux invalides.')
    before = fingerprints(args.source_dir)
    with tempfile.TemporaryDirectory(prefix='for_engagement_pyqgis_') as temporary:
        profile = Path(temporary)
        (profile / 'auth').mkdir()
        os.environ.update({'QT_QPA_PLATFORM': 'offscreen', 'QGIS_CUSTOM_CONFIG_PATH': str(profile),
                           'QGIS_OPTIONS_PATH': str(profile), 'QGIS_AUTH_DB_DIR_PATH': str(profile / 'auth'),
                           'PROJ_NETWORK': 'OFF', 'GDAL_PAM_ENABLED': 'NO', 'SHAPE_ENCODING': 'UTF-8'})
        from qgis.PyQt.QtCore import QCoreApplication, QSettings
        from qgis.core import QgsApplication, QgsProject
        QSettings.setDefaultFormat(QSettings.IniFormat)
        QSettings.setPath(QSettings.IniFormat, QSettings.UserScope, str(profile))
        QSettings.setPath(QSettings.IniFormat, QSettings.SystemScope, str(profile))
        QCoreApplication.setOrganizationName('FOR_ENGAGEMENT_SDK')
        QCoreApplication.setApplicationName('Geographie_optionnelle')
        if args.qgis_prefix:
            QgsApplication.setPrefixPath(str(args.qgis_prefix), True)
        app = QgsApplication([], False, str(profile))
        app.initQgis()
        try:
            geo, report = build(args, selected)
        finally:
            QgsProject.instance().clear()
            gc.collect()
            app.exitQgis()
    require(fingerprints(args.source_dir) == before, 'Empreintes des sources modifiées.')
    output = '/* Données publiques IGN 2023 ; chargement local sans fetch. */\nwindow.FE_GEOGRAPHIE = ' + json.dumps(geo, ensure_ascii=False, separators=(',', ':')) + ';\n'
    if args.livraison != '2023-11-15':
        output = output.replace('IGN 2023', 'IGN ' + args.livraison, 1)
    args.output.parent.mkdir(parents=True, exist_ok=True)
    with args.output.open('x', encoding='utf-8', newline='\n') as handle:
        handle.write(output)
    report.update(sources_inchangees_sha256=before, octets_geographie=args.output.stat().st_size,
                  sha256_geographie=hashlib.sha256(args.output.read_bytes()).hexdigest())
    with report_path.open('x', encoding='utf-8', newline='\n') as handle:
        json.dump(report, handle, ensure_ascii=False, indent=2)
        handle.write('\n')
    print(json.dumps({key: report[key] for key in ('etat', 'regions', 'departements', 'villes', 'communes', 'octets_geographie', 'versions')}))


if __name__ == '__main__':
    main()
