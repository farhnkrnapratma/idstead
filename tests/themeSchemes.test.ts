// SPDX-FileCopyrightText: 2026 Farhan Kurnia Pratama
//
// SPDX-License-Identifier: AGPL-3.0-only

import { afterEach, beforeEach, describe, expect, test } from 'bun:test';
import { flushSync, mount, tick, unmount } from 'svelte';
import { findScheme, THEME_DEFAULT } from '../packages/domain/src/colorSchemes.ts';
import { themeStore } from '../packages/ui/src/stores/themeStore.svelte.ts';

const component = async (path: string) => ((await import(path)) as { default: never }).default;

const ThemeSelect = await component('../packages/ui/src/components/filter/ThemeSelect.svelte');
const ThemeHead = await component('../packages/ui/src/components/ThemeHead.svelte');
const SiteThemeSettings = await component(
    '../apps/admin/src/lib/components/admin/SiteThemeSettings.svelte'
);

const nord = findScheme('nord')!;
const ink = { ...nord, id: 'custom-ink', name: 'Ink' };
const custom = { appearance: 'auto' as const, light: 'github', dark: ink.id, custom: [ink] };
const realFetch = globalThis.fetch;
const mounted: object[] = [];
const root = document.documentElement;

const settle = async () => {
    for (let round = 0; round < 4; round++) {
        await tick();
        await new Promise(resolve => setTimeout(resolve, 0));
        flushSync();
    }
};

function mountInto(target: never, props: Record<string, unknown> = {}) {
    mounted.push(mount(target, { target: document.body, props: props as never }));
}

function click(selector: string) {
    document.querySelector<HTMLElement>(selector)?.click();
    flushSync();
}

beforeEach(() => {
    localStorage.clear();
    themeStore.configure(THEME_DEFAULT);
    themeStore.resetSchemes();
    themeStore.apply('light');
});

afterEach(() => {
    for (const instance of mounted.splice(0)) {
        try {
            void unmount(instance);
        } catch {}
    }
    document.body.innerHTML = '';
    for (const node of document.head.querySelectorAll(
        'meta[name="idstead-schemes"], meta[name="idstead-appearance"], style'
    ))
        node.remove();
    globalThis.fetch = realFetch;
    themeStore.apply('auto');
});

describe('themeStore schemes', () => {
    test('defaults to the site schemes and paints the root', () => {
        expect(root.dataset.scheme).toBe('github');
        themeStore.apply('dark');
        expect(root.dataset.scheme).toBe('github-dark');
        themeStore.configure(custom);
        expect(root.dataset.scheme).toBe('custom-ink');
        expect(themeStore.catalog.at(-1)?.name).toBe('Ink');
        expect(themeStore.settings).toBe(custom);
    });

    test('remembers picks per mode and switches an explicit mode to match', () => {
        themeStore.setScheme('nord');
        expect(themeStore.current).toBe('dark');
        expect(root.dataset.scheme).toBe('nord');
        expect(localStorage.getItem('idstead_scheme_dark')).toBe('nord');
        expect(themeStore.isPicked('dark')).toBe(true);
        themeStore.setScheme('solarized-light');
        expect(themeStore.current).toBe('light');
        expect(themeStore.scheme.id).toBe('solarized-light');
        themeStore.apply('auto');
        themeStore.setScheme('tomorrow');
        expect(themeStore.current).toBe('auto');
        themeStore.setScheme('missing');
        expect(themeStore.schemeFor('light').id).toBe('tomorrow');
        themeStore.resetSchemes();
        expect(themeStore.isPicked('light')).toBe(false);
        expect(localStorage.getItem('idstead_scheme_light')).toBeNull();
    });

    test('ignores stale picks and follows other tabs', () => {
        localStorage.setItem('idstead_scheme_dark', 'custom-gone');
        localStorage.setItem('theme', 'dark');
        const stop = themeStore.init();
        expect(themeStore.scheme.id).toBe('github-dark');
        expect(themeStore.isPicked('dark')).toBe(false);
        localStorage.setItem('idstead_scheme_dark', 'dracula');
        window.dispatchEvent(
            new window.StorageEvent('storage', { key: 'idstead_scheme_dark', newValue: 'dracula' })
        );
        expect(root.dataset.scheme).toBe('dracula');
        stop?.();
    });

    test('follows the site appearance until the visitor picks one', () => {
        localStorage.clear();
        const stop = themeStore.init();
        themeStore.configure({ ...THEME_DEFAULT, appearance: 'dark' });
        expect(themeStore.current).toBe('dark');
        expect(root.classList.contains('dark')).toBe(true);
        expect(localStorage.getItem('theme')).toBeNull();
        window.dispatchEvent(
            new window.StorageEvent('storage', { key: 'theme', newValue: 'light' })
        );
        expect(themeStore.current).toBe('light');
        themeStore.configure({ ...THEME_DEFAULT, appearance: 'dark' });
        expect(themeStore.current).toBe('light');
        window.dispatchEvent(new window.StorageEvent('storage', { key: 'theme', newValue: null }));
        expect(themeStore.current).toBe('dark');
        stop?.();
    });
});

