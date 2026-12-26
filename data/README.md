# Données

| Fichier             | Contenu                                                                                 |
| ------------------- | --------------------------------------------------------------------------------------- |
| `config.json`       | Mode et liste ordonnée des unités affichées (`selectionRegiments`)                      |
| `regiments.json`    | Unités (« regiment » est le nom technique historique)                                   |
| `metiers.json`      | Fiches métiers                                                                          |
| `postes.json`       | Associations entre unités et métiers, et non un nombre de postes ouverts                |
| `geographie.json`   | Régions, départements, villes repères et communes (IGN, WGS84, longitude puis latitude) |
| `presentation.json` | Modèles graphiques, réservés au mode documentaire                                       |

Le jeu livré est celui de la V006, sans modification : 21 unités, 63 métiers et 63 associations fictifs, sur 18 communes. Les types sont décrits dans `src/types/catalogue.ts`.

Toute modification est contrôlée à la compilation : identifiants uniques, champs requis, relations existantes, médias locaux, séparation du réel et du fictif. Une anomalie interrompt la compilation avec un message explicite. `tests/reference.test.ts` signale aussi tout écart avec le jeu V006 : adapter les empreintes si le changement est voulu.

Les codes INSEE et les départements restent des chaînes : `"01032"`, jamais `1032`.

## Ajouter une photo, un insigne ou un PDF

Placer le fichier dans `data/assets/images/` ou `data/assets/documents/`, puis indiquer son chemin dans la fiche, par exemple `"photo": "assets/images/unite-01.jpg"`. Seuls les médias référencés par une fiche retenue sont publiés avec le site.

## Modes

Le mode se choisit avec la variable `FE_MODE` à la compilation (ou `docker compose build --build-arg FE_MODE=…`).

| `FE_MODE`           | Usage                                   | Condition                                       |
| ------------------- | --------------------------------------- | ----------------------------------------------- |
| `demo` (par défaut) | Démonstration publique                  | Données exclusivement fictives                  |
| `documentaire`      | Aperçu interne, **à ne jamais exposer** | Données réelles, `config.mode` à `documentaire` |
| `publication`       | Diffusion                               | Exactement neuf unités autorisées               |

En publication, chaque unité doit être active, non fictive, autorisée (`publication_autorisee`), avec un repère confirmé et un texte approuvé (`texteCommunication`). Chaque média exige un visa (`photoAutorisee`, `insigneAutorise`, `pdfAutorise`) et un crédit (`photoCredit`…). Une liste blanche ne laisse passer que les champs prévus : notes internes, unités non retenues et modèles sont absents du site compilé.
