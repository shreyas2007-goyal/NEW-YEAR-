import { defineConfig } from 'vite';
import react from '@vitejs/plugin-react';
import tailwindcss from '@tailwindcss/vite';
import { viteApiPlugin } from './server/viteApiPlugin.ts';

export default defineConfig({
  plugins: [
    react(),
    tailwindcss(),
    viteApiPlugin(),
  ],
  server: {
    port: 5173,
    host: true,
  },
  build: {
    target: 'es2022',
    sourcemap: false,
  },
});
