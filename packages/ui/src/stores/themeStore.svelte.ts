// SPDX-FileCopyrightText: 2026 Farhan Kurnia Pratama
//
// SPDX-License-Identifier: AGPL-3.0-only

import type { Theme } from '../types';
import { browser } from '$app/env';
import {
    DEFAULT_SCHEMES,
    findScheme,
    schemeCatalog,
    THEME_DEFAULT,
    type ColorScheme,
    type SchemeMode,
    type ThemeSettings
} from '@idstead/domain/colorSchemes.ts';

const MODE_KEY = 'theme';
const SCHEME_KEYS: Record<SchemeMode, string> = {
    light: 'idstead_scheme_light',
    dark: 'idstead_scheme_dark'
};

function asTheme(value: string | null): Theme | null {
    return value === 'auto' || value === 'light' || value === 'dark' ? value : null;
}

function read(key: string): string | null {
    try {
        return localStorage.getItem(key);
    } catch {
        return null;
    }
}

function write(key: string, value: string | null) {
    try {
        if (value === null) localStorage.removeItem(key);
        else localStorage.setItem(key, value);
    } catch (err) {
        void err;
    }
}

function createThemeStore() {
    let theme = $state<Theme>('auto');
    let chosen: Theme | null = null;
    let isDark = $state(false);
    let settings = $state.raw<ThemeSettings>(THEME_DEFAULT);
    let picks = $state<Record<SchemeMode, string | null>>({ light: null, dark: null });

    const catalog = $derived(schemeCatalog(settings.custom));

    function resolved(mode: SchemeMode): ColorScheme {
        for (const id of [picks[mode], settings[mode], DEFAULT_SCHEMES[mode]]) {
            const scheme = findScheme(id, settings.custom);
            if (scheme?.mode === mode) return scheme;
        }
        throw new Error(`No ${mode} color scheme is available.`);
    }

    function checkIsDark(currentTheme: Theme): boolean {
        if (!browser) return false;
        if (currentTheme === 'dark') return true;
        if (currentTheme === 'light') return false;
        return window.matchMedia('(prefers-color-scheme: dark)').matches;
    }

    function paint() {
        if (!browser) return;
        const root = document.documentElement;
        root.classList.toggle('dark', isDark);
        root.dataset.scheme = resolved(isDark ? 'dark' : 'light').id;
    }

    function readPicks() {
        picks = { light: read(SCHEME_KEYS.light), dark: read(SCHEME_KEYS.dark) };
    }

    function show(next: Theme) {
        theme = next;
        if (!browser) return;
        isDark = checkIsDark(next);
        paint();
    }

    function apply(newTheme: Theme) {
        chosen = newTheme;
        if (browser) write(MODE_KEY, newTheme);
        show(newTheme);
    }

    function setScheme(id: string) {
        const scheme = findScheme(id, settings.custom);
        if (!scheme) return;
        picks = { ...picks, [scheme.mode]: scheme.id };
        write(SCHEME_KEYS[scheme.mode], scheme.id);
        if (theme !== 'auto' && (theme === 'dark') !== (scheme.mode === 'dark')) apply(scheme.mode);
        else paint();
    }

    function resetSchemes() {
        picks = { light: null, dark: null };
        write(SCHEME_KEYS.light, null);
        write(SCHEME_KEYS.dark, null);
        paint();
    }

    function configure(next: ThemeSettings) {
        settings = next;
        if (chosen === null) show(next.appearance);
        else paint();
    }

    function init() {
        if (!browser) return;
        readPicks();
        chosen = asTheme(read(MODE_KEY));
        show(chosen ?? settings.appearance);

        const media = window.matchMedia('(prefers-color-scheme: dark)');
        const onMedia = () => {
            if (theme === 'auto') {
                isDark = media.matches;
                paint();
            }
        };
        const onStorage = (e: StorageEvent) => {
            if (e.key === MODE_KEY) {
                chosen = asTheme(e.newValue);
                show(chosen ?? settings.appearance);
            } else if (e.key === SCHEME_KEYS.light || e.key === SCHEME_KEYS.dark) {
                readPicks();
                paint();
            }
        };

        media.addEventListener('change', onMedia);
        window.addEventListener('storage', onStorage);

        return () => {
            media.removeEventListener('change', onMedia);
            window.removeEventListener('storage', onStorage);
        };
    }

    function cycle(): Theme {
        const order: Theme[] = ['auto', 'light', 'dark'];
        const nextTheme = order[(order.indexOf(theme) + 1) % order.length];
        apply(nextTheme);
        return nextTheme;
    }

    return {
        get current() {
            return theme;
        },
        get isDark() {
            return isDark;
        },
        get catalog() {
            return catalog;
        },
        get settings() {
            return settings;
        },
        get scheme() {
            return resolved(isDark ? 'dark' : 'light');
        },
        schemeFor: resolved,
        isPicked(mode: SchemeMode) {
            return picks[mode] !== null && findScheme(picks[mode], settings.custom) !== undefined;
        },
        apply,
        cycle,
        setScheme,
        resetSchemes,
        configure,
        init
    };
}

export const themeStore = createThemeStore();
