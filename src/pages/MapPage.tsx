import { type MouseEvent, useEffect, useMemo, useRef, useState } from 'react';
import { type Location, useLocation, useNavigate } from 'react-router';
import { Header } from '../components/layout/Header';
import { MapStage } from '../components/map/MapStage';
import { Panel } from '../components/panel/Panel';
import { PANEL_TITLE_ID } from '../components/panel/PanelTitle';
import { AnnoncesContext } from '../context/annonces';
import { useCatalogue } from '../context/catalogue';
import { useFiltres } from '../hooks/useFiltres';
import { useOuvrir } from '../hooks/useOuvrir';
import { chemins, resoudreVue } from '../lib/routes';

interface EtatNavigation {
  /** L'adresse demandée ne correspondait à aucune fiche. */
  introuvable?: boolean;
}

const mobile = () => window.matchMedia('(max-width: 760px)').matches;
const titrePanneau = () => document.getElementById(PANEL_TITLE_ID);

export function MapPage() {
  const catalogue = useCatalogue();
  const location: Location<EtatNavigation | null> = useLocation();
  const { pathname, search } = location;
  const naviguer = useNavigate();
  const ouvrir = useOuvrir();
  const { filtres } = useFiltres();
  const [annonce, setAnnonce] = useState('');
  const scene = useRef<HTMLElement>(null);
  const panneau = useRef<HTMLElement>(null);

  const vue = useMemo(() => resoudreVue(pathname, catalogue), [pathname, catalogue]);
  const resultats = useMemo(() => catalogue.filtrer(filtres), [catalogue, filtres]);
  const uniteOuverte = vue.type === 'unite' || vue.type === 'metier' ? vue.unite : undefined;
  const communeCible =
    uniteOuverte && catalogue.localisable(uniteOuverte)
      ? catalogue.commune(uniteOuverte.commune)
      : undefined;
  const communeActive = vue.type === 'commune' ? vue.code : (communeCible?.code ?? '');

  // L'unité consultée reste sur la carte même si les filtres l'excluent.
  const unitesCarte = useMemo(
    () =>
      uniteOuverte && !resultats.includes(uniteOuverte) ? [...resultats, uniteOuverte] : resultats,
    [resultats, uniteOuverte],
  );

  // --- Adresse inconnue : retour à la liste ---------------------------------
  useEffect(() => {
    if (vue.type !== 'introuvable') return;
    const state: EtatNavigation = { introuvable: true };
    void naviguer({ pathname: chemins.accueil, search }, { replace: true, state });
  }, [vue, naviguer, search]);

  // --- Titre du document et annonces ----------------------------------------
  const titreFiche =
    vue.type === 'metier' ? vue.lien.metier.titre : vue.type === 'unite' ? vue.unite.nom : '';
  useEffect(() => {
    document.title = titreFiche ? `${titreFiche} · FOR ENGAGEMENT` : 'FOR ENGAGEMENT';
    if (titreFiche) setAnnonce(`${titreFiche}, fiche ouverte.`);
  }, [titreFiche]);

  const introuvable = location.state?.introuvable === true;
  useEffect(() => {
    if (introuvable) setAnnonce('Cette fiche est indisponible dans ce mode. Retour à la liste.');
  }, [introuvable]);

  // --- Focus et défilement à l'ouverture d'une fiche --------------------------
  const precedente = useRef(location);
  useEffect(() => {
    const avant = precedente.current;
    precedente.current = location;
    const seulsLesFiltresChangent =
      avant.pathname === location.pathname && avant.search !== location.search;
    if (avant.key === location.key || seulsLesFiltresChangent) return;
    titrePanneau()?.focus({ preventScroll: true });
    if (mobile()) {
      const cible = location.pathname === chemins.accueil ? scene.current : panneau.current;
      cible?.scrollIntoView({ behavior: 'auto', block: 'start' });
    } else if (panneau.current) panneau.current.scrollTop = 0;
  }, [location]);

  // --- Échap : remonter d'un niveau -------------------------------------------
  const niveauSuperieur =
    vue.type === 'accueil'
      ? null
      : vue.type === 'metier'
        ? chemins.unite(vue.unite.id)
        : chemins.accueil;
  useEffect(() => {
    if (!niveauSuperieur) return;
    const remonter = (e: KeyboardEvent) => {
      if (e.key === 'Escape') ouvrir(niveauSuperieur);
    };
    document.addEventListener('keydown', remonter);
    return () => document.removeEventListener('keydown', remonter);
  }, [niveauSuperieur, ouvrir]);

  const choisirCommune = (code: string) => {
    const [premiere, ...autres] = catalogue.grouper(unitesCarte).get(code) ?? [];
    if (!premiere) return;
    ouvrir(autres.length > 0 ? chemins.commune(code) : chemins.unite(premiere.id));
  };

  const allerAuPanneau = (e: MouseEvent) => {
    e.preventDefault();
    titrePanneau()?.focus();
  };

  return (
    <AnnoncesContext value={setAnnonce}>
      <a className="skip-link" href={`#${PANEL_TITLE_ID}`} onClick={allerAuPanneau}>
        Accéder aux fiches et à la liste
      </a>
      <Header />
      <main className="workspace">
        <MapStage
          ref={scene}
          unites={unitesCarte}
          communeActive={communeActive}
          communeCible={communeCible}
          auChoix={choisirCommune}
        />
        <Panel ref={panneau} vue={vue} resultats={resultats} />
      </main>
      <div className="sr-only" role="status" aria-live="polite" aria-atomic="true">
        {annonce}
      </div>
    </AnnoncesContext>
  );
}
