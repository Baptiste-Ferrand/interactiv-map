# Modèle des données de démonstration

Les fichiers `.js` contiennent du JSON affecté à `window.FE_CONFIG`, `FE_GEOGRAPHIE`, `FE_REGIMENTS`, `FE_METIERS`, `FE_POSTES` ou `FE_PRESENTATION`. Ils ne constituent pas des modules ES. Leur ordre de chargement précède les scripts du modèle, des panneaux et de la carte.

## Tables et champs

| Entité | Identité / relations | Champs structurants |
|---|---|---|
| Config | `selectionRegiments`: liste d’identifiants d’unités | `mode`, `version`, `titre`, `publicationPrete` |
| Unité | `id`, `commune` → commune publique | `nom`, `sigle`, `categorie`, `region`, `departement`, `repereConfirme`, `presentation`, `photo`, `insigne`, `actif`, `fictif`, `publication_autorisee` |
| Métier | `id` | `titre`, `famille`, `accroche`, `description`, `activites[]`, `qualites[]`, `formation`, `conditionsAcces`, `photo`, `pdf`, `actif`, `fictif`, `publication_autorisee` |
| Association | `id`, `regiment` → unité, `metier` → métier | `actif`, `fictif`, `validee`, `precision` |
| Modèle de présentation | `presentation.exemples[].id`, aucun lien réel | `titre`, `famille`, `accroche`, `description`, `photo`, `pdf` |
| Commune publique | `code` INSEE | `nom`, `departement`, `region`, `coordonnees: [longitude, latitude]` |

Les champs `texteCommunication`, visas de médias et crédits servent à la préparation d’une publication autorisée. Leur absence ou leur valeur nulle dans ce jeu est intentionnelle. Une valeur indisponible ne doit pas être remplacée arbitrairement par un zéro ou un visa positif.

## Exemple relationnel

```json
{
  "unite": {"id":"demo-unite-01","commune":"01032","fictif":true,"publication_autorisee":false},
  "metier": {"id":"demo-metier-01-1","titre":"Cuisinier","fictif":true,"publication_autorisee":false},
  "association": {"id":"demo-association-01-1","regiment":"demo-unite-01","metier":"demo-metier-01-1","fictif":true,"validee":false}
}
```

Ce fragment illustre les clés ; les fichiers fournis contiennent les champs obligatoires complets. L’activation d’une ligne dans le jeu fictif permet sa consultation en démonstration, sans accorder de droit de publication.

## Invariants

- 21 identifiants `demo-unite-01` à `demo-unite-21` uniques.
- 63 identifiants métiers et 63 associations uniques ; trois liens actifs fictifs par unité.
- Aucune association orpheline ni paire active unité/métier dupliquée.
- Toutes les unités, tous les métiers et toutes les associations portent `fictif: true`.
- Les visas de publication sont faux et les associations ne sont pas validées.
- 21 unités regroupées sur 18 codes communaux ; 10 unités AURA et 11 PACA.
- Les codes INSEE restent des chaînes : `01032` ne devient jamais le nombre `1032`.
- Les modèles documentaires restent dans une table distincte ; ils sont ignorés en démonstration et exclus du mode publication.

## Géographie

`regions` et `departements` sont des GeoJSON FeatureCollections. Les propriétés départementales comprennent le code, le nom, la région et un point d’étiquette. `villes` contient les 19 labels urbains du fond, distincts des 18 communes utiles aux marqueurs de démonstration. Une ville visible n’implique pas la présence d’une unité.

Les coordonnées sont en EPSG:4326, ordre longitude/latitude ; Leaflet reçoit latitude/longitude lors de la construction de ses objets. Le fond provient d’ADMIN EXPRESS du 15 novembre 2023, en EPSG:2154, avec simplification à 100 m puis transformation. La provenance est conservée dans `geographie.source`.

La réduction de la liste des communes du SDK ne supprime aucun département, aucune région ni aucun label urbain. Les géométries, points et codes conservés sont identiques à la référence V006.
