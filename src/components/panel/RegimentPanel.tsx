import insigneAttente from '../../assets/images/insigne-attente.svg';
import insigneDemo from '../../assets/images/insigne-demo.svg';
import photoAttente from '../../assets/images/photo-attente.svg';
import photoDemo from '../../assets/images/photo-demo.svg';
import { useCatalogue } from '../../context/catalogue';
import { libelles } from '../../lib/libelles';
import type { Regiment } from '../../types/catalogue';
import { Badge } from './Badge';
import { DetailTop } from './DetailTop';
import { JobList } from './JobList';
import { Media } from './Media';
import { PanelTitle } from './PanelTitle';

const FILIERES: Record<string, string> = {
  LEGION_A_VALIDER: 'Filière Légion étrangère : participation au dispositif à confirmer.',
  SECURITE_CIVILE_A_VALIDER:
    'Formation de sécurité civile : participation au dispositif à confirmer.',
};

export function RegimentPanel({ unite }: { unite: Regiment }) {
  const catalogue = useCatalogue();
  const demo = catalogue.mode === 'demonstration';
  const documentaire = catalogue.mode === 'documentaire';
  const liens = catalogue.liensAffiches(unite.id);
  const filiere = documentaire ? FILIERES[unite.filiere ?? ''] : undefined;
  const titreMetiers = liens.some((l) => l.association === null)
    ? 'Exemples de présentation métiers'
    : demo
      ? 'Les métiers à découvrir'
      : 'Métiers proposés';

  return (
    <>
      <DetailTop libelle="Carte et liste" />
      <Media
        className="photo"
        src={unite.photo}
        alt={unite.photo ? `Photographie de ${unite.nom}` : 'Photographie validée à recevoir'}
        secours={demo ? photoDemo : photoAttente}
      />
      <div className="panel-inner">
        <div className="identity">
          <Media
            className="insigne"
            src={unite.insigne}
            alt={unite.insigne ? `Insigne de ${unite.nom}` : 'Insigne validé à recevoir'}
            secours={demo ? insigneDemo : insigneAttente}
          />
          <div>
            <p className="sigle">{unite.sigle}</p>
            <PanelTitle>{unite.nom}</PanelTitle>
          </div>
        </div>
        <div className="location">
          <strong>{catalogue.lieu(unite).nom}</strong>
          <span>{`Département ${unite.departement}`}</span>
        </div>
        <Badge />
        {documentaire && (
          <p className="validation-note">
            {unite.actif ? 'Sélection activée' : 'Sélection finale en attente'} ·{' '}
            {unite.publication_autorisee
              ? 'Visa de publication présent'
              : 'Publication non autorisée'}
          </p>
        )}
        {!catalogue.localisable(unite) && (
          <p className="pending-location">
            <strong>Sans marqueur.</strong>{' '}
            {unite.motifSansRepere || 'Repère communal à confirmer.'}
          </p>
        )}
        <p className="detail-description">{unite.presentation}</p>
        {filiere && <p className="notice">{filiere}</p>}
        <h3>{titreMetiers}</h3>
        <JobList uniteId={unite.id} liens={liens} />
        {unite.sourceUrl && (
          <p className="footer-note">
            <a href={unite.sourceUrl} target="_blank" rel="noopener noreferrer">
              Source officielle (en ligne)
            </a>
            {unite.dateVerification && ` · référence vérifiée par 01 le ${unite.dateVerification}`}
          </p>
        )}
        <p className="notice">{libelles(catalogue).mentionUnite}</p>
      </div>
    </>
  );
}
