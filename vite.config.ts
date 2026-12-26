import path from 'node:path';
import react from '@vitejs/plugin-react';
import { defineConfig } from 'vitest/config';
import { catalogue } from './vite/catalogue/plugin.ts';

export default defineConfig({
  plugins: [
    react(),
    catalogue({
      dossier: path.resolve(import.meta.dirname, 'data'),
      mode: process.env.FE_MODE || undefined,
    }),
  ],
  build: {
    // Fichiers versionnés par empreinte dans /static ; /assets reste réservé aux médias des fiches.
    assetsDir: 'static',
    // La géographie (≈ 590 Ko, 190 Ko compressés) est isolée dans son propre fichier.
    chunkSizeWarningLimit: 700,
    license: { fileName: 'licences-tierces.md' },
    modulePreload: { polyfill: false },
    rolldownOptions: {
      output: {
        codeSplitting: {
          groups: [
            { name: 'geographie', test: /virtual:geographie/ },
            { name: 'vendor', test: /node_modules/ },
          ],
        },
      },
    },
  },
  test: {
    environment: 'jsdom',
    include: ['tests/**/*.test.{ts,tsx}'],
    setupFiles: ['tests/setup.ts'],
  },
});
