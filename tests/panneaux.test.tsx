import { render, screen } from '@testing-library/react';
import type { ReactNode } from 'react';
import { MemoryRouter } from 'react-router';
import { describe, expect, test } from 'vitest';
import { JobPanel } from '../src/components/panel/JobPanel.tsx';
import { RegimentPanel } from '../src/components/panel/RegimentPanel.tsx';
import { CatalogueContext } from '../src/context/catalogue.ts';
import { type Catalogue, creerCatalogue } from '../src/lib/catalogue.ts';
import type { SourceData } from '../src/types/catalogue.ts';
import { type ModeBuild, selectionner } from '../vite/catalogue/selection.ts';
import { documentaire, publiable, source } from './fixtures.ts';

const modele = (data: SourceData, mode: ModeBuild): Catalogue => {
  const { geographie, ...tables } = selectionner(data, mode);
  return creerCatalogue(tables, geographie);
};

const afficher = (catalogue: Catalogue, panneau: ReactNode) =>
  render(
    <MemoryRouter>
      <CatalogueContext value={catalogue}>{panneau}</CatalogueContext>
    </MemoryRouter>,
  );

const premiereUnite = (catalogue: Catalogue) => {
  const [unite] = catalogue.unites;
  const [lien] = catalogue.liensAffiches(unite?.id ?? '');
  if (!unite || !lien) throw new Error('Jeu de test incomplet');
  return { unite, lien };
};

describe('démonstration', () => {
  const catalogue = modele(source(), 'demo');

  test('les 21 fiches unités affichent trois métiers et la mention fictive', () => {
    for (const unite of catalogue.unites) {
      const { container, unmount } = afficher(catalogue, <RegimentPanel unite={unite} />);
      expect(screen.getByRole('heading', { level: 2 }).textContent).toBe(unite.nom);
      expect(container.querySelectorAll('.job-row')).toHaveLength(3);
      expect(container.textContent).toContain('Fiche fictive');
      unmount();
    }
  });

  test('les 63 fiches métiers sont complètes', () => {
    let nombre = 0;
    for (const unite of catalogue.unites)
      for (const lien of catalogue.metiersDe(unite.id)) {
        const { container, unmount } = afficher(catalogue, <JobPanel unite={unite} lien={lien} />);
        expect(screen.getByRole('heading', { level: 2 }).textContent).toBe(lien.metier.titre);
        expect(container.textContent).toContain('Retour au régiment');
        expect(container.textContent).toContain('Métier et associations fictifs');
        expect(container.textContent).not.toContain('Également présenté dans');
        nombre++;
        unmount();
      }
    expect(nombre).toBe(63);
  });
});

test('champs facultatifs : missions, qualités, PDF et unités partageant le métier', () => {
  const data = source();
  const [, , troisieme] = data.regiments;
  const [metier] = data.metiers;
  if (!metier || !troisieme) throw new Error('Jeu de test incomplet');
  Object.assign(metier, {
    activites: ['Préparer <b>les repas</b>'],
    qualites: ['Rigueur'],
    pdf: 'assets/documents/fiche.pdf',
  });
  data.postes.push({
    id: 'partage',
    actif: true,
    fictif: true,
    regiment: troisieme.id,
    metier: metier.id,
  });
  const catalogue = modele(data, 'demo');
  const { container } = afficher(catalogue, <JobPanel {...premiereUnite(catalogue)} />);
  expect(screen.getByText('Préparer <b>les repas</b>')).toBeTruthy();
  expect(screen.getByText('Rigueur').className).toBe('chip');
  expect(screen.getByRole('link', { name: 'Consulter le PDF' }).getAttribute('href')).toBe(
    '/assets/documents/fiche.pdf',
  );
  expect(container.textContent).toContain('Également présenté dans');
  expect(container.textContent).toContain(troisieme.nom);
});

test('mode documentaire : modèles signalés comme exemples', () => {
  const catalogue = modele(documentaire(), 'documentaire');
  const { unite, lien } = premiereUnite(catalogue);
  const fiche = afficher(catalogue, <RegimentPanel unite={unite} />);
  expect(fiche.container.textContent).toContain('Exemples de présentation métiers');
  expect(fiche.container.textContent).toContain('Publication non autorisée');
  fiche.unmount();
  const metier = afficher(catalogue, <JobPanel unite={unite} lien={lien} />);
  expect(metier.container.textContent).toContain('Exemple de présentation · aucune offre');
});

test('mode publication : une unité sans métier validé l’indique', () => {
  const catalogue = modele(publiable(), 'publication');
  const [, deuxieme] = catalogue.unites;
  if (!deuxieme) throw new Error('Jeu de test incomplet');
  const { container } = afficher(catalogue, <RegimentPanel unite={deuxieme} />);
  expect(container.textContent).toContain('Métiers et postes à renseigner');
  expect(container.textContent).not.toContain('fictive.');
});
