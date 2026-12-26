import donnees from 'virtual:catalogue';
import geographie from 'virtual:geographie';
import { StrictMode } from 'react';
import { createRoot } from 'react-dom/client';
import { App } from './App';
import { creerCatalogue } from './lib/catalogue';
import { cheminDepuisAncienneAdresse } from './lib/routes';
import 'leaflet/dist/leaflet.css';
import './styles/theme.css';
import './styles/interface.css';
import './styles/app.css';

// Un lien partagé depuis l'ancienne version est converti avant le démarrage du routeur.
const chemin = cheminDepuisAncienneAdresse(window.location.hash);
if (chemin) window.history.replaceState(null, '', chemin);

const racine = document.getElementById('root');
if (!racine) throw new Error('Élément #root absent de index.html');

createRoot(racine).render(
  <StrictMode>
    <App catalogue={creerCatalogue(donnees, geographie)} />
  </StrictMode>,
);
