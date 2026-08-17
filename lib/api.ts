import axios, { type AxiosError } from 'axios';

export type ApiSuccess<T> = { success: true; message: string; data: T };
export type ApiFailure = { success: false; message: string; code?: string };

const TOKEN_KEY = 'jiffit.dashboard.accessToken';
const REFRESH_KEY = 'jiffit.dashboard.refreshToken';

export function getAccessToken() {
  if (typeof window === 'undefined') return null;
  return window.localStorage.getItem(TOKEN_KEY);
}

export function getRefreshToken() {
  if (typeof window === 'undefined') return null;
  return window.localStorage.getItem(REFRESH_KEY);
}

export function setSessionTokens(accessToken: string, refreshToken: string) {
  window.localStorage.setItem(TOKEN_KEY, accessToken);
  window.localStorage.setItem(REFRESH_KEY, refreshToken);
}

export function clearSessionTokens() {
  window.localStorage.removeItem(TOKEN_KEY);
  window.localStorage.removeItem(REFRESH_KEY);
}

export const api = axios.create({
  baseURL: '/api/v1',
  timeout: 20_000,
});

api.interceptors.request.use((config) => {
  const token = getAccessToken();
  if (token) {
    config.headers.Authorization = `Bearer ${token}`;
  }
  return config;
});

let refreshing: Promise<string | null> | null = null;

async function refreshAccessToken(): Promise<string | null> {
  const refreshToken = getRefreshToken();
  if (!refreshToken) return null;
  const response = await axios.post<ApiSuccess<{ accessToken: string; refreshToken: string }>>(
    '/api/v1/auth/dashboard/refresh',
    { refreshToken },
  );
  const { accessToken, refreshToken: nextRefresh } = response.data.data;
  setSessionTokens(accessToken, nextRefresh);
  return accessToken;
}

api.interceptors.response.use(
  (response) => response,
  async (error: AxiosError<ApiFailure>) => {
    const original = error.config;
    if (!original || error.response?.status !== 401 || (original as { _retry?: boolean })._retry) {
      return Promise.reject(error);
    }
    (original as { _retry?: boolean })._retry = true;
    try {
      refreshing ??= refreshAccessToken().finally(() => {
        refreshing = null;
      });
      const token = await refreshing;
      if (!token) throw error;
      original.headers.Authorization = `Bearer ${token}`;
      return api.request(original);
    } catch {
      clearSessionTokens();
      if (typeof window !== 'undefined' && window.location.pathname !== '/login') {
        window.location.href = '/login';
      }
      return Promise.reject(error);
    }
  },
);

export async function apiData<T>(promise: Promise<{ data: ApiSuccess<T> }>): Promise<T> {
  const response = await promise;
  return response.data.data;
}

export function apiErrorMessage(error: unknown, fallback = 'Request failed') {
  if (axios.isAxiosError(error)) {
    const payload = error.response?.data as ApiFailure | undefined;
    return payload?.message || error.message || fallback;
  }
  return fallback;
}
