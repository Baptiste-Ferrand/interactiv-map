import { expect, type Page, test } from '@playwright/test';

const ECRANS = [
  { nom: 'petit téléphone', width: 320, height: 568 },
  { nom: 'téléphone', width: 390, height: 844 },
  { nom: 'téléphone horizontal', width: 844, height: 390 },
  { nom: 'petit téléphone horizontal', width: 667, height: 375 },
  { nom: 'tablette', width: 768, height: 1024 },
  { nom: 'tablette horizontale', width: 1024, height: 768 },
  { nom: 'portable', width: 1366, height: 768 },
  { nom: 'grand écran', width: 2560, height: 1440 },
];

/** Rectangle occupé à l'écran par les contours des départements. */
const territoire = (page: Page) =>
  page.evaluate(() => {
    const rects = [...document.querySelectorAll('.leaflet-overlay-pane path')].map((e) =>
      e.getBoundingClientRect(),
    );
    const left = Math.min(...rects.map((r) => r.left));
    const top = Math.min(...rects.map((r) => r.top));
    return {
      left,
      top,
      right: Math.max(...rects.map((r) => r.right)),
      bottom: Math.max(...rects.map((r) => r.bottom)),
      width: Math.max(...rects.map((r) => r.right)) - left,
    };
  });

for (const { nom, ...viewport } of ECRANS)
  test.describe(`${nom} (${viewport.width} × ${viewport.height})`, () => {
    test.use({ viewport });

    test('aucun débordement horizontal', async ({ page }) => {
      for (const chemin of [
        '/',
        '/unites/demo-unite-04',
        '/unites/demo-unite-04/metiers/demo-metier-04-1',
        '/sources',
      ]) {
        await page.goto(chemin);
        await page.locator('h1').waitFor();
        const debordement = await page.evaluate(
          () => document.documentElement.scrollWidth - document.documentElement.clientWidth,
        );
        expect(debordement, chemin).toBe(0);
      }
    });

    test('les deux régions sont lisibles et entièrement visibles', async ({ page }) => {
      await page.goto('/');
      await page.locator('.marker-host').first().waitFor();
      const cadre = await page.locator('#map').boundingBox();
      if (!cadre) throw new Error('Carte absente');
      const t = await territoire(page);
      expect(t.width).toBeGreaterThan(170);
      expect(t.left).toBeGreaterThanOrEqual(cadre.x);
      expect(t.right).toBeLessThanOrEqual(cadre.x + cadre.width);
      expect(t.top).toBeGreaterThanOrEqual(cadre.y);
      expect(t.bottom).toBeLessThanOrEqual(cadre.y + cadre.height);
    });

    test('ouvrir une fiche l’amène à l’écran', async ({ page }) => {
      await page.goto('/');
      await page.locator('.regiment-row').first().click();
      await expect(page.locator('.back-button')).toBeInViewport();
      await expect(page.locator('#panel-title')).toHaveText('Unité fictive 01');
    });
  });

test('rotation du téléphone : la carte se recadre', async ({ page }) => {
  await page.setViewportSize({ width: 390, height: 844 });
  await page.goto('/');
  await page.locator('.marker-host').first().waitFor();
  await page.setViewportSize({ width: 844, height: 390 });
  await expect.poll(async () => (await territoire(page)).left).toBeGreaterThan(180);
  await page.setViewportSize({ width: 390, height: 844 });
  await expect.poll(async () => (await territoire(page)).right).toBeLessThan(345);
});
