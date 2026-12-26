import { z } from 'zod';
import type { SourceData } from '../../src/types/catalogue.ts';
import {
  associationSchema,
  configSchema,
  geographieSchema,
  metierSchema,
  presentationSchema,
  regimentSchema,
} from './schemas.ts';

/** Vérifie la forme des tables puis leurs relations. Lève une erreur listant toutes les anomalies. */
export function validerDonnees(input: unknown): SourceData {
  const data = validerForme(input);
  const erreurs = validerRelations(data);
  if (erreurs.length > 0) throw new Error(`Données invalides :\n- ${erreurs.join('\n- ')}`);
  return data;
}

const sourceSchema = z.object({
  config: configSchema,
  regiments: z.array(regimentSchema),
  metiers: z.array(metierSchema),
  postes: z.array(associationSchema),
  geographie: geographieSchema,
  presentation: presentationSchema.optional(),
});

function validerForme(input: unknown): SourceData {
  const result = sourceSchema.safeParse(input);
  if (result.success) return result.data;
  const lignes = result.error.issues.map((i) => `${i.path.join('.')} : ${i.message}`);
  throw new Error(`Données invalides :\n- ${lignes.join('\n- ')}`);
}

function validerRelations(data: SourceData): string[] {
  const { config, regiments, metiers, postes, geographie, presentation } = data;
  const erreurs: string[] = [];

  for (const [nom, table] of Object.entries({ regiments, metiers, postes })) {
    const vus = new Set<string>();
    for (const { id, fictif } of table) {
      if (vus.has(id)) erreurs.push(`${nom} : identifiant en double ${id}`);
      vus.add(id);
      if (config.mode === 'demonstration' && !fictif)
        erreurs.push(`${id} : une donnée réelle ne peut pas entrer dans le jeu fictif`);
      if (config.mode !== 'demonstration' && fictif)
        erreurs.push(`${id} : une donnée fictive ne peut pas entrer dans le référentiel réel`);
    }
  }

  const unites = new Map(regiments.map((r) => [r.id, r]));
  const jobs = new Map(metiers.map((m) => [m.id, m]));
  const communes = new Map(geographie.communes.map((c) => [c.code, c]));

  const selection = config.selectionRegiments;
  if (new Set(selection).size !== selection.length)
    erreurs.push('config : sélection contenant des identifiants en double');
  for (const id of selection)
    if (!unites.has(id)) erreurs.push(`config : unité sélectionnée inconnue ${id}`);

  for (const r of regiments) {
    const commune = communes.get(r.commune);
    if (r.repereConfirme && !commune)
      erreurs.push(`${r.id} : commune absente du référentiel public ${r.commune}`);
    if (commune && (commune.region !== r.region || commune.departement !== r.departement))
      erreurs.push(`${r.id} : rattachement communal contradictoire`);
  }

  const paires = new Set<string>();
  for (const p of postes) {
    const unite = unites.get(p.regiment);
    const metier = jobs.get(p.metier);
    if (!unite || !metier) erreurs.push(`${p.id} : association orpheline`);
    else if (unite.fictif !== metier.fictif || p.fictif !== unite.fictif)
      erreurs.push(`${p.id} : association entre réel et fictif interdite`);
    if (p.actif) {
      const cle = `${p.regiment}|${p.metier}`;
      if (paires.has(cle)) erreurs.push(`${p.id} : association active dupliquée ${cle}`);
      paires.add(cle);
    }
  }

  const exemples = new Set<string>();
  for (const { id } of presentation?.exemples ?? []) {
    if (exemples.has(id) || jobs.has(id))
      erreurs.push(`${id} : identifiant de présentation dupliqué`);
    exemples.add(id);
  }

  return erreurs;
}
