import { useEffect } from 'react';
import { Link, useLocation } from 'react-router';
import { useAnnoncer } from '../../context/annonces';
import { useCatalogue } from '../../context/catalogue';
import { useFiltres } from '../../hooks/useFiltres';
import {
  annonceResultats,
  libelles,
  REGIONS,
  resumeCarte,
  resumeResultats,
} from '../../lib/libelles';
import { chemins } from '../../lib/routes';
import type { Regiment } from '../../types/catalogue';
import { Badge } from './Badge';
import { PanelTitle } from './PanelTitle';
import { RegimentList } from './RegimentList';

/** Accueil du panneau : recherche, filtres et liste des unités. */
export function HomePanel({ unites }: { unites: Regiment[] }) {
  const catalogue = useCatalogue();
  const annoncer = useAnnoncer();
  const { search } = useLocation();
  const { filtres, modifier, reinitialiser } = useFiltres();
  const textes = libelles(catalogue);
  const stats = catalogue.statistiques(unites);
  const annonce = annonceResultats(stats);
  const region = REGIONS.find((r) => r.code === filtres.region);

  useEffect(() => annoncer(annonce), [annoncer, annonce]);

  return (
    <div className="panel-inner">
      <Badge />
      <PanelTitle>{textes.titre}</PanelTitle>
      <p className="intro">{textes.intro}</p>
      <label className="search-label" htmlFor="search">
        Rechercher
      </label>
      <input
        id="search"
        className="search-input"
        type="search"
        autoComplete="off"
        placeholder={textes.recherche}
        value={filtres.query}
        onChange={(e) => modifier({ query: e.target.value })}
      />
      <div className="filters">
        <label htmlFor="region-filter">
          <span className="filter-label">Région</span>
        </label>
        <select
          id="region-filter"
          title={region?.nom ?? 'Les deux régions'}
          value={filtres.region}
          onChange={(e) => modifier({ region: e.target.value })}
        >
          <option value="">Les deux régions</option>
          {REGIONS.map(({ code, nom }) => (
            <option key={code} value={code}>
              {nom}
            </option>
          ))}
        </select>
        <label htmlFor="family-filter">
          <span className="filter-label">{textes.filtreFamille}</span>
        </label>
        <select
          id="family-filter"
          title={filtres.famille || textes.toutesFamilles}
          value={filtres.famille}
          onChange={(e) => modifier({ famille: e.target.value })}
        >
          <option value="">{textes.toutesFamilles}</option>
          {catalogue.familles.map((famille) => (
            <option key={famille} value={famille}>
              {famille}
            </option>
          ))}
        </select>
      </div>
      <div className="result-summary">
        <span>{resumeResultats(stats, catalogue.unites.length)}</span>
        <button type="button" className="text-button" onClick={reinitialiser}>
          Réinitialiser
        </button>
      </div>
      <p className="count-detail">{resumeCarte(stats)}</p>
      <RegimentList unites={unites} vide={textes.aucunResultat} />
      <p className="footer-note">
        Repères communaux publics uniquement. Les unités sans repère confirmé restent dans la liste.
      </p>
      <p className="footer-note">
        <Link to={{ pathname: chemins.sources, search }}>Sources et précisions</Link>
      </p>
    </div>
  );
}
