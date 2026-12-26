import { defineConfig, devices } from '@playwright/test';

/** Adresse d'un site déjà lancé (conteneur Docker, serveur…). Par défaut, le build local est servi. */
const adresseExterne = process.env.BASE_URL;
const PORT = 4173;

export default defineConfig({
  testDir: 'e2e',
  fullyParallel: true,
  forbidOnly: !!process.env.CI,
  retries: process.env.CI ? 1 : 0,
  reporter: process.env.CI ? [['github'], ['html', { open: 'never' }]] : 'list',
  use: {
    baseURL: adresseExterne ?? `http://localhost:${PORT}`,
    trace: 'on-first-retry',
    // Navigateur déjà installé sur la machine, si Playwright ne peut pas télécharger le sien.
    launchOptions: { executablePath: process.env.CHROMIUM_PATH || undefined },
  },
  projects: [{ name: 'chromium', use: { ...devices['Desktop Chrome'] } }],
  webServer: adresseExterne
    ? undefined
    : {
        command: `npm run preview -- --port ${PORT} --strictPort`,
        port: PORT,
        reuseExistingServer: !process.env.CI,
        // Arrêt propre : Vite libère son verrou, sinon la série de tests suivante peut échouer au démarrage.
        gracefulShutdown: { signal: 'SIGTERM', timeout: 5000 },
      },
});
