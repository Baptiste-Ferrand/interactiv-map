import { useOuvrir } from '../../hooks/useOuvrir';
import { chemins } from '../../lib/routes';

interface Props {
  libelle: string;
  retour?: string;
}

/** Barre supérieure d'une fiche : retour au niveau précédent et fermeture. */
export function DetailTop({ libelle, retour = chemins.accueil }: Props) {
  const ouvrir = useOuvrir();
  return (
    <div className="detail-top">
      <button className="back-button" type="button" onClick={() => ouvrir(retour)}>
        {libelle}
      </button>
      <button
        type="button"
        className="close-button"
        aria-label="Fermer la fiche et revenir à la carte et à la liste"
        onClick={() => ouvrir(chemins.accueil)}
      >
        ×
      </button>
    </div>
  );
}
