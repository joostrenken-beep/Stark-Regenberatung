import { defineConfig } from 'vite';
import react from '@vitejs/plugin-react';
import { resolve } from 'node:path';

/**
 * base-Pfad für GitHub Pages.
 * Die Seite liegt unter https://<user>.github.io/<repo-name>/ – deshalb muss
 * "base" dem Repository-Namen entsprechen. Der Deploy-Workflow setzt VITE_BASE
 * automatisch. Bei eigener Domain (z. B. www.stark-regen.de) VITE_BASE="/" setzen.
 */
export default defineConfig(({ command, isPreview }) => ({
  base: command === 'build' || isPreview ? (process.env.VITE_BASE ?? '/Stark-Regenberatung/') : '/',
  plugins: [react()],
  build: {
    target: 'es2020',
    chunkSizeWarningLimit: 1200,
    rollupOptions: {
      input: {
        main: resolve(import.meta.dirname, 'index.html'),
        impressum: resolve(import.meta.dirname, 'impressum.html'),
        datenschutz: resolve(import.meta.dirname, 'datenschutz.html'),
        pflege: resolve(import.meta.dirname, 'pflege.html'),
      },
    },
  },
}));
