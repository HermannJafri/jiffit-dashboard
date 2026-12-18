/**
 * The key the palette tables in constants/brand.ts and constants/theme.ts are
 * written against.
 *
 * Only "light" is reachable: the dashboard no longer offers a choice of
 * theme and useThemeStore hands back "light" and nothing else (it was "dark"
 * until Diwali 2026). The other two members are kept so those tables still
 * typecheck and so the dark and Jiffit palettes do not have to be deleted. "jiffit" was the brand-book theme:
 * Clean-digo chrome on white, Squeaky Blue accents, Sofia Sans.
 *
 * There is deliberately no THEME_MODES list and no isThemeMode guard any more.
 * Both existed to validate a stored preference, and there is no longer one.
 */
export type ThemeMode = "light" | "dark" | "jiffit";
