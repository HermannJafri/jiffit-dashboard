'use client';

import { create } from 'zustand';
import { persist } from 'zustand/middleware';
import { api, apiData, clearSessionTokens, setSessionTokens } from '../lib/api';

export type DashboardUser = {
  id: number;
  username: string;
  name: string;
  role: string;
  mustResetPassword: boolean;
  cityId: number | null;
  hubId: number | null;
};

type AuthState = {
  user: DashboardUser | null;
  hydrated: boolean;
  setHydrated: () => void;
  login: (username: string, password: string) => Promise<DashboardUser>;
  logout: () => Promise<void>;
};

export const useAuthStore = create<AuthState>()(
  persist(
    (set) => ({
      user: null,
      hydrated: false,
      setHydrated: () => set({ hydrated: true }),
      login: async (username, password) => {
        const data = await apiData<{
          accessToken: string;
          refreshToken: string;
          user: DashboardUser;
        }>(api.post('/auth/dashboard/login', { username, password }));
        setSessionTokens(data.accessToken, data.refreshToken);
        set({ user: data.user });
        return data.user;
      },
      logout: async () => {
        try {
          await api.post('/auth/dashboard/logout');
        } catch {
          /* still clear local session */
        }
        clearSessionTokens();
        set({ user: null });
      },
    }),
    {
      name: 'jiffit.dashboard.auth',
      partialize: (state) => ({ user: state.user }),
      skipHydration: true,
    },
  ),
);