describe('ThemeSelect', () => {
    test('switches appearance and schemes from the menu', async () => {
        mountInto(ThemeSelect, { label: 'Theme' });
        await settle();
        click('button[aria-haspopup="dialog"]');
        await settle();
        const dialog = document.querySelector('[role="dialog"]');
        expect(dialog?.textContent).toContain('Light theme');
        expect(dialog?.querySelector('#theme-dark')?.textContent).toContain('GitHub Dark');
        expect(dialog?.parentElement).toBe(document.body);
        dialog
            ?.querySelector('[aria-label="Appearance"]')
            ?.dispatchEvent(new window.PointerEvent('pointerdown', { bubbles: true }));
        await settle();
        expect(document.querySelector('[role="dialog"]')).toBe(dialog);

        click('[aria-label="Appearance"] button:nth-child(2)');
        expect(themeStore.current).toBe('dark');
        click('#theme-dark');
        await settle();
        const nordOption = [...document.querySelectorAll<HTMLElement>('[role="option"]')].find(
            option => option.textContent?.includes('Nord')
        );
        nordOption?.dispatchEvent(new window.PointerEvent('pointerdown', { bubbles: true }));
        await settle();
        expect(document.querySelector('[role="dialog"]')).not.toBeNull();
        nordOption?.click();
        await settle();
        expect(root.dataset.scheme).toBe('nord');
        expect(dialog?.querySelector('#theme-dark')?.textContent).toContain('Nord');

        click('[aria-label="Appearance"] button:nth-child(3)');
        expect(themeStore.current).toBe('auto');
        const reset = [...document.querySelectorAll<HTMLButtonElement>('button')].find(
            button => button.textContent?.trim() === 'Reset to default'
        );
        reset?.click();
        flushSync();
        expect(themeStore.isPicked('dark')).toBe(false);

        window.dispatchEvent(new window.KeyboardEvent('keydown', { key: 'Escape' }));
        await settle();
        expect(document.querySelector('[role="dialog"]')).toBeNull();
        click('button[aria-haspopup="dialog"]');
        await settle();
        document.body.dispatchEvent(new window.PointerEvent('pointerdown', { bubbles: true }));
        await settle();
        expect(document.querySelector('[role="dialog"]')).toBeNull();
    });

    test('hands appearance changes to a callback', async () => {
        const chosen: string[] = [];
        mountInto(ThemeSelect, {
            onThemeChange: (value: string) => chosen.push(value),
            size: 'xs'
        });
        await settle();
        click('button[aria-haspopup="dialog"]');
        await settle();
        click('[aria-label="Appearance"] button:nth-child(1)');
        expect(chosen).toEqual(['light']);
    });
});

describe('ThemeHead', () => {
    test('renders the default schemes and custom scheme styles', async () => {
        mountInto(ThemeHead, { settings: custom });
        await settle();
        expect(
            document.head.querySelector('meta[name="idstead-schemes"]')?.getAttribute('content')
        ).toBe('github custom-ink');
        expect(
            document.head.querySelector('meta[name="idstead-appearance"]')?.getAttribute('content')
        ).toBe('auto');
        expect(document.head.innerHTML).toContain("[data-scheme='custom-ink']{--base00:#2e3440;");
        expect(themeStore.settings).toEqual(custom);
    });
});

