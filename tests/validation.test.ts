import { describe, expect, test } from 'vitest';
import type { SourceData } from '../src/types/catalogue.ts';
import { validerDonnees } from '../vite/catalogue/validation.ts';
import { source } from './fixtures.ts';

const alterer = (modifier: (data: SourceData) => void) => {
  const data = source();
  modifier(data);
  return () => validerDonnees(data);
};
const premier = <T>(table: T[]): T => {
  const [element] = table;
  if (element === undefined) throw new Error('Table vide');
  return element;
};

test('le jeu livré est valide', () => {
  expect(alterer(() => {})).not.toThrow();
});

describe('une donnée incorrecte interrompt la compilation', () => {
  test.each<[string, RegExp, (d: SourceData) => void]>([
    ['association orpheline', /orpheline/, (d) => (premier(d.postes).regiment = 'absente')],
    [
      'association active dupliquée',
      /association active dupliquée/,
      (d) => d.postes.push({ ...premier(d.postes), id: 'copie' }),
    ],
    [
      'identifiant en double',
      /en double/,
      (d) => d.regiments.push(structuredClone(premier(d.regiments))),
    ],
    ['mélange réel et fictif', /réelle/, (d) => (premier(d.regiments).fictif = false)],
    ['unité sélectionnée inconnue', /inconnue/, (d) => d.config.selectionRegiments.push('absente')],
    ['commune inconnue', /commune absente/, (d) => (premier(d.regiments).commune = '99999')],
    [
      'rattachement contradictoire',
      /contradictoire/,
      (d) => (premier(d.regiments).departement = '13'),
    ],
    ['champ obligatoire vide', /texte requis/, (d) => (premier(d.regiments).nom = ' ')],
    [
      'image distante',
      /média non local/,
      (d) => (premier(d.regiments).photo = 'https://exemple.test/a.jpg'),
    ],
    [
      'chemin sortant du dossier',
      /média non local/,
      (d) => (premier(d.metiers).photo = 'assets/images/../../secret.png'),
    ],
    [
      'document autre que PDF',
      /PDF attendu/,
      (d) => (premier(d.metiers).pdf = 'assets/documents/a.exe'),
    ],
    ['source non HTTPS', /HTTPS/, (d) => (premier(d.regiments).sourceUrl = 'javascript:alert(1)')],
  ])('%s', (_nom, message, modifier) => {
    expect(alterer(modifier)).toThrow(message);
  });
});
