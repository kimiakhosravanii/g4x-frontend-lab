/**
 * Centralized API Client for G4X Community
 * Utilizes standard HTTP cookies (HttpOnly session cookie)
 * Handles CSRF token extraction and injection for mutating methods
 * Routes through Mock Transport ONLY when explicit dev mock mode is active
 */

import { isMockModeActive, isProdCompileTime, resolveApiEndpoint } from '../config/env';

let cachedCsrfToken: string | null = null;
let mockManagerPromise: Promise<typeof import('../mock/mockManager')> | null = null;

export async function getCsrfToken(): Promise<string | null> {
  if (!isProdCompileTime() && isMockModeActive()) {
    return 'mock-csrf-token-g4x-lab';
  }
  if (cachedCsrfToken) return cachedCsrfToken;
  try {
    const res = await fetch(resolveApiEndpoint('/api/csrf-token'), {
      credentials: 'include',
      headers: { Accept: 'application/json' },
    });
    if (res.ok) {
      const data = await res.json();
      cachedCsrfToken = data.csrfToken;
      return cachedCsrfToken;
    }
  } catch (err) {
    console.warn('[API] Could not fetch CSRF token:', err);
  }
  return null;
}

export function clearCsrfTokenCache(): void {
  cachedCsrfToken = null;
}

export async function apiRequest<T = any>(
  endpoint: string,
  options: RequestInit = {}
): Promise<T> {
  if ((typeof __G4X_IS_PROD__ === 'undefined' || !__G4X_IS_PROD__) && isMockModeActive()) {
    mockManagerPromise ??= import('../mock/mockManager');
    const { handleMockRequest } = await mockManagerPromise;
    return await handleMockRequest<T>(endpoint, options);
  }

  const method = (options.method || 'GET').toUpperCase();
  const headers: Record<string, string> = {
    Accept: 'application/json',
    ...(options.headers as Record<string, string>),
  };

  if (['POST', 'PUT', 'PATCH', 'DELETE'].includes(method)) {
    const token = await getCsrfToken();
    if (token) {
      headers['x-csrf-token'] = token;
    }
    if (!headers['Content-Type'] && options.body && typeof options.body === 'string') {
      headers['Content-Type'] = 'application/json';
    }
  }

  const response = await fetch(resolveApiEndpoint(endpoint), {
    ...options,
    headers,
    credentials: 'include',
  });

  if (!response.ok) {
    let errorDetail = `Request failed with status ${response.status}`;
    try {
      const errJson = await response.json();
      if (errJson && typeof errJson === 'object') {
        errorDetail = errJson.message || errJson.error || errorDetail;
      }
    } catch {
      // not a json response
    }
    const error: any = new Error(errorDetail);
    error.status = response.status;
    throw error;
  }

  const contentType = response.headers.get('content-type');
  if (contentType && contentType.includes('application/json')) {
    return (await response.json()) as T;
  }
  return {} as T;
}
