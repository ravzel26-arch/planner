import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import tailwindcss from '@tailwindcss/vite';
import react from '@vitejs/plugin-react';
import { defineConfig } from 'vite';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const localBackendEnv = path.resolve(__dirname, '../backend/.env');

export default defineConfig({
  plugins: [react(), tailwindcss()],
  envDir: fs.existsSync(localBackendEnv) ? path.resolve(__dirname, '../backend') : __dirname,
  resolve: {
    alias: {
      '@backend': path.resolve(__dirname, './src/backend'),
      '@': path.resolve(__dirname, './src'),
    },
  },
  server: {
    port: 5173,
    strictPort: false,
  },
});
