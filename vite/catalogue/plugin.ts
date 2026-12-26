import { existsSync, readFileSync, realpathSync } from 'node:fs';
import path from 'node:path';
import type { Plugin } from 'vite';
import type { CatalogueData, SourceData } from '../../src/types/catalogue.ts';
import { type ModeBuild, selectionner } from './selection.ts';
import { validerDonnees } from './validation.ts';

const TABLES = ['config', 'geographie', 'regiments', 'metiers', 'postes', 'presentation'] as const;
const MODES: readonly ModeBuild[] = ['demo', 'documentaire', 'publication'];
const TYPES_MEDIAS: Record<string, string> = {
  '.svg': 'image/svg+xml',
  '.png': 'image/png',
  '.jpg': 'image/jpeg',
  '.jpeg': 'image/jpeg',
  '.webp': 'image/webp',
  '.pdf': 'application/pdf',
};

interface Options {
  /** Dossier des fichiers JSON et des médias. */
  dossier: string;
  /** Mode de compilation ; `demo` par défaut. */
  mode?: string;
}

export function chargerSource(dossier: string): SourceData {
  const lire = (table: string): unknown =>
    JSON.parse(readFileSync(path.join(dossier, `${table}.json`), 'utf8'));
  const entrees = TABLES.filter(
    (t) => t !== 'presentation' || existsSync(path.join(dossier, `${t}.json`)),
  ).map((t) => [t, lire(t)]);
  return validerDonnees(Object.fromEntries(entrees));
}

/** Chemins des médias réellement référencés par les données retenues. */
export function mediasReferences({ regiments, metiers }: CatalogueData): string[] {
  const chemins = [
    ...regiments.flatMap((r) => [r.photo, r.insigne]),
    ...metiers.flatMap((m) => [m.photo, m.pdf]),
  ];
  return [...new Set(chemins.filter((c): c is string => !!c))].sort();
}

export function lireMedia(dossier: string, chemin: string): Buffer {
  const racine = realpathSync(dossier);
  const fichier = path.resolve(racine, chemin);
  if (!existsSync(fichier)) throw new Error(`Média introuvable : data/${chemin}`);
  if (!realpathSync(fichier).startsWith(racine + path.sep))
    throw new Error(`Média hors du dossier autorisé : ${chemin}`);
  const extension = path.extname(fichier).toLowerCase();
  if (!TYPES_MEDIAS[extension]) throw new Error(`Format de média non pris en charge : ${chemin}`);
  const contenu = readFileSync(fichier);
  if (
    extension === '.svg' &&
    /<script\b|\bon\w+\s*=|<!ENTITY|<foreignObject\b/i.test(contenu.toString('utf8'))
  )
    throw new Error(`SVG actif refusé : ${chemin}`);
  return contenu;
}

/**
 * Valide les données, applique le filtre du mode choisi puis expose le résultat
 * dans `virtual:catalogue` et `virtual:geographie`. Une donnée invalide ou non
 * autorisée interrompt la compilation. Seuls les médias référencés sont publiés.
 */
export function catalogue({ dossier, mode = 'demo' }: Options): Plugin {
  if (!MODES.includes(mode as ModeBuild))
    throw new Error(`FE_MODE inconnu : « ${mode} ». Valeurs acceptées : ${MODES.join(', ')}.`);

  let cache: SourceData | undefined;
  const donnees = () => {
    cache ??= selectionner(chargerSource(dossier), mode as ModeBuild);
    return cache;
  };
  // JSON.parse est plus rapide à analyser par le navigateur qu'un grand littéral objet.
  const module = (valeur: unknown) =>
    `export default JSON.parse(${JSON.stringify(JSON.stringify(valeur))});`;

  return {
    name: 'for-engagement:catalogue',
    resolveId: (id) =>
      id === 'virtual:catalogue' || id === 'virtual:geographie' ? `\0${id}` : undefined,
    load(id) {
      if (id !== '\0virtual:catalogue' && id !== '\0virtual:geographie') return;
      const { geographie, ...tables } = donnees();
      return module(id === '\0virtual:geographie' ? geographie : tables);
    },
    generateBundle() {
      for (const fileName of mediasReferences(donnees()))
        this.emitFile({ type: 'asset', fileName, source: lireMedia(dossier, fileName) });
    },
    configureServer(server) {
      server.watcher.add(dossier);
      server.watcher.on('change', (fichier) => {
        if (!fichier.startsWith(dossier + path.sep)) return;
        cache = undefined;
        server.moduleGraph.invalidateAll();
        server.ws.send({ type: 'full-reload' });
      });
      server.middlewares.use((req, res, next) => {
        const chemin = decodeURIComponent((req.url ?? '').split('?')[0] ?? '').slice(1);
        if (!mediasReferences(donnees()).includes(chemin)) return next();
        res.setHeader('Content-Type', TYPES_MEDIAS[path.extname(chemin).toLowerCase()] ?? '');
        res.end(lireMedia(dossier, chemin));
      });
    },
  };
}
