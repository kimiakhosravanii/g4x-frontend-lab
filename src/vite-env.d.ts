/// <reference types="vite/client" />

interface ImportMetaEnv {
  readonly VITE_APP_MODE?: 'mock' | 'integrated';
  readonly VITE_API_BASE_URL?: string;
  readonly VITE_ENABLE_DEV_TOOLBAR?: string;
}

interface ImportMeta {
  readonly env: ImportMetaEnv;
}
