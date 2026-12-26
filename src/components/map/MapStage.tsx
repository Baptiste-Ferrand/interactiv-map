import { type Ref, useEffect, useEffectEvent, useMemo, useRef } from 'react';
import { Link, useLocation } from 'react-router';
import { useAnnoncer } from '../../context/annonces';
import { useCatalogue } from '../../context/catalogue';
import { type Carte, creerCarte, type Repere } from '../../lib/carte';
import { libellePoint, libelles } from '../../lib/libelles';
import { chemins } from '../../lib/routes';
import type { Commune, Regiment } from '../../types/catalogue';

interface Props {
  ref: Ref<HTMLElement>;
  /** Unités à représenter ; celles sans repère confirmé sont ignorées. */
  unites: Regiment[];
  communeActive: string;
  /** Commune à garder visible lorsqu'une fiche est ouverte. */
  communeCible: Commune | undefined;
  auChoix: (codeCommune: string) => void;
}

export function MapStage({ ref, unites, communeActive, communeCible, auChoix }: Props) {
  const catalogue = useCatalogue();
  const annoncer = useAnnoncer();
  const { search } = useLocation();
  const conteneur = useRef<HTMLDivElement>(null);
  const carte = useRef<Carte | null>(null);
  const choisir = useEffectEvent(auChoix);

  useEffect(() => {
    const element = conteneur.current;
    const scene = element?.parentElement;
    if (!element || !scene) return;
    const instance = creerCarte({
      conteneur: element,
      scene,
      geographie: catalogue.geographie,
      communesPrioritaires: [...catalogue.grouper(catalogue.unites).keys()],
      auChoix: (code) => choisir(code),
    });
    carte.current = instance;
    return () => {
      instance.detruire();
      carte.current = null;
    };
  }, [catalogue]);

  const reperes = useMemo(
    () =>
      [...catalogue.grouper(unites)].flatMap(([code, groupe]): Repere[] => {
        const commune = catalogue.commune(code);
        if (!commune) return [];
        const libelle = libellePoint(catalogue.mode, groupe);
        const description = `${commune.nom} · ${libelle}`;
        const infobulle = groupe.length > 1 ? description : libelle;
        return [{ commune, nombre: groupe.length, infobulle, description }];
      }),
    [catalogue, unites],
  );

  useEffect(() => {
    carte.current?.afficherReperes(reperes, communeActive);
  }, [reperes, communeActive]);

  useEffect(() => {
    if (communeCible) carte.current?.rendreVisible(communeCible);
  }, [communeCible]);

  return (
    <section ref={ref} className="map-stage" aria-label="Carte interactive des deux régions">
      <div className="map-heading">
        <p className="eyebrow">AUVERGNE-RHÔNE-ALPES · PROVENCE-ALPES-CÔTE D’AZUR</p>
        <h1>Choisissez un point de départ.</h1>
        <p className="map-hint">Sélectionnez un repère pour découvrir sa fiche.</p>
      </div>
      <div
        ref={conteneur}
        id="map"
        role="application"
        aria-label="Carte. Flèches pour déplacer, plus et moins pour zoomer. Les repères sont aussi accessibles dans la liste."
        aria-describedby="map-help"
      />
      <p className="sr-only" id="map-help">
        Deux régions, dix-huit départements. Les repères utilisent exclusivement les chefs-lieux
        communaux publics. Aucun détail d’emprise militaire.
      </p>
      {/* biome-ignore lint/a11y/useSemanticElements: un fieldset modifierait la mise en page de la charte. */}
      <div className="map-tools" role="group" aria-label="Commandes de la carte">
        <button type="button" aria-label="Zoom avant" onClick={() => carte.current?.zoomer()}>
          +
        </button>
        <button type="button" aria-label="Zoom arrière" onClick={() => carte.current?.dezoomer()}>
          −
        </button>
        <button
          type="button"
          className="home-button"
          aria-label="Vue initiale : revenir aux deux régions"
          onClick={() => {
            carte.current?.vueInitiale();
            annoncer('Vue des deux régions rétablie.');
          }}
        >
          Vue
          <br />
          initiale
        </button>
      </div>
      <div className="map-legend">
        <span>
          <i className="swatch ara" />
          Auvergne-Rhône-Alpes
        </span>
        <span>
          <i className="swatch paca" />
          Provence-Alpes-Côte d’Azur
        </span>
        <span>
          <i className="legend-point" />
          <span>{libelles(catalogue).repere}</span>
        </span>
      </div>
      <div className="map-source">
        {'Limites IGN 2023 · Chefs-lieux publics · '}
        <Link to={{ pathname: chemins.sources, search }}>Sources et précisions</Link>
      </div>
    </section>
  );
}
