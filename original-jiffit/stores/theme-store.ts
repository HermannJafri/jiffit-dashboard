import { create } from "zustand";
import type { ThemeMode } from "@/types";

/**
 * The dashboard is light (white), for everyone.
 *
 * It used to offer light, dark and Jiffit from the header, the account menu
 * and the sign-in screen, persisted per browser in localStorage; then it was
 * dark for everyone; since Diwali 2026 it is white for everyone. There is no
 * switcher and no stored preference, so two people looking at the same screen
 * are looking at the same screen.
 *
 * `diwali` is the festive layer for the season (lib/festive/diwali.ts).
 * AppProviders turns it on after mounting, so the server and the first client
 * render agree.
 *
 * This is a store rather than a plain constant so the call sites that read
 * `mode` to pick a palette or a chart colour keep working untouched.
 */
export const THEME_MODE: ThemeMode = "light";

interface ThemeState {
  mode: ThemeMode;
  /** Diwali mode's festive layer is showing. */
  diwali: boolean;
  setDiwali: (on: boolean) => void;
}

export const useThemeStore = create<ThemeState>()((set) => ({
  mode: THEME_MODE,
  diwali: false,
  setDiwali: (on) => set({ diwali: on }),
}));
