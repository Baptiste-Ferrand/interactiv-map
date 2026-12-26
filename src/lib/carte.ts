import L from 'leaflet';
import type { Commune, Geographie } from '../types/catalogue';
import { repereLePlusProche } from './proximite';

/** Point affiché sur la carte : une commune et le nombre d'unités qu'elle regroupe. */
export interface Repere {
  commune: Commune;
  nombre: number;
  /** Texte de l'infobulle. */
  infobulle: string;
  /** Nom accessible du repère. */
  description: string;
}

export interface Carte {
  afficherReperes(reperes: Repere[], communeActive: string): void;
  /** Déplace la carte au besoin pour que la commune soit visible. */
  rendreVisible(commune: Commune): void;
  zoomer(): void;
  dezoomer(): void;
  vueInitiale(): void;
  detruire(): void;
}

interface Options {
  conteneur: HTMLElement;
  /** Bloc contenant la carte et les éléments superposés (titre, légende, boutons). */
  scene: HTMLElement;
  geographie: Geographie;
  /** Communes dont le nom est affiché en priorité. */
  communesPrioritaires: string[];
  auChoix(codeCommune: string): void;
}

type Direction = 'left' | 'right' | 'top' | 'bottom';

const SUPERPOSITIONS = '.map-heading, .map-tools, .map-legend, .map-source';
const METROPOLES = ['69123', '63113', '38185', '42218', '74010', '13055', '06088', '83137'];
const DIRECTIONS: Record<string, Direction> = {
  '13055': 'left',
  '83137': 'right',
  '06088': 'left',
  '13001': 'top',
  '74010': 'right',
  '73065': 'right',
  '05061': 'right',
  '69123': 'right',
  '63113': 'left',
  '38185': 'right',
  '26362': 'left',
};
const DIRECTIONS_FIXES = ['13055', '83137'];
const DECALAGES: Record<Direction, [number, number]> = {
  left: [-12, 0],
  right: [12, 0],
  top: [0, -12],
  bottom: [0, 12],
};

/** Espaces réservés aux éléments superposés : [gauche, haut] et [droite, bas]. */
interface Marges {
  hautGauche: [number, number];
  basDroite: [number, number];
}

const latLng = ({ coordonnees: [lon, lat] }: Commune): L.LatLngTuple => [lat, lon];

const texte = (contenu: string, balise = 'span', classe = ''): HTMLElement => {
  const element = document.createElement(balise);
  if (classe) element.className = classe;
  element.textContent = contenu;
  return element;
};

