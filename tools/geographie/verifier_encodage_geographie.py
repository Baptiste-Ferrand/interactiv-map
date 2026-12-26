"""Contrôle optionnel de la géographie ; Python standard, sans QGIS.

Adaptation de la relecture DBF utilisée pour COR-02 de V006. Ce script ne
corrige et ne réécrit aucune donnée. Il n'inspecte aucun fichier métier.
"""
import argparse
import hashlib
import json
import re
import sys
from pathlib import Path
if hasattr(sys.stdout, 'reconfigure'):
    sys.stdout.reconfigure(encoding='utf-8')

DEPARTEMENTS = {
    '01': 'Ain', '03': 'Allier', '04': 'Alpes-de-Haute-Provence',
    '05': 'Hautes-Alpes', '06': 'Alpes-Maritimes', '07': 'Ardèche',
    '13': 'Bouches-du-Rhône', '15': 'Cantal', '26': 'Drôme', '38': 'Isère',
    '42': 'Loire', '43': 'Haute-Loire', '63': 'Puy-de-Dôme', '69': 'Rhône',
    '73': 'Savoie', '74': 'Haute-Savoie', '83': 'Var', '84': 'Vaucluse',
}
REGIONS = {'84': 'Auvergne-Rhône-Alpes', '93': 'Provence-Alpes-Côte d’Azur'}
SUSPECT = re.compile(r'\u00c3|\u00c2|\u00c5[\u0153\u201c\u0080-\u00bf]|\ufffd|\u00e2[\u20ac\u0080-\u00bf]')


def require(condition, message):
    if not condition:
        raise ValueError(message)


def load_geography(path):
    """Lit data/geographie.json, ou un ancien fichier JS du kit V006."""
    text = Path(path).read_text(encoding='utf-8-sig')
    if Path(path).suffix == '.json':
        return json.loads(text)
    match = re.search(r'window\.FE_GEOGRAPHIE\s*=\s*(\{.*\})\s*;\s*$', text, re.S)
    require(match is not None, 'Affectation window.FE_GEOGRAPHIE absente ou invalide.')
    return json.loads(match.group(1))


def strings(value):
    if isinstance(value, str):
        yield value
    elif isinstance(value, list):
        for item in value:
            yield from strings(item)
    elif isinstance(value, dict):
        for item in value.values():
            yield from strings(item)


def read_dbf_names(source_dir, table, code_field):
    """Lit NOM et le code dans un DBF UTF-8 ; aucun pilote ni fichier écrit."""
    folder = Path(source_dir)
    encoding = (folder / (table + '.cpg')).read_text(encoding='ascii').strip().upper()
    require(encoding in ('UTF-8', 'UTF8', '65001'), table + ' : CPG différent de UTF-8.')
    raw = (folder / (table + '.dbf')).read_bytes()
    require(len(raw) >= 33, table + ' : en-tête DBF tronqué.')
    count = int.from_bytes(raw[4:8], 'little')
    header = int.from_bytes(raw[8:10], 'little')
    record_size = int.from_bytes(raw[10:12], 'little')
    require(header + count * record_size <= len(raw), table + ' : DBF tronqué.')
    fields, offset = [], 1
    for pos in range(32, header - 1, 32):
        descriptor = raw[pos:pos + 32]
        if descriptor[0] == 13:
            break
        name = descriptor[:11].split(b'\0')[0].decode('ascii')
        length = descriptor[16]
        fields.append((name, offset, length))
        offset += length
    require(offset == record_size, table + ' : taille de ligne incohérente.')
    require({'NOM', code_field} <= {field[0] for field in fields}, table + ' : champs absents.')
    names = {}
    for index in range(count):
        row = raw[header + index * record_size:header + (index + 1) * record_size]
        if row[:1] == b'*':
            continue
        values = {name: row[start:start + length].strip().decode('utf-8')
                  for name, start, length in fields if name in ('NOM', code_field)}
        require(values[code_field] not in names, table + ' : code dupliqué.')
        names[values[code_field]] = values['NOM']
    return names


def verify(geo, source_dir=None):
    regions = {f['properties']['code']: f['properties']['nom'] for f in geo['regions']['features']}
    departments = {f['properties']['code']: f['properties']['nom'] for f in geo['departements']['features']}
    require(len(geo['regions']['features']) == 2 and regions == REGIONS, 'Régions ou libellés différents du périmètre AURA–PACA.')
    require(len(geo['departements']['features']) == 18 and departments == DEPARTEMENTS, 'Départements ou libellés incorrects.')
    require(not any(SUSPECT.search(s) for s in strings(geo)), 'Motif de caractères corrompus détecté.')
    for table in ('communes', 'villes'):
        entries = geo[table]
        require(len(entries) == len({c['code'] for c in entries}), table + ' : codes dupliqués.')
        for entry in entries:
            require(re.fullmatch(r'\d{5}', entry['code']) is not None, table + ' : code INSEE non textuel sur cinq chiffres.')
            require(entry['departement'] in DEPARTEMENTS and entry['region'] in REGIONS, table + ' : rattachement inconnu.')
            require(len(entry['coordonnees']) == 2 and all(isinstance(v, (int, float)) for v in entry['coordonnees']), table + ' : coordonnées invalides.')
    result = {'etat': 'PASS', 'utf8': True, 'regions': 2, 'departements': 18,
              'villes': len(geo['villes']), 'communes': len(geo['communes']),
              'comparaison_dbf': source_dir is not None, 'modification_source': False}
    if source_dir is not None:
        dep_names = read_dbf_names(source_dir, 'DEPARTEMENT', 'INSEE_DEP')
        commune_names = read_dbf_names(source_dir, 'COMMUNE', 'INSEE_COM')
        for code, name in departments.items():
            require(dep_names.get(code) == name, 'Nom département différent du DBF : ' + code)
        for table in ('communes', 'villes'):
            for entry in geo[table]:
                require(commune_names.get(entry['code']) == entry['nom'], 'Nom différent du DBF : ' + entry['code'])
        result['noms_dbf_concordants'] = len(departments) + len(geo['communes']) + len(geo['villes'])
    return result


def main():
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument('--geographie', type=Path, required=True, help='Fichier geographie.json à contrôler.')
    parser.add_argument('--source-dir', type=Path, help='Facultatif : dossier des DBF/CPG publics ADMIN EXPRESS.')
    parser.add_argument('--report', type=Path, help='Facultatif : nouveau fichier JSON de contrôle, sans chemins locaux.')
    args = parser.parse_args()
    if args.report:
        require(not args.report.exists(), 'Le rapport existe déjà ; choisir une nouvelle sortie.')
    result = verify(load_geography(args.geographie), args.source_dir)
    result['sha256_geographie'] = hashlib.sha256(args.geographie.read_bytes()).hexdigest()
    text = json.dumps(result, ensure_ascii=False, indent=2)
    if args.report:
        args.report.parent.mkdir(parents=True, exist_ok=True)
        with args.report.open('x', encoding='utf-8', newline='\n') as handle:
            handle.write(text + '\n')
    print(text)


if __name__ == '__main__':
    main()
