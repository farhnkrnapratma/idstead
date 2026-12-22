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
    const meta = name =>
        document.querySelector(`meta[name="${name}"]`)?.getAttribute('content') || '';
    const theme = read('theme') || meta('idstead-appearance') || 'auto';
    const dark =
        theme === 'dark' ||
        (theme !== 'light' && window.matchMedia('(prefers-color-scheme: dark)').matches);
    const defaults = meta('idstead-schemes').split(' ');
    const scheme =
        read(dark ? 'idstead_scheme_dark' : 'idstead_scheme_light') || defaults[dark ? 1 : 0];
    root.classList.toggle('dark', dark);
    if (scheme) root.dataset.scheme = scheme;
})();
