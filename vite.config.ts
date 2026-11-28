import { defineConfig, loadEnv } from 'vite';
import react from '@vitejs/plugin-react';
import path from 'path';

export default defineConfig(({ mode }) => {
  // Load environment variables from .env and process.env
  const env = loadEnv(mode, process.cwd(), '');
  const rawApiUrl =
    env.VITE_API_BASE_URL ||
    env.REACT_APP_API_BASE_URL ||
    env.API_BASE_URL ||
    process.env.VITE_API_BASE_URL ||
    process.env.REACT_APP_API_BASE_URL ||
    process.env.API_BASE_URL ||
    'http://127.0.0.1:8000';

  // Normalize: remove trailing slashes and any accidental /api/v1 suffix
  let normalizedApiUrl = rawApiUrl.trim().replace(/\/+$/, '');
  if (normalizedApiUrl.endsWith('/api/v1')) {
    normalizedApiUrl = normalizedApiUrl.slice(0, -7);
  }

  const host = process.env.HOST || '0.0.0.0';
  const port = process.env.PORT ? parseInt(process.env.PORT, 10) : 5173;

  return {
    plugins: [react()],
    resolve: {
      alias: {
        '@': path.resolve(__dirname, './src'),
      },
    },
    define: {
      // Expose strictly normalized public API URL to the browser
      'import.meta.env.VITE_API_BASE_URL': JSON.stringify(normalizedApiUrl),
    },
    server: {
      host,
      port,
    },
    build: {
      rollupOptions: {
        output: {
          manualChunks: {
            vendor: ['react', 'react-dom', 'react-router-dom'],
            query: ['@tanstack/react-query'],
            icons: ['lucide-react'],
          },
        },
      },
    },
  };
});
