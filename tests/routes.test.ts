import { describe, expect, test } from 'vitest';
import { creerCatalogue } from '../src/lib/catalogue.ts';
import { repereLePlusProche } from '../src/lib/proximite.ts';
import { cheminDepuisAncienneAdresse, resoudreVue } from '../src/lib/routes.ts';
import { source } from './fixtures.ts';

const { geographie, ...tables } = source();
const catalogue = creerCatalogue(tables, geographie);

test.each([
  ['/', 'accueil'],
  ['/unites/demo-unite-04', 'unite'],
  ['/unites/demo-unite-04/metiers/demo-metier-04-1', 'metier'],
  ['/communes/01032', 'commune'],
  ['/unites/inconnue', 'introuvable'],
  ['/unites/demo-unite-04/metiers/demo-metier-05-1', 'introuvable'],
  ['/communes/75056', 'introuvable'],
  ['/nimporte/quoi', 'introuvable'],
])('%s affiche la vue « %s »', (chemin, type) => {
  expect(resoudreVue(chemin, catalogue).type).toBe(type);
});

test.each([
  ['#regiment=demo-unite-04', '/unites/demo-unite-04'],
  [
    '#regiment=demo-unite-04&metier=demo-metier-04-1',
    '/unites/demo-unite-04/metiers/demo-metier-04-1',
  ],
  ['#commune=01032', '/communes/01032'],
  ['#panel-title', null],
  ['', null],
])('ancienne adresse « %s »', (hash, chemin) => {
  expect(cheminDepuisAncienneAdresse(hash)).toBe(chemin);
});

// Positions relevées lors de la recette V006 (Béligneux et Lyon se chevauchent).
describe('zones de clic superposées', () => {
  const zone = (left: number, top: number) => ({
    left,
    top,
    right: left + 44,
    bottom: top + 44,
    width: 44,
    height: 44,
  });
  const zones: [string, ReturnType<typeof zone>][] = [
    ['01032', zone(438, 317)],
    ['69123', zone(419, 325)],
  ];

  test.each([
    ['centre de Béligneux, clic reçu par Lyon', 460, 339, '69123', '01032'],
    ['centre de Lyon, clic reçu par Béligneux', 441, 347, '01032', '69123'],
    ['égale distance, clic reçu par Béligneux', 450.5, 343, '01032', '01032'],
    ['égale distance, clic reçu par Lyon', 450.5, 343, '69123', '69123'],
    ['hors de toute zone', 1000, 1000, '69123', '69123'],
  ])('%s', (_nom, x, y, touche, attendu) => {
    expect(repereLePlusProche({ x, y }, zones, touche)).toBe(attendu);
  });
});
