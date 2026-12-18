import axios from "axios";
import { useAuthStore } from "@/stores/auth-store";

const apiClient = axios.create({
  baseURL: process.env.NEXT_PUBLIC_API_BASE_URL ?? "/api/v1",
  headers: { "Content-Type": "application/json" },
});

apiClient.interceptors.request.use((config) => {
  const token = useAuthStore.getState().accessToken;
  if (token) {
    config.headers.Authorization = `Bearer ${token}`;
  }
  return config;
});

// A 401 from these is the answer itself (wrong password), not an expired session to renew.
const NO_REFRESH_PATHS = ["/auth/dashboard/login", "/auth/dashboard/refresh"];

// The server refused the refresh token, so the session is really over.
const SESSION_REJECTED = new Set([400, 401, 403, 422]);

// null: session rejected. undefined: no usable answer (offline, timeout, 429, 5xx).
let _refreshing: Promise<string | null | undefined> | null = null;

apiClient.interceptors.response.use(
  (response) => response,
  async (error) => {
    const original = error.config;

    // Only attempt refresh on 401, and only once per request
    if (
      error.response?.status !== 401 ||
      !original ||
      original._retried ||
      NO_REFRESH_PATHS.some((path) => String(original.url ?? "").includes(path))
    ) {
      return Promise.reject(error);
    }

    original._retried = true;

    const { refreshToken, setAuth, logout, user } = useAuthStore.getState();
    if (!refreshToken) {
      logout();
      if (typeof window !== "undefined") window.location.href = "/login";
      return Promise.reject(error);
    }

    // Deduplicate: if another request already started a refresh, wait for it
    if (!_refreshing) {
      _refreshing = axios
        .post(`${process.env.NEXT_PUBLIC_API_BASE_URL ?? "/api/v1"}/auth/dashboard/refresh`, { refreshToken })
        .then((res) => {
          const { accessToken, refreshToken: newRefresh } = res.data.data as {
            accessToken: string;
            refreshToken: string;
          };
          if (user) setAuth(user, accessToken, newRefresh);
          return accessToken;
        })
        .catch((refreshError) => (SESSION_REJECTED.has(refreshError?.response?.status) ? null : undefined))
        .finally(() => {
          _refreshing = null;
        });
    }

    const newToken = await _refreshing;

    if (newToken === null) {
      logout();
      if (typeof window !== "undefined") window.location.href = "/login";
      return Promise.reject(error);
    }
    // A dropped signal is no reason to sign someone out; the next request tries again.
    if (newToken === undefined) return Promise.reject(error);

    // Retry the original request with the new token
    original.headers.Authorization = `Bearer ${newToken}`;
    return apiClient(original);
  },
);

export default apiClient;
