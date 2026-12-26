import type { Ref } from 'react';
import { useCatalogue } from '../../context/catalogue';
import type { Vue } from '../../lib/routes';
import type { Regiment } from '../../types/catalogue';
import { CityPanel } from './CityPanel';
import { HomePanel } from './HomePanel';
import { JobPanel } from './JobPanel';
import { RegimentPanel } from './RegimentPanel';

interface Props {
  ref: Ref<HTMLElement>;
  vue: Vue;
  /** Unités correspondant à la recherche et aux filtres. */
  resultats: Regiment[];
}

export function Panel({ ref, vue, resultats }: Props) {
  return (
    <aside ref={ref} className="panel" aria-label="Fiches régiments et métiers">
      <Contenu vue={vue} resultats={resultats} />
    </aside>
  );
}

function Contenu({ vue, resultats }: Omit<Props, 'ref'>) {
  const catalogue = useCatalogue();
  switch (vue.type) {
    case 'unite':
      return <RegimentPanel unite={vue.unite} />;
    case 'metier':
      return <JobPanel unite={vue.unite} lien={vue.lien} />;
    case 'commune':
      return (
        <CityPanel code={vue.code} unites={catalogue.grouper(resultats).get(vue.code) ?? []} />
      );
    default:
      return <HomePanel unites={resultats} />;
  }
}
