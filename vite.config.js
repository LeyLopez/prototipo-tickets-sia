import { defineConfig } from 'vite';
import react from '@vitejs/plugin-react';

// base relativa: permite publicar en GitHub Pages, Vercel o Netlify sin cambios
export default defineConfig({
  plugins: [react()],
  base: './',
});
