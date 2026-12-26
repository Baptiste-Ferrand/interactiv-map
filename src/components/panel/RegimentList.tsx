import type { ReactNode } from 'react';
import { useCatalogue } from '../../context/catalogue';
import { useOuvrir } from '../../hooks/useOuvrir';
import { pluriel } from '../../lib/libelles';
import { chemins } from '../../lib/routes';
import type { Regiment } from '../../types/catalogue';

interface Props {
  unites: Regiment[];
  /** Texte affiché lorsque la liste est vide. */
  vide?: ReactNode;
}

export function RegimentList({ unites, vide }: Props) {
  return (
    <ul className="regiment-list">
      {unites.map((r) => (
        <RegimentRow key={r.id} unite={r} />
      ))}
      {unites.length === 0 && vide ? <li className="empty-state">{vide}</li> : null}
    </ul>
  );
}

function RegimentRow({ unite }: { unite: Regiment }) {
  const catalogue = useCatalogue();
  const ouvrir = useOuvrir();
  const complement =
    catalogue.mode === 'demonstration'
      ? pluriel(catalogue.metiersDe(unite.id).length, 'métier')
      : catalogue.localisable(unite)
        ? 'Repère communal public'
        : 'Repère à confirmer';
  return (
    <li>
      <button
        type="button"
        className="regiment-row"
        onClick={() => ouvrir(chemins.unite(unite.id))}
      >
        <span className="row-badge" aria-hidden="true">
          {unite.departement}
        </span>
        <span className="row-copy">
          <span className="row-title">{unite.nom}</span>
          <span className="row-meta">{`${catalogue.lieu(unite).nom} · ${complement}`}</span>
        </span>
        <span className="row-indicator" aria-hidden="true">
          +
        </span>
      </button>
    </li>
  );
}
