import { defineConfig, loadEnv } from 'vite';
import react from '@vitejs/plugin-react';
import { resolve } from 'node:path';
export default defineConfig(({ mode }) => {
  const backend = loadEnv(mode, resolve(__dirname, '../backend'), '');
  return {
    plugins: [react()],
    server: {
      host: '127.0.0.1',
      port: Number(process.env.WEB_PORT || backend.WEB_PORT || 5173),
      proxy: { '/api': process.env.SMARTSHELF_API_URL || `http://127.0.0.1:${backend.PORT || 3001}` },
    },
  };
});
