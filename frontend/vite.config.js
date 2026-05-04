// Configuración de Vite. envDir apunta a la raíz del repo para reutilizar el .env
// único del proyecto (las variables VITE_* viven ahí). El dev server usa el puerto
// 5173 por defecto y los assets se sirven desde /.

import { defineConfig } from 'vite';
import react from '@vitejs/plugin-react';
import path from 'node:path';

export default defineConfig({
  plugins: [react()],
  envDir: path.resolve(__dirname, '..'),
  server: {
    port: 5173,
  },
});
