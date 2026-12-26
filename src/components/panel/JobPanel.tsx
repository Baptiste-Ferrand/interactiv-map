import photoAttente from '../../assets/images/photo-attente.svg';
import { useCatalogue } from '../../context/catalogue';
import type { Lien, LienMetier } from '../../lib/catalogue';
import { libelles } from '../../lib/libelles';
import { chemins } from '../../lib/routes';
import type { FicheMetier, Regiment } from '../../types/catalogue';
import { Badge } from './Badge';
import { DetailTop } from './DetailTop';
import { Media } from './Media';
import { PanelTitle } from './PanelTitle';
import { RegimentList } from './RegimentList';

export function JobPanel({ unite, lien }: { unite: Regiment; lien: Lien }) {
  const { metier } = lien;
  return (
    <>
      <DetailTop libelle="Retour au régiment" retour={chemins.unite(unite.id)} />
      <Media
        className="photo"
        src={metier.photo}
        alt={
          metier.photo
            ? `Photographie du métier ${metier.titre}`
            : lien.association
              ? 'Photographie du métier à recevoir'
              : 'Emplacement réservé à une photographie validée'
        }
        secours={photoAttente}
      />
      <div className="panel-inner">
        {lien.association ? (
          <MetierDetail unite={unite} lien={lien} />
        ) : (
          <ExempleDetail metier={metier} />
        )}
      </div>
    </>
  );
}

function Entete({ metier }: { metier: FicheMetier }) {
  return (
    <>
      <p className="job-family" style={{ marginTop: 20 }}>
        {metier.famille}
      </p>
      <PanelTitle className="job-title">{metier.titre}</PanelTitle>
      <p className="job-accroche">{metier.accroche}</p>
      <p>{metier.description}</p>
    </>
  );
}

function MetierDetail({ unite, lien }: { unite: Regiment; lien: LienMetier }) {
  const catalogue = useCatalogue();
  const { metier, association } = lien;
  const autres = catalogue.autresUnitesProposant(metier.id, unite.id);
  return (
    <>
      <Badge />
      <Entete metier={metier} />
      <h3>Missions</h3>
      {metier.activites.length > 0 ? (
        <ul className="job-activities">
          {metier.activites.map((activite) => (
            <li key={activite}>{activite}</li>
          ))}
        </ul>
      ) : (
        <p className="pending-content">Missions à recevoir.</p>
      )}
      {metier.qualites.length > 0 && (
        <>
          <h3>Qualités à mobiliser</h3>
          <div className="chips">
            {metier.qualites.map((qualite) => (
              <span key={qualite} className="chip">
                {qualite}
              </span>
            ))}
          </div>
        </>
      )}
      <h3>Formation</h3>
      <p>{metier.formation || 'Contenu validé à recevoir.'}</p>
      <h3>Conditions d’accès</h3>
      <p>
        {metier.conditionsAcces ||
          'Conditions officielles à confirmer. Aucune condition n’est déduite dans ce prototype.'}
      </p>
      <h3>Document complémentaire</h3>
      {metier.pdf ? (
        <p>
          <a href={`/${metier.pdf}`} target="_blank" rel="noopener">
            Consulter le PDF
          </a>
        </p>
      ) : (
        <p className="pending-content">PDF facultatif non fourni.</p>
      )}
      <h3>{`Dans ${unite.nom}`}</h3>
      <p>{association.precision || 'Texte à compléter après validation.'}</p>
      {autres.length > 0 && (
        <>
          <h3>Également présenté dans</h3>
          <RegimentList unites={autres} />
        </>
      )}
      <p className="notice">{libelles(catalogue).mentionMetier}</p>
    </>
  );
}

/** Modèle graphique du mode documentaire, sans métier réel associé. */
function ExempleDetail({ metier }: { metier: FicheMetier }) {
  return (
    <>
      <span className="small-tag">Exemple de présentation · aucune offre</span>
      <Entete metier={metier} />
      <h3>Missions</h3>
      <p className="pending-content">Contenu validé à recevoir.</p>
      <h3>Formation</h3>
      <p>Contenu validé à recevoir.</p>
      <h3>Conditions d’accès</h3>
      <p>Conditions officielles à recevoir.</p>
      <h3>Document complémentaire</h3>
      <p className="pending-content">PDF facultatif non fourni.</p>
      <p className="notice">
        Modèle graphique uniquement. Aucun métier ni poste réel n’est associé à cette unité par cet
        exemple.
      </p>
    </>
  );
}
