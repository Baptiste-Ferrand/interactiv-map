import { useCatalogue } from '../../context/catalogue';
import type { Regiment } from '../../types/catalogue';
import { Badge } from './Badge';
import { DetailTop } from './DetailTop';
import { PanelTitle } from './PanelTitle';
import { RegimentList } from './RegimentList';

/** Unités partageant un même repère communal. */
export function CityPanel({ code, unites }: { code: string; unites: Regiment[] }) {
  const catalogue = useCatalogue();
  return (
    <>
      <DetailTop libelle="Carte et liste" />
      <div className="panel-inner">
        <Badge />
        <PanelTitle>{catalogue.commune(code)?.nom}</PanelTitle>
        <p>{`${unites.length} unités partagent ce repère communal public. Choisissez une fiche.`}</p>
        <RegimentList unites={unites} />
      </div>
    </>
  );
}
