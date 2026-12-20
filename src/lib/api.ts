export const DEFAULT_CLOUD_API_BASE =
  'https://ais-pre-fyxaatitiht47lhttp2e62-454532104263.asia-northeast1.run.app';

const API_BASE_STORAGE_KEY = 'aridop_api_base_url_v1';

declare global {
  interface Window {
    Capacitor?: {
      isNativePlatform?: () => boolean;
      getPlatform?: () => string;
    };
  }
}

export function isApkRuntime(): boolean {
  if (typeof window === 'undefined') return false;
  if (window.Capacitor?.isNativePlatform?.()) return true;

  const { protocol, hostname, port } = window.location;
  if (protocol === 'capacitor:' || protocol === 'file:' || protocol === 'ionic:') {
    return true;
  }
  if (hostname === 'appassets.androidplatform.net') {
    return true;
  }

  const ua = typeof navigator !== 'undefined' ? navigator.userAgent : '';
  const isAndroidWebView = /Android/i.test(ua) && /\bwv\b/i.test(ua);
  if (isAndroidWebView) {
    return true;
  }

  // Capacitor on Android serves from https://localhost (port empty) or http://localhost without Vite port
  if (hostname === 'localhost' && (!port || port === '80' || port === '443')) {
    return true;
  }

  return false;
}

export function getStoredApiBaseUrl(): string {
  try {
    const raw = localStorage.getItem(API_BASE_STORAGE_KEY) ?? '';
    return raw.trim().replace(/\/+$/, '');
  } catch {
    return '';
  }
}

export function setStoredApiBaseUrl(url: string): void {
  try {
    const cleaned = url.trim().replace(/\/+$/, '');
    if (!cleaned) {
      localStorage.removeItem(API_BASE_STORAGE_KEY);
    } else {
      localStorage.setItem(API_BASE_STORAGE_KEY, cleaned);
    }
  } catch {
    // Ignore storage error
  }
}

export function getApiBaseUrl(): string {
  const override = getStoredApiBaseUrl();
  if (override) return override;

  const envUrl =
    typeof import.meta !== 'undefined' && import.meta.env?.VITE_API_BASE_URL
      ? String(import.meta.env.VITE_API_BASE_URL).trim().replace(/\/+$/, '')
      : '';
  if (envUrl) return envUrl;

  return isApkRuntime() ? DEFAULT_CLOUD_API_BASE : '';
}

export function getHostedWebAppUrl(): string {
  return getApiBaseUrl() || DEFAULT_CLOUD_API_BASE;
}

export function resolveApiUrl(path: string): string {
  if (/^https?:\/\//i.test(path)) return path;
  const normalizedPath = path.startsWith('/') ? path : `/${path}`;
  const base = getApiBaseUrl();
  return base ? `${base}${normalizedPath}` : normalizedPath;
}

export async function safeJsonFetch<T = Record<string, unknown>>(
  path: string,
  init?: RequestInit
): Promise<{ ok: boolean; status: number; data: T }> {
  const url = resolveApiUrl(path);
  const res = await fetch(url, init);
  const text = await res.text();
  let data: unknown = {};
  if (text) {
    try {
      data = JSON.parse(text);
    } catch {
      data = {
        error: res.ok
          ? 'Respons server bukan format JSON yang valid.'
          : `Server mengembalikan status ${res.status}.`,
      };
    }
  }
  return {
    ok: res.ok,
    status: res.status,
    data: data as T,
  };
}
