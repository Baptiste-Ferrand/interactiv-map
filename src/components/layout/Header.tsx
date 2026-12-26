import { Link, useLocation } from 'react-router';
import { useCatalogue } from '../../context/catalogue';
import { libelles } from '../../lib/libelles';
import { chemins } from '../../lib/routes';

export function Header() {
  const { search } = useLocation();
  const { bandeau, statut } = libelles(useCatalogue());
  return (
    <>
      <header className="header">
        <Link className="brand" to={{ pathname: chemins.accueil, search }}>
          <span className="brand-mark" aria-hidden="true">
            F<span>E</span>
          </span>
          <span>
            FOR
            <br />
            <strong>ENGAGEMENT</strong>
          </span>
          <span className="sr-only">, revenir à la carte</span>
        </Link>
        <p className="header-purpose">
          Un territoire.
          <br />
          <strong>Des parcours à découvrir.</strong>
        </p>
        <span className="prototype">
          {statut[0]}
          <span>{statut[1]}</span>
        </span>
      </header>
      <div className="demo-strip">{bandeau}</div>
    </>
  );
}
