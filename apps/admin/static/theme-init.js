// SPDX-FileCopyrightText: 2026 Farhan Kurnia Pratama
//
// SPDX-License-Identifier: AGPL-3.0-only

(() => {
    const read = key => {
        try {
            return localStorage.getItem(key);
        } catch {
            return null;
        }
    };
    const root = document.documentElement;
    const theme = read('theme') || 'auto';
    const dark =
        theme === 'dark' ||
        (theme !== 'light' && window.matchMedia('(prefers-color-scheme: dark)').matches);
    const defaults = (
        document.querySelector('meta[name="idstead-schemes"]')?.getAttribute('content') || ''
    ).split(' ');
    const scheme =
        read(dark ? 'idstead_scheme_dark' : 'idstead_scheme_light') || defaults[dark ? 1 : 0];
    root.classList.toggle('dark', dark);
    if (scheme) root.dataset.scheme = scheme;
})();
