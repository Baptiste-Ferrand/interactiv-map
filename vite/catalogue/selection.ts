import type { Metier, Regiment, SourceData } from '../../src/types/catalogue.ts';

export type ModeBuild = 'demo' | 'documentaire' | 'publication';

const NOMBRE_UNITES_PUBLICATION = 9;

/**
 * Retient les seules données autorisées pour le mode de compilation.
 *
 * Le site étant exclusivement front-end, tout ce qui est livré au navigateur est
 * lisible par tous : ce qui n'est pas autorisé doit être éliminé ici, jamais
 * simplement masqué dans l'interface.
 */
export function selectionner(source: SourceData, mode: ModeBuild): SourceData {
  const data = selectionParMode[mode](source);
  const codes = new Set(data.regiments.map((r) => r.commune));
  return {
    ...data,
    geographie: {
      ...data.geographie,
      communes: data.geographie.communes.filter((c) => codes.has(c.code)),
    },
  };
}

const selectionParMode: Record<ModeBuild, (source: SourceData) => SourceData> = {
  demo: selectionDemo,
  documentaire: selectionDocumentaire,
  publication: selectionPublication,
};

const tables = (d: SourceData) => [...d.regiments, ...d.metiers, ...d.postes];

function selectionDemo({ presentation: _, ...source }: SourceData): SourceData {
  if (source.config.mode !== 'demonstration' || tables(source).some((x) => !x.fictif))
    throw new Error('Le jeu de démonstration doit être exclusivement fictif.');

  const choisies = new Set(source.config.selectionRegiments);
  const regiments = source.regiments.filter((r) => r.actif && choisies.has(r.id));
  const ids = new Set(regiments.map((r) => r.id));
  const actifs = new Set(source.metiers.filter((m) => m.actif).map((m) => m.id));
  const postes = source.postes.filter(
    (p) => p.actif && ids.has(p.regiment) && actifs.has(p.metier),
  );
  const utilises = new Set(postes.map((p) => p.metier));
  return {
    ...source,
    regiments,
    postes,
    metiers: source.metiers.filter((m) => utilises.has(m.id)),
    config: { ...source.config, selectionRegiments: regiments.map((r) => r.id) },
  };
}

/** Aperçu interne : fiches et visas source conservés. Ne jamais exposer publiquement. */
function selectionDocumentaire(source: SourceData): SourceData {
  if (source.config.mode !== 'documentaire' || tables(source).some((x) => x.fictif))
    throw new Error('Le mode documentaire doit rester distinct du jeu fictif.');
  return source;
}

const renseigne = (texte: string | null | undefined): texte is string => !!texte?.trim();

const unitePubliable = (r: Regiment | undefined): r is Regiment & { texteCommunication: string } =>
  !!r &&
  !r.fictif &&
  r.actif &&
  r.publication_autorisee === true &&
  r.repereConfirme &&
  renseigne(r.texteCommunication) &&
  (!r.photo || r.photoAutorisee === true) &&
  (!r.insigne || r.insigneAutorise === true);

const metierPubliable = (m: Metier): m is Metier & { texteCommunication: string } =>
  !m.fictif &&
  m.actif &&
  m.publication_autorisee === true &&
  renseigne(m.texteCommunication) &&
  (!m.photo || m.photoAutorisee === true) &&
  (!m.pdf || m.pdfAutorise === true);

function selectionPublication(source: SourceData): SourceData {
  const selection = source.config.selectionRegiments;
  const parId = new Map(source.regiments.map((r) => [r.id, r]));
  const unites = selection.map((id) => parId.get(id)).filter(unitePubliable);
  if (
    unites.length !== NOMBRE_UNITES_PUBLICATION ||
    selection.length !== NOMBRE_UNITES_PUBLICATION ||
    new Set(selection).size !== NOMBRE_UNITES_PUBLICATION
  )
    throw new Error(
      'DIFFUSION REFUSÉE : neuf unités sélectionnées, repères, textes et autorisations explicites requis.',
    );

  const ids = new Set(selection);
  const metiers = new Map(source.metiers.filter(metierPubliable).map((m) => [m.id, m]));
  const postes = source.postes.filter(
    (p) =>
      !p.fictif && p.actif && p.validee === true && ids.has(p.regiment) && metiers.has(p.metier),
  );
  const utilises = new Set(postes.map((p) => p.metier));

  for (const item of [...unites, ...[...metiers.values()].filter((m) => utilises.has(m.id))])
    exigerCredits(item);

  // Liste blanche : notes, sources internes et contenus non sélectionnés ne passent pas.
  return {
    config: {
      mode: 'publication',
      titre: 'FOR ENGAGEMENT',
      publicationPrete: true,
      selectionRegiments: selection,
    },
    regiments: unites.map((r) => ({
      id: r.id,
      actif: true,
      publication_autorisee: true,
      fictif: false,
      nom: r.nom,
      sigle: r.sigle,
      categorie: r.categorie,
      commune: r.commune,
      communeNom: r.communeNom,
      region: r.region,
      departement: r.departement,
      repereConfirme: true,
      presentation: r.texteCommunication,
      photo: r.photo ?? '',
      insigne: r.insigne ?? '',
      photoCredit: r.photoCredit ?? '',
      insigneCredit: r.insigneCredit ?? '',
    })),
    metiers: [...metiers.values()]
      .filter((m) => utilises.has(m.id))
      .map((m) => ({
        id: m.id,
        actif: true,
        publication_autorisee: true,
        fictif: false,
        titre: m.titre,
        famille: m.famille,
        accroche: m.accroche,
        description: m.texteCommunication,
        activites: m.activites,
        qualites: m.qualites,
        formation: m.formation,
        conditionsAcces: m.conditionsAcces,
        photo: m.photo ?? '',
        pdf: m.pdf ?? '',
        photoCredit: m.photoCredit ?? '',
        pdfCredit: m.pdfCredit ?? '',
      })),
    postes: postes.map((p) => ({
      id: p.id,
      actif: true,
      fictif: false,
      validee: true,
      regiment: p.regiment,
      metier: p.metier,
      precision: p.texteCommunication ?? '',
    })),
    geographie: source.geographie,
  };
}

function exigerCredits(item: Regiment | Metier): void {
  const medias: [string, string | undefined, string | undefined][] =
    'titre' in item
      ? [
          ['photo', item.photo, item.photoCredit],
          ['pdf', item.pdf, item.pdfCredit],
        ]
      : [
          ['photo', item.photo, item.photoCredit],
          ['insigne', item.insigne, item.insigneCredit],
        ];
  for (const [champ, chemin, credit] of medias)
    if (chemin && !renseigne(credit))
      throw new Error(`Crédit ou mention de provenance requis : ${item.id} / ${champ}`);
}
