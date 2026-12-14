import { defineConfig, loadEnv } from 'vite';
import react from '@vitejs/plugin-react';
import path from 'path';

export default defineConfig(({ command, mode }) => {
  const env = loadEnv(mode, process.cwd(), '');
  const isProdBuild = command === 'build';
  const appMode = isProdBuild
    ? 'integrated'
    : env.VITE_APP_MODE || (mode === 'integrated' ? 'integrated' : 'mock');
  const apiTarget = (env.VITE_API_BASE_URL || 'http://localhost:3000').replace(/\/+$/, '');

  return {
    plugins: [react()],
    define: {
      __G4X_IS_PROD__: JSON.stringify(isProdBuild),
      __G4X_BUILD_ENV__: JSON.stringify({
        VITE_APP_MODE: appMode,
        VITE_API_BASE_URL: env.VITE_API_BASE_URL || '',
        VITE_ENABLE_DEV_TOOLBAR: isProdBuild ? 'false' : env.VITE_ENABLE_DEV_TOOLBAR ?? 'true',
        PROD: isProdBuild,
        DEV: !isProdBuild,
      }),
    },
    resolve: {
      alias: {
        '@': path.resolve(import.meta.dirname, 'src'),
      },
    },
    server: {
      host: 'localhost',
      port: 5173,
      strictPort: true,
      proxy:
        appMode === 'integrated'
          ? {
              '/api': { target: apiTarget, changeOrigin: true },
              '/auth': { target: apiTarget, changeOrigin: true },
              '/OwnerGate': { target: apiTarget, changeOrigin: true },
              '/ownergate': { target: apiTarget, changeOrigin: true },
              '/legacy': { target: apiTarget, changeOrigin: true },
            }
          : undefined,
    },
    preview: {
      host: 'localhost',
      port: 4173,
    },
    build: {
      outDir: 'dist',
      emptyOutDir: true,
    },
  };
});
