import licenceLeaflet from 'leaflet/LICENSE?raw';
import { useEffect } from 'react';
import { Link, useLocation } from 'react-router';
import { useCatalogue } from '../context/catalogue';
import { chemins } from '../lib/routes';

/** Provenance des données, mentions obligatoires et licences. */
export function SourcesPage() {
  const catalogue = useCatalogue();
  const { search } = useLocation();
  const demo = catalogue.mode === 'demonstration';
  const credits = [
    ...catalogue.unites.flatMap((r) => [
      [r.nom, 'photographie', r.photoCredit],
      [r.nom, 'insigne', r.insigneCredit],
    ]),
    ...catalogue.metiers.flatMap((m) => [
      [m.titre, 'photographie', m.photoCredit],
      [m.titre, 'document', m.pdfCredit],
    ]),
  ].filter(([, , credit]) => credit);

  useEffect(() => {
    document.title = 'Sources et licences · FOR ENGAGEMENT';
    window.scrollTo(0, 0);
  }, []);

  return (
    <main className="doc">
      <p>
        <Link to={{ pathname: chemins.accueil, search }}>Revenir à la carte</Link>
      </p>
      <h1>Sources et licences</h1>
      {demo && (
        <p className="note">
          Ce site présente uniquement des unités, métiers et associations fictifs, sur un fond
          géographique public. Il ne constitue aucune offre de recrutement.
        </p>
      )}
      <h2>Géographie publique</h2>
      <p>
        IGN ADMIN EXPRESS, édition du 15 novembre 2023 : deux régions, 18 départements, villes et
        chefs-lieux communaux publics. Projection d’origine Lambert-93 (EPSG:2154), export en
        longitude/latitude WGS84 (EPSG:4326), limites généralisées à 100 mètres pour une carte
        régionale. Les points ne représentent aucune emprise militaire précise.
      </p>
      <p>
        Réutilisation sous Licence Ouverte Etalab 2.0.{' '}
        <a href="https://geoservices.ign.fr/adminexpress" target="_blank" rel="noopener noreferrer">
          Source IGN
        </a>{' '}
        ·{' '}
        <a
          href="https://www.etalab.gouv.fr/licence-ouverte-open-licence/"
          target="_blank"
          rel="noopener noreferrer"
        >
          Licence Ouverte
        </a>
        .
      </p>
      {demo && (
        <>
          <h2>Données et médias de démonstration</h2>
          <p>
            Les données fictives servent exclusivement à la démonstration des interactions. Les
            photographies et insignes sont des emplacements graphiques neutres ; ils ne sont pas des
            visuels officiels.
          </p>
        </>
      )}
      {credits.length > 0 && (
        <>
          <h2>Crédits des médias</h2>
          <ul>
            {credits.map(([nom, type, credit]) => (
              <li key={`${nom}-${type}-${credit}`}>
                {nom} — {type} : {credit}
              </li>
            ))}
          </ul>
        </>
      )}
      <h2>Code du projet</h2>
      <p>
        Aucune licence n’est attribuée au code propre de FOR ENGAGEMENT. Les modalités de
        réutilisation, modification et redistribution de ce code sont à convenir avec le titulaire
        des droits. Les licences des composants tiers restent applicables.
      </p>
      <h2>Fonctionnement et vie privée</h2>
      <p>
        Aucun compte, cookie, service externe ni police distante n’est nécessaire à la consultation
        : toutes les ressources sont servies par ce site. Les liens externes de cette page sont
        facultatifs.
      </p>
      <h2>Leaflet 1.9.4</h2>
      <p>Bibliothèque cartographique sous licence BSD à deux clauses. Texte intégral :</p>
      <pre>{licenceLeaflet}</pre>
      <p>
        <a href="/licences-tierces.md">Licences de tous les composants tiers</a>
      </p>
    </main>
  );
}
