import { useState } from 'react';
import { createBrowserRouter } from 'react-router';
import { RouterProvider } from 'react-router/dom';
import { ErrorBoundary } from './components/layout/ErrorBoundary';
import { CatalogueContext } from './context/catalogue';
import type { Catalogue } from './lib/catalogue';
import { chemins } from './lib/routes';
import { MapPage } from './pages/MapPage';
import { SourcesPage } from './pages/SourcesPage';

// MapPage couvre toutes les fiches : la carte reste montée d'une fiche à l'autre.
const creerRouteur = () =>
  createBrowserRouter([
    { path: chemins.sources, element: <SourcesPage /> },
    { path: '*', element: <MapPage /> },
  ]);

export function App({ catalogue }: { catalogue: Catalogue }) {
  const [routeur] = useState(creerRouteur);
  return (
    <ErrorBoundary>
      <CatalogueContext value={catalogue}>
        <RouterProvider router={routeur} />
      </CatalogueContext>
    </ErrorBoundary>
  );
}
