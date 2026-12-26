import AxeBuilder from '@axe-core/playwright';
import { expect, type Page, test } from '@playwright/test';

const titre = (page: Page) => page.locator('#panel-title');
const reperes = (page: Page) => page.locator('.marker-host');
const compteur = (page: Page) => page.locator('.result-summary > span');

// Toute erreur de console, y compris une violation de la politique de sécurité, fait échouer le test.
const erreurs = new WeakMap<Page, string[]>();
test.beforeEach(({ page }) => {
  const messages: string[] = [];
  erreurs.set(page, messages);
  page.on('console', (m) => {
    if (m.type() === 'error' || m.type() === 'warning') messages.push(m.text());
  });
  page.on('pageerror', (e) => messages.push(e.message));
});
test.afterEach(({ page }) => expect(erreurs.get(page)).toEqual([]));

test('accueil : 21 unités sur 18 points', async ({ page }) => {
  await page.goto('/');
  await expect(compteur(page)).toHaveText('21 unités sur 21');
  await expect(page.locator('.count-detail')).toHaveText('21 avec repère · 18 points sur la carte');
  await expect(reperes(page)).toHaveCount(18);
  await expect(page).toHaveTitle('FOR ENGAGEMENT');
});

test('recherche et filtres : liste, carte et adresse restent synchronisées', async ({ page }) => {
  await page.goto('/');
  await page.locator('#search').pressSequentially('hyères', { delay: 5 });
  await expect(page.locator('#search')).toHaveValue('hyères');
  await expect(compteur(page)).toHaveText('1 unité sur 21');
  await expect(reperes(page)).toHaveCount(1);

  await page.getByRole('button', { name: 'Réinitialiser' }).click();
  await page.getByLabel('Région', { exact: true }).selectOption('93');
  await page.getByLabel('Famille de métiers').selectOption('Technique');
  await expect(compteur(page)).toHaveText('11 unités sur 21');
  await expect(reperes(page)).toHaveCount(10);

  await page.reload();
  await expect(page.getByLabel('Région', { exact: true })).toHaveValue('93');
  await expect(compteur(page)).toHaveText('11 unités sur 21');
});

test('parcours complet, filtres conservés, retour par Échap et par le navigateur', async ({
  page,
}) => {
  await page.goto('/');
  await page.getByLabel('Région', { exact: true }).selectOption('93');
  await page.locator('#search').fill('marseille');
  await page.locator('.regiment-row').click();
  await expect(page).toHaveURL(/\/unites\/demo-unite-\d+\?/);
  await expect(titre(page)).toBeFocused();
  await expect(page.locator('.marker-host.selected')).toHaveCount(1);

  await page.locator('.job-row', { hasText: 'Mécanicien' }).click();
  await expect(titre(page)).toHaveText('Mécanicien');
  await expect(page).toHaveTitle('Mécanicien · FOR ENGAGEMENT');

  await page.keyboard.press('Escape');
  await expect(titre(page)).toContainText('Unité fictive');
  await page.goBack();
  await expect(titre(page)).toHaveText('Mécanicien');
  await page.getByRole('button', { name: /^Fermer la fiche/ }).click();
  await expect(page.locator('#search')).toHaveValue('marseille');
  await expect(compteur(page)).toHaveText('1 unité sur 21');
});

test('point partagé : choix entre les unités de la commune', async ({ page }) => {
  await page.goto('/');
  await page.locator('[data-city="38524"]').click();
  await expect(page).toHaveURL('/communes/38524');
  await expect(titre(page)).toHaveText('Varces-Allières-et-Risset');
  await expect(page.locator('.regiment-row')).toHaveCount(2);
});

