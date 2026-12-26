import { useCatalogue } from '../../context/catalogue';
import { libelles } from '../../lib/libelles';

export function Badge() {
  return <span className="small-tag">{libelles(useCatalogue()).badge}</span>;
}
