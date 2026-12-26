import path from 'node:path';
import { pathToFileURL } from 'node:url';
import { expect, type Page, test } from '@playwright/test';
import pixelmatch from 'pixelmatch';
import { PNG } from 'pngjs';

/**
 * Conformité à la charte graphique : l'application et la démonstration V006 validée
 * sont ouvertes dans le même navigateur, puis comparées pixel par pixel.
 *
 * Ce test est un garde-fou. Il doit échouer dès que l'apparence change ; ne le
 * modifier que si une évolution de la charte a été validée.
 */
const REFERENCE = pathToFileURL(path.resolve('e2e/reference/charte-v006.html')).href;

const ECRANS = [
  { width: 360, height: 740 },
  { width: 390, height: 844 },
  { width: 768, height: 1024 },
  { width: 1024, height: 768 },
  { width: 1280, height: 720 },
  { width: 1440, height: 900 },
  { width: 1920, height: 1080 },
];

interface Scenario {
  nom: string;
  hash?: string;
  chemin?: string;
  actions?: (page: Page) => Promise<unknown>;
}

const basDuPanneau = (page: Page) =>
  page.evaluate(() => {
    const panneau = document.querySelector('.panel');
    if (panneau) panneau.scrollTop = panneau.scrollHeight;
    window.scrollTo(0, document.documentElement.scrollHeight);
  });

const SCENARIOS: Scenario[] = [
  { nom: 'accueil' },
  { nom: 'accueil, bas de la liste', actions: basDuPanneau },
  { nom: 'recherche sans accent', actions: (p) => p.fill('#search', 'hyeres') },
  { nom: 'aucun résultat', actions: (p) => p.fill('#search', 'introuvable') },
  {
    nom: 'filtres combinés',
    actions: async (p) => {
      await p.selectOption('#region-filter', '93');
      await p.selectOption('#family-filter', 'Technique');
    },
  },
  {
    nom: 'survol d’un repère',
    actions: async (p) => {
      const zone = await p.locator('[data-city="74010"]').boundingBox();
      if (!zone) throw new Error('Repère d’Annecy absent');
      await p.mouse.move(zone.x + zone.width / 2, zone.y + zone.height / 2, { steps: 2 });
    },
  },
  {
    nom: 'carte zoomée',
    actions: async (p) => {
      await p.getByRole('button', { name: 'Zoom avant' }).click();
      await p.getByRole('button', { name: 'Zoom avant' }).click();
      await p.mouse.move(0, 0);
    },
  },
  { nom: 'commune partagée', hash: '#commune=01032', chemin: '/communes/01032' },
  { nom: 'fiche unité', hash: '#regiment=demo-unite-04', chemin: '/unites/demo-unite-04' },
  {
    nom: 'fiche unité, bas de page',
    hash: '#regiment=demo-unite-18',
    chemin: '/unites/demo-unite-18',
    actions: basDuPanneau,
  },
  {
    nom: 'fiche métier',
    hash: '#regiment=demo-unite-04&metier=demo-metier-04-1',
    chemin: '/unites/demo-unite-04/metiers/demo-metier-04-1',
  },
  {
    nom: 'fiche métier, bas de page',
    hash: '#regiment=demo-unite-04&metier=demo-metier-04-2',
    chemin: '/unites/demo-unite-04/metiers/demo-metier-04-2',
    actions: basDuPanneau,
  },
];

/** Capture la page une fois deux images successives identiques. */
async function capturer(page: Page, adresse: string, actions: Scenario['actions']) {
  await page.emulateMedia({ reducedMotion: 'reduce' });
  await page.goto(adresse);
  await page.locator('#panel-title').waitFor();
  await page.locator('.marker-host').first().waitFor();
  await page.waitForTimeout(250); // recadrage différé de la carte
  await actions?.(page);
  let precedente = await page.screenshot();
  for (let essai = 0; essai < 20; essai++) {
    await page.waitForTimeout(100);
    const image = await page.screenshot();
    if (image.equals(precedente)) return PNG.sync.read(image);
    precedente = image;
  }
  throw new Error(`Affichage instable : ${adresse}`);
}

for (const ecran of ECRANS) {
  test.describe(`${ecran.width} × ${ecran.height}`, { tag: '@charte' }, () => {
    test.use({ viewport: ecran });

    for (const { nom, hash = '', chemin = '/', actions } of SCENARIOS) {
      test(nom, async ({ page, context }, testInfo) => {
        const reference = await capturer(await context.newPage(), REFERENCE + hash, actions);
        await page.bringToFront();
        const application = await capturer(page, chemin, actions);
        const { width, height } = reference;
        expect([application.width, application.height]).toEqual([width, height]);

        const ecart = new PNG({ width, height });
        const pixels = pixelmatch(reference.data, application.data, ecart.data, width, height, {
          threshold: 0,
          includeAA: true,
        });
        if (pixels > 0)
          for (const [name, png] of Object.entries({ reference, application, ecart }))
            await testInfo.attach(name, {
              body: PNG.sync.write(png),
              contentType: 'image/png',
            });
        expect(pixels, 'pixels différents de la charte V006').toBe(0);
      });
    }
  });
}
