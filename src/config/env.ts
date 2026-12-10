/**
 * Centralized Frontend Environment Configuration
 *
 * Strictly separates:
 * - Mock mode (VITE_APP_MODE=mock): independent local frontend development with simulated transport
 * - Integrated mode (VITE_APP_MODE=integrated): connects to an explicitly configured local or authorized staging backend
 * - Production builds (PROD=true): mock mode and DevToolbar are unconditionally disabled
 *
 * Never defaults to any production domain.
 */

export type AppMode = 'mock' | 'integrated';

export interface FrontendEnvConfig {
  appMode: AppMode;
  apiBaseUrl: string;
  enableDevToolbar: boolean;
  isProdBuild: boolean;
  isDevBuild: boolean;
}

declare const __G4X_BUILD_ENV__:
  | {
      VITE_APP_MODE?: string;
      VITE_API_BASE_URL?: string;
      VITE_ENABLE_DEV_TOOLBAR?: string;
      PROD?: boolean;
      DEV?: boolean;
    }
  | undefined;

function getRawMetaEnv(): Record<string, any> {
  if (typeof __G4X_BUILD_ENV__ !== 'undefined' && __G4X_BUILD_ENV__) {
    return __G4X_BUILD_ENV__;
  }
  const g = globalThis as Record<string, any>;
  if (g.__G4X_TEST_ENV__ && typeof g.__G4X_TEST_ENV__ === 'object') {
    return g.__G4X_TEST_ENV__;
  }
  return {};
}

export function getFrontendEnvConfig(): FrontendEnvConfig {
  const raw = getRawMetaEnv();
  const isProdBuild = Boolean(raw.PROD);
  const isDevBuild = Boolean(raw.DEV);

  // Production builds MUST NEVER allow mock mode or DevToolbar
  if (isProdBuild) {
    return {
      appMode: 'integrated',
      apiBaseUrl: typeof raw.VITE_API_BASE_URL === 'string' ? raw.VITE_API_BASE_URL.trim().replace(/\/+$/, '') : '',
      enableDevToolbar: false,
      isProdBuild: true,
      isDevBuild: false,
    };
  }

  const rawMode = typeof raw.VITE_APP_MODE === 'string' ? raw.VITE_APP_MODE.trim().toLowerCase() : '';
  const appMode: AppMode = rawMode === 'integrated' ? 'integrated' : rawMode === 'mock' ? 'mock' : isDevBuild ? 'mock' : 'integrated';

  const apiBaseUrl = typeof raw.VITE_API_BASE_URL === 'string' ? raw.VITE_API_BASE_URL.trim().replace(/\/+$/, '') : '';
  const rawToolbar = typeof raw.VITE_ENABLE_DEV_TOOLBAR === 'string' ? raw.VITE_ENABLE_DEV_TOOLBAR.trim().toLowerCase() : '';
  const enableDevToolbar = isDevBuild && rawToolbar !== 'false';

  return {
    appMode,
    apiBaseUrl,
    enableDevToolbar,
    isProdBuild,
    isDevBuild,
  };
}

export function isIntegratedMode(): boolean {
  return getFrontendEnvConfig().appMode === 'integrated';
}

export function isDevToolbarEnabled(): boolean {
  const cfg = getFrontendEnvConfig();
  return !cfg.isProdBuild && cfg.isDevBuild && cfg.enableDevToolbar;
}

export function resolveApiEndpoint(endpoint: string): string {
  if (/^https?:\/\//i.test(endpoint)) {
    return endpoint;
  }
  const cfg = getFrontendEnvConfig();
  if (cfg.appMode === 'integrated' && cfg.apiBaseUrl) {
    const normalizedPath = endpoint.startsWith('/') ? endpoint : `/${endpoint}`;
    return `${cfg.apiBaseUrl}${normalizedPath}`;
  }
  return endpoint;
}