/** Crée la carte Leaflet. React n'intervient pas dans son contenu. */
export function creerCarte(options: Options): Carte {
  const { conteneur, scene, geographie, communesPrioritaires, auChoix } = options;
  const mobile = window.matchMedia('(max-width: 760px)');
  const paysageCourt = window.matchMedia('(min-width: 761px) and (max-height: 500px)');
  const animations = !window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  const styles = getComputedStyle(document.documentElement);
  const couleur = (variable: string) => styles.getPropertyValue(variable).trim();

  const map = L.map(conteneur, {
    zoomControl: false,
    attributionControl: false,
    minZoom: 4,
    maxZoom: 10.5,
    zoomSnap: 0.25,
    zoomDelta: 0.75,
    zoomAnimation: animations,
    fadeAnimation: false,
    inertia: animations,
    maxBoundsViscosity: 1,
  });

  for (const [nom, zIndex] of [
    ['departmentLabels', '410'],
    ['cityLabels', '425'],
  ] as const) {
    const pane = map.createPane(nom);
    pane.style.zIndex = zIndex;
    pane.style.pointerEvents = 'none';
  }

  // --- Fond : départements, régions et numéros -----------------------------
  const departements = L.geoJSON(geographie.departements, {
    style: (feature) => ({
      color: couleur('--fe-department'),
      weight: 1,
      fillColor: couleur(feature?.properties.region === '84' ? '--fe-ara' : '--fe-paca'),
      fillOpacity: 1,
    }),
    onEachFeature: ({ properties: p }, couche) =>
      couche.bindTooltip(texte(`${p.code} · ${p.nom}`), {
        sticky: true,
        className: 'marker-tooltip',
      }),
  }).addTo(map);
  L.geoJSON(geographie.regions, {
    interactive: false,
    style: { color: couleur('--fe-region'), weight: 2, fill: false },
  }).addTo(map);
  for (const { properties: p } of geographie.departements.features) {
    const [lon, lat] = p.etiquette;
    L.marker([lat, lon], {
      pane: 'departmentLabels',
      interactive: false,
      keyboard: false,
      icon: L.divIcon({
        className: `dep-label ${p.region === '93' ? 'paca-label' : ''}`.trim(),
        html: texte(p.code),
        iconSize: [30, 24],
        iconAnchor: [15, 12],
      }),
    }).addTo(map);
  }

  // --- Cadrage --------------------------------------------------------------
  const emprise = departements.getBounds();

  /** Vrai tant que l'utilisateur n'a ni déplacé ni zoomé la carte. */
  let cadrageInitial = false;
  let cadrageEnCours = false;

  function marges(): Marges {
    if (paysageCourt.matches) return { hautGauche: [190, 14], basDroite: [70, 46] };
    if (mobile.matches) return { hautGauche: [28, 110], basDroite: [48, 66] };
    return { hautGauche: [32, 125], basDroite: [80, 85] };
  }

  function cadrer() {
    const { hautGauche, basDroite } = marges();
    cadrageEnCours = true;
    // En paysage court, la carte est décalée à droite du titre : il faut plus de marge.
    map.setMaxBounds(emprise.pad(paysageCourt.matches ? 1.2 : 0.22));
    map.invalidateSize();
    map.fitBounds(emprise, {
      paddingTopLeft: hautGauche,
      paddingBottomRight: basDroite,
      animate: false,
    });
    cadrageEnCours = false;
    cadrageInitial = true;
  }
  cadrer();
  map.on('movestart zoomstart', () => {
    if (!cadrageEnCours) cadrageInitial = false;
  });

  /** Leaflet ignore un cadrage demandé pendant l'animation d'un zoom : attendre sa fin. */
  let zoomEnCours = false;
  map.on('zoomstart', () => {
    zoomEnCours = true;
  });
  map.on('zoomend', () => {
    zoomEnCours = false;
  });
  function vueInitiale() {
    if (zoomEnCours) map.once('zoomend', cadrer);
    else cadrer();
  }
  L.control.scale({ position: 'bottomright', imperial: false, maxWidth: 80 }).addTo(map);

  // --- Noms des villes ------------------------------------------------------
  const prioritaires = new Set([...communesPrioritaires, ...METROPOLES]);
  const orientation = (code: string): Direction =>
    mobile.matches && !DIRECTIONS_FIXES.includes(code) ? 'bottom' : (DIRECTIONS[code] ?? 'right');

  const etiquettes = geographie.villes
    .map((ville) => {
      L.circleMarker(latLng(ville), {
        radius: 2,
        weight: 0,
        fillColor: '#435c4c',
        fillOpacity: 1,
        interactive: false,
        pane: 'cityLabels',
      }).addTo(map);
      const direction = orientation(ville.code);
      const tooltip = L.tooltip({
        permanent: true,
        direction,
        offset: DECALAGES[direction],
        className: 'city-label',
        pane: 'cityLabels',
        opacity: 1,
      })
        .setLatLng(latLng(ville))
        .setContent(texte(ville.nom))
        .addTo(map);
      return { ville, tooltip };
    })
    .sort(
      (a, b) => Number(prioritaires.has(b.ville.code)) - Number(prioritaires.has(a.ville.code)),
    );

  function orienterEtiquettes() {
    for (const { ville, tooltip } of etiquettes) {
      const direction = orientation(ville.code);
      tooltip.options.direction = direction;
      tooltip.options.offset = DECALAGES[direction];
      tooltip.update();
    }
  }

  /** Masque les noms qui sortiraient de la carte ou en chevaucheraient d'autres. */
  function ajusterEtiquettes() {
    const cadre = conteneur.getBoundingClientRect();
    const occupes = [...scene.querySelectorAll(SUPERPOSITIONS)].map((e) =>
      e.getBoundingClientRect(),
    );
    const chevauche = (a: DOMRect, b: DOMRect) =>
      a.left < b.right + 2 && a.right > b.left - 2 && a.top < b.bottom + 2 && a.bottom > b.top - 2;
    const zoomSuffisant = map.getZoom() >= (mobile.matches ? 7.5 : 7);

    for (const { ville, tooltip } of etiquettes) {
      const element = tooltip.getElement();
      if (!element) continue;
      const candidat = zoomSuffisant || prioritaires.has(ville.code);
      element.style.display = candidat ? '' : 'none';
      if (!candidat) continue;
      const boite = element.getBoundingClientRect();
      const tronque =
        boite.left < cadre.left + 3 ||
        boite.right > cadre.right - 3 ||
        boite.top < cadre.top ||
        boite.bottom > cadre.bottom;
      if (tronque || occupes.some((autre) => chevauche(boite, autre)))
        element.style.display = 'none';
      else occupes.push(boite);
    }
  }
  map.on('zoomend moveend', ajusterEtiquettes);
  ajusterEtiquettes();

  // --- Repères des unités ---------------------------------------------------
  const calque = L.layerGroup().addTo(map);
  const marqueurs = new Map<string, L.Marker>();

  function* zones(): Generator<[string, DOMRect]> {
    for (const [code, marqueur] of marqueurs) {
      const element = marqueur.getElement();
      if (element) yield [code, element.getBoundingClientRect()];
    }
  }

  function codeSousLePointeur({ originalEvent: e }: L.LeafletMouseEvent, parDefaut: string) {
    // Un clic produit au clavier (detail = 0) concerne toujours le repère actif.
    if (e.type === 'click' && e.detail === 0) return parDefaut;
    return repereLePlusProche({ x: e.clientX, y: e.clientY }, zones(), parDefaut);
  }

  function fermerInfobulles(saufCode = '') {
    for (const [code, marqueur] of marqueurs) {
      if (code !== saufCode) marqueur.closeTooltip();
      const element = marqueur.getElement();
      if (element) element.title = element.getAttribute('aria-label') ?? '';
    }
  }

  function survoler(e: L.LeafletMouseEvent, code: string) {
    const cible = codeSousLePointeur(e, code);
    fermerInfobulles(cible);
    marqueurs.get(cible)?.openTooltip();
    const touche = marqueurs.get(code)?.getElement();
    if (touche) touche.title = marqueurs.get(cible)?.getElement()?.getAttribute('aria-label') ?? '';
  }

  function afficherReperes(reperes: Repere[], communeActive: string) {
    calque.clearLayers();
    marqueurs.clear();
    for (const { commune, nombre, infobulle, description } of reperes) {
      const { code } = commune;
      const multiple = nombre > 1;
      const marqueur = L.marker(latLng(commune), {
        keyboard: true,
        riseOnHover: true,
        alt: '',
        title: description,
        icon: L.divIcon({
          className: `marker-host${code === communeActive ? ' selected' : ''}`,
          html: texte(
            multiple ? String(nombre) : '',
            'span',
            `regiment-dot${multiple ? ' multiple' : ''}`,
          ),
          iconSize: [44, 44],
          iconAnchor: [22, 22],
        }),
      }).addTo(calque);
      marqueur.bindTooltip(texte(infobulle), {
        direction: 'top',
        offset: [0, -16],
        className: 'marker-tooltip',
      });
      marqueur.on('click', (e) => auChoix(codeSousLePointeur(e, code)));
      marqueur.on('mouseover mousemove', (e) => survoler(e as L.LeafletMouseEvent, code));
      marqueur.on('mouseout', () => fermerInfobulles());

      const element = marqueur.getElement();
      element?.setAttribute('aria-label', description);
      element?.setAttribute('data-city', code);
      element?.setAttribute('data-unit-count', String(nombre));
      element?.addEventListener('keydown', (e) => {
        if (e.key !== 'Enter' && e.key !== ' ') return;
        e.preventDefault();
        e.stopPropagation();
        auChoix(code);
      });
      marqueurs.set(code, marqueur);
    }
  }

  // --- Adaptation à la taille de l'écran --------------------------------------
  let minuterie: ReturnType<typeof setTimeout> | undefined;
  const observateur = new ResizeObserver(() => {
    clearTimeout(minuterie);
    minuterie = setTimeout(() => {
      if (cadrageInitial) cadrer();
      else map.invalidateSize({ pan: false });
      ajusterEtiquettes();
    }, 100);
  });
  observateur.observe(conteneur);

  const changerDisposition = () => {
    cadrer();
    orienterEtiquettes();
    ajusterEtiquettes();
  };
  mobile.addEventListener('change', changerDisposition);
  paysageCourt.addEventListener('change', changerDisposition);

  return {
    afficherReperes,
    rendreVisible(commune) {
      const { hautGauche, basDroite } = marges();
      const serre = paysageCourt.matches;
      map.panInside(latLng(commune), {
        paddingTopLeft: serre ? hautGauche : [50, 140],
        paddingBottomRight: serre ? basDroite : [70, 90],
        animate: animations,
      });
    },
    zoomer: () => map.zoomIn(),
    dezoomer: () => map.zoomOut(),
    vueInitiale,
    detruire() {
      clearTimeout(minuterie);
      observateur.disconnect();
      mobile.removeEventListener('change', changerDisposition);
      paysageCourt.removeEventListener('change', changerDisposition);
      map.remove();
    },
  };
}
