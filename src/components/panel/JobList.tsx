import { useOuvrir } from '../../hooks/useOuvrir';
import type { Lien } from '../../lib/catalogue';
import { chemins } from '../../lib/routes';

export function JobList({ uniteId, liens }: { uniteId: string; liens: Lien[] }) {
  const ouvrir = useOuvrir();
  if (liens.length === 0)
    return (
      <div className="pending-content">
        <strong>Métiers et postes à renseigner</strong>
        <p>
          Aucun besoin validé n’a été associé à cette unité. Cela ne signifie pas qu’elle ne recrute
          pas.
        </p>
      </div>
    );
  return (
    <>
      {liens[0]?.association === null && (
        <p className="notice">
          Ces trois emplacements sont des exemples de présentation. Ils ne constituent pas des
          offres de recrutement du régiment.
        </p>
      )}
      <ul className="job-list">
        {liens.map(({ metier }) => (
          <li key={metier.id}>
            <button
              className="job-row"
              type="button"
              onClick={() => ouvrir(chemins.metier(uniteId, metier.id))}
            >
              <span className="row-copy">
                <span className="job-family">{metier.famille}</span>
                <span className="row-title">{metier.titre}</span>
              </span>
              <span className="row-indicator" aria-hidden="true">
                +
              </span>
            </button>
          </li>
        ))}
      </ul>
    </>
  );
}
