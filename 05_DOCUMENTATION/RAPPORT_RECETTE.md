# Constitution et recette du SDK V006

**Date : 8 décembre 2026 — INTERACTIF-007.**

## Résultat

Le kit contient les six répertoires demandés, les sources modifiables, un jeu entièrement fictif, le générateur Node.js, deux scripts géographiques Python/PyQGIS optionnels, les tests, la documentation technique et le HTML autonome. Il est destiné à la revue de code extérieure ; aucune publication en ligne ni aucun envoi automatique n’a été effectué.

La référence V006 validée et les versions historiques sont restées strictement inchangées. Le contrôle interne compare les 346 fichiers de référence par SHA-256 avant et après constitution. Ce manifeste interne, qui contient des chemins du poste, est conservé séparément et n’est pas livré dans le SDK.

## Conservation et adaptations

- 18 composants applicatifs, graphiques et Leaflet conservés à l’identique de V006 ; empreintes relatives dans `04_TESTS/reference_v006_sha256.json`.
- Jeu de 21 unités fictives, 63 métiers fictifs et 63 associations fictives, sur 18 repères communaux publics. Aucun nom réel d’unité, contenu métier interne ou chemin personnel dans les fichiers distribués.
- Trois titres métiers par unité avec des identifiants distincts. Le mode démonstration existant conserve ses mentions fictives et son filtre par famille ; il ne prétend pas être le vivier documentaire validé.
- Les modèles documentaires provisoires sont fournis séparément dans `presentation.js`, documentés et testés en mémoire. Aucun statut fictif ou visa n’a été falsifié pour les activer.
- Adaptations du générateur limitées aux chemins relatifs du SDK, à la sortie de démonstration et à la provenance expurgée du vivier réel. La fonction de sélection et les garde-fous de publication sont identiques à V006.
- Les scripts géographiques reprennent les traitements utiles, avec paramètres explicites, encodage UTF-8 et profils temporaires. Les scripts d’installation propres au poste et les archives professionnelles sont exclus.

## Contrôles exécutés

| Contrôle | Résultat observé |
|---|---|
| Archive extraite dans un dossier indépendant | PASS ; entrées du manifeste vérifiées par empreinte |
| Tests Node depuis l’extraction | **45/45 PASS**, Node.js 24.22.3 ; aucune dépendance npm |
| Régénération avec les seuls fichiers extraits | **875 392 octets**, exactement identiques à l’HTML livré |
| Intégrité du code et du graphisme | 18 composants identiques à V006 ; aucune réécriture du moteur |
| Données et relations | 21 unités / 63 métiers / 63 associations fictifs, sans orphelin ni doublon actif |
| Carte et filtres | 21 unités / 18 points ; AURA 10 / 8 ; PACA 11 / 10 |
| Projet source dans le navigateur | Chargement des ressources relatives, regroupement Béligneux, fiches, trois métiers et retours, notice d’exclusion du vivier et sources vérifiés |
| HTML régénéré dans le navigateur | 21 fiches et 63 parcours métiers avec retour vérifiés ; filtres combinés, zoom et vue initiale vérifiés |
| Conservation de l’état | PACA + Marseille + Technique : une unité ; recherche et filtres conservés après passage par une fiche métier |
| Médias et licences | SVG incorporés décodés, licence Leaflet et attribution IGN présentes |
| Console du navigateur | Aucune erreur ni alerte capturée pendant les parcours |
| Navigation après arrêt de l’aperçu HTTP | Recherche Annecy, ouverture de l’unité et du métier Cuisinier, image et retour opérationnels |
| Publication | Jeu fictif rejeté ; scénario positif de neuf unités testé uniquement en mémoire ; données non autorisées et modèles exclus physiquement |
| Scan de diffusion | Aucune identité documentaire réelle ni chemin du poste détecté dans le contenu distribué ; vérification interne séparée de la recette portable |
| Vérificateur Python après extraction | PASS, sans QGIS ni sources IGN supplémentaires |
| Noms comparés aux DBF IGN publics | 55 concordances ; rejet d’un exemple de corruption injecté en mémoire |
| Reconstruction PyQGIS réelle | PASS avec QGIS 3.28.5-Firenze, Python 3.9.5, GDAL 3.6.3 ; objet JSON identique à la géographie fournie |
| Préservation des sources SIG | 20 fichiers IGN contrôlés par empreinte et inchangés |

Empreinte SHA-256 de la démonstration autonome :

```text
7d7f406c7a03858a628ebd44be21720baa1346f49fcb3ee0203ceef91ce052b2
```

Les détails reproductibles figurent dans `04_TESTS/resultats_tests.json`, `04_TESTS/recette_navigateur.json` et [GEOGRAPHIE.md](GEOGRAPHIE.md). Les captures montrent exclusivement les données fictives du SDK :

![Carte de démonstration autonome](captures/01_demo_autonome.jpg)

![Fiche et métiers fictifs](captures/02_fiche_demo.jpg)

## Limites de la recette

L’agent a consulté les sources extraites et le HTML régénéré par un aperçu HTTP local temporaire, arrêté après les essais. L’ouverture directe par double-clic en `file://`, hors connexion sur le poste destinataire, n’a pas été exécutée par l’agent : elle reste une validation humaine. Le fonctionnement hors connexion des versions originales a été validé par le directeur ; cette validation ne doit pas être présentée comme une recette humaine de ce nouveau kit fictif.

Les navigateurs Edge, Chrome, Firefox et Safari n’ont pas été testés séparément. Aucun test de ce kit sur Linux, macOS ou téléphone physique n’est revendiqué. La génération Node est déterministe sur l’environnement testé ; la reconstruction SIG peut varier selon les versions de QGIS/GDAL/GEOS/PROJ ou la livraison IGN. Les dépendances SIG ne sont nécessaires qu’à l’étape optionnelle, jamais à l’ouverture du HTML.

Le kit documente les mécanismes de filtrage et les limites observées ; il ne constitue pas un audit de sécurité exhaustif, une signature du code ou une autorisation générale de redistribution. Aucune licence n’a été attribuée au code propre sans décision du titulaire ; les licences tiers restent présentes et applicables.