test('repères superposés : le clic ouvre le centre le plus proche', async ({ page }) => {
  await page.setViewportSize({ width: 1280, height: 720 });
  for (const [code, chemin] of [
    ['01032', /\/communes\/01032$/],
    ['69123', /\/unites\//],
  ] as const) {
    await page.goto('/');
    const zone = await page.locator(`[data-city="${code}"]`).boundingBox();
    if (!zone) throw new Error(`Repère absent : ${code}`);
    await page.mouse.click(zone.x + zone.width / 2, zone.y + zone.height / 2);
    await expect(page).toHaveURL(chemin);
  }
});

test('carte utilisable au clavier', async ({ page }) => {
  await page.goto('/');
  for (const touche of ['Enter', 'Space']) {
    await page.locator('[data-city="01032"]').focus();
    await page.keyboard.press(touche);
    await expect(titre(page)).toHaveText('Béligneux');
    await expect(titre(page)).toBeFocused();
    await page.keyboard.press('Escape');
    await expect(compteur(page)).toBeVisible();
  }
  await page.goto('/');
  await titre(page).waitFor();
  await page.keyboard.press('Tab');
  await page.keyboard.press('Enter');
  await expect(titre(page)).toBeFocused();
});

test('zoom, puis retour à la vue initiale', async ({ page }) => {
  await page.goto('/');
  const contour = page.locator('.leaflet-overlay-pane path').first();
  const largeur = async () => (await contour.boundingBox())?.width ?? 0;
  await titre(page).waitFor();
  const initiale = await largeur();
  const zoomer = page.getByRole('button', { name: 'Zoom avant' });
  const revenir = page.getByRole('button', { name: /^Vue initiale/ });
  await zoomer.click();
  await expect.poll(largeur).toBeGreaterThan(initiale * 1.3);
  await revenir.click();
  await expect.poll(largeur).toBeCloseTo(initiale, 0);
  // Même résultat si le bouton est utilisé pendant l'animation du zoom.
  await zoomer.click();
  await revenir.click();
  await page.waitForTimeout(400);
  expect(await largeur()).toBeCloseTo(initiale, 0);
  await expect(page.getByRole('status')).toHaveText('Vue des deux régions rétablie.');
});

test('adresse inconnue : retour à la liste, avec une annonce', async ({ page }) => {
  await page.goto('/unites/inconnue');
  await expect(page).toHaveURL('/');
  await expect(page.getByRole('status')).toHaveText(/Cette fiche est indisponible/);
});

test('les liens de l’ancienne version restent valides', async ({ page }) => {
  await page.goto('/#regiment=demo-unite-04&metier=demo-metier-04-1');
  await expect(page).toHaveURL('/unites/demo-unite-04/metiers/demo-metier-04-1');
  await expect(titre(page)).toHaveText('Cuisinier');
});

test('sources : mentions IGN et Leaflet, puis retour avec les filtres', async ({ page }) => {
  await page.goto('/?region=84');
  await page.locator('.map-source a').click();
  await expect(page.getByRole('heading', { level: 1 })).toHaveText('Sources et licences');
  await expect(page.getByText('Licence Ouverte Etalab 2.0')).toBeVisible();
  await expect(page.locator('pre')).toContainText('Volodymyr Agafonkin');
  await page.getByRole('link', { name: 'Revenir à la carte' }).click();
  await expect(compteur(page)).toHaveText('10 unités sur 21');
});

test('aucune ressource externe n’est demandée', async ({ page, baseURL }) => {
  const externes: string[] = [];
  page.on('request', (r) => {
    const { origin, protocol } = new URL(r.url());
    if (protocol.startsWith('http') && origin !== baseURL) externes.push(r.url());
  });
  await page.goto('/unites/demo-unite-01');
  await page.locator('.job-row').first().click();
  await page.goto('/sources');
  expect(externes).toEqual([]);
});

for (const chemin of [
  '/',
  '/communes/01032',
  '/unites/demo-unite-04',
  '/unites/demo-unite-04/metiers/demo-metier-04-1',
  '/sources',
])
  test(`accessibilité automatique : ${chemin}`, async ({ page }) => {
    await page.goto(chemin);
    await page.locator('h1').waitFor();
    const { violations } = await new AxeBuilder({ page })
      .withTags(['wcag2a', 'wcag2aa', 'wcag21a', 'wcag21aa'])
      .analyze();
    expect(violations.map((v) => `${v.id} : ${v.nodes.map((n) => n.target).join(' | ')}`)).toEqual(
      [],
    );
  });