describe('SiteThemeSettings', () => {
    const posts: unknown[] = [];

    function serve(theme: unknown, status = 200) {
        globalThis.fetch = (async (_input: string, init?: RequestInit) => {
            if (init?.method === 'POST') posts.push(JSON.parse(String(init.body)));
            const body = status === 200 ? { theme } : { error: { message: 'Rejected.' } };
            return new Response(JSON.stringify(body), {
                status,
                headers: { 'Content-Type': 'application/json' }
            });
        }) as typeof fetch;
    }

    function button(label: string) {
        return [...document.querySelectorAll<HTMLButtonElement>('button')].find(
            entry => entry.textContent?.trim() === label
        );
    }

    function type(selector: string, value: string) {
        const field = document.querySelector<HTMLInputElement | HTMLTextAreaElement>(selector)!;
        field.value = value;
        field.dispatchEvent(new window.Event('input', { bubbles: true }));
        flushSync();
    }

    beforeEach(() => {
        posts.length = 0;
    });

    test('adds, edits and deletes custom themes, then saves', async () => {
        serve(custom);
        mountInto(SiteThemeSettings);
        await settle();
        expect(document.body.textContent).toContain('Ink');

        button('Add theme')?.click();
        await settle();
        button('Add to list')?.click();
        flushSync();
        expect(document.body.textContent).toContain('Enter a name.');

        type(
            '#theme-draft-source',
            'name: "Paper"\nvariant: "light"\npalette:\n  base00: "#fafafa"'
        );
        button('Import colors')?.click();
        flushSync();
        expect(document.body.textContent).toContain('Imported 1 of 16 colors.');
        expect((document.querySelector('#theme-draft-name') as HTMLInputElement).value).toBe(
            'Paper'
        );
        const picker = document.querySelector<HTMLInputElement>('input[type="color"]')!;
        picker.value = '#fefefe';
        picker.dispatchEvent(new window.Event('input', { bubbles: true }));
        flushSync();
        button('Add to list')?.click();
        await settle();
        expect(document.body.textContent).toContain('Paper');

        document.querySelector<HTMLButtonElement>('button[aria-label="Edit Ink"]')?.click();
        await settle();
        type('#theme-draft-name', 'Ink Two');
        button('Update theme')?.click();
        await settle();
        expect(document.body.textContent).toContain('Ink Two');

        document.querySelector<HTMLButtonElement>('button[aria-label="Delete Ink Two"]')?.click();
        await settle();
        document.querySelector('form')?.requestSubmit();
        await settle();
        expect(posts.at(-1)).toMatchObject({
            light: 'github',
            dark: 'github-dark',
            custom: [{ id: 'custom-paper', mode: 'light', palette: { base00: '#fefefe' } }]
        });
    });

    test('imports an uploaded scheme file and infers its mode', async () => {
        serve(custom);
        mountInto(SiteThemeSettings);
        await settle();
        button('Add theme')?.click();
        await settle();
        const input = document.querySelector<HTMLInputElement>('input[type="file"]')!;
        const upload = async (file: File) => {
            Object.defineProperty(input, 'files', { value: [file], configurable: true });
            input.dispatchEvent(new window.Event('change', { bubbles: true }));
            await settle();
        };
        await upload(new File(['x'.repeat(65537)], 'big.css'));
        expect(document.body.textContent).toContain('Choose a file of 64 KB or less.');
        await upload(
            new File(
                ['@theme {\n  --color-base00: #fdfdfd;\n  --color-base05: #202020;\n}'],
                'paper.css'
            )
        );
        expect(document.body.textContent).toContain('Imported 2 of 16 colors.');
        expect(document.body.textContent).toContain('paper.css');
        expect(
            (document.querySelector('#theme-draft-source') as HTMLTextAreaElement).value
        ).toContain('--color-base00');
        type('#theme-draft-name', 'Paper');
        button('Add to list')?.click();
        await settle();
        document.querySelector('form')?.requestSubmit();
        await settle();
        expect(posts.at(-1)).toMatchObject({
            appearance: 'auto',
            custom: [ink, { id: 'custom-paper', mode: 'light', palette: { base00: '#fdfdfd' } }]
        });
    });

    test('reports duplicate names, empty imports and rejected saves', async () => {
        serve(custom);
        mountInto(SiteThemeSettings);
        await settle();
        button('Add theme')?.click();
        await settle();
        type('#theme-draft-source', 'nothing here');
        button('Import colors')?.click();
        flushSync();
        expect(document.body.textContent).toContain('No base00–base0F colors were found.');
        type('#theme-draft-name', 'Ink');
        button('Add to list')?.click();
        flushSync();
        expect(document.body.textContent).toContain('A theme with this name already exists.');
        button('Cancel')?.click();
        await settle();

        serve(custom, 400);
        document.querySelector('form')?.requestSubmit();
        await settle();
        expect(document.body.textContent).toContain('Rejected.');
    });

    test('shows a retry state when loading fails', async () => {
        globalThis.fetch = (async () => {
            throw new Error('offline');
        }) as unknown as typeof fetch;
        mountInto(SiteThemeSettings);
        await settle();
        expect(document.body.textContent).toContain("Couldn't load the theme settings");
    });
});
