import { test } from '@playwright/test';

/** Produit les captures de `docs/captures` (npm run captures) ; ne vérifie rien. */
const CAPTURES = [
  { nom: 'ordinateur-accueil', width: 1440, height: 900, chemin: '/' },
  { nom: 'ordinateur-fiche-unite', width: 1440, height: 900, chemin: '/unites/demo-unite-04' },
  { nom: 'tablette-accueil', width: 768, height: 1024, chemin: '/' },
  { nom: 'telephone-accueil', width: 390, height: 844, chemin: '/' },
  { nom: 'telephone-horizontal', width: 844, height: 390, chemin: '/' },
];

for (const { nom, chemin, ...viewport } of CAPTURES)
  test.describe(() => {
    test.use({ viewport, deviceScaleFactor: 2 });
    test(nom, { tag: '@captures' }, async ({ page }) => {
      await page.goto(chemin);
      await page.locator('.marker-host').first().waitFor();
      await page.waitForTimeout(500);
      await page.screenshot({ path: `docs/captures/${nom}.png` });
    });
  });
