// SPDX-FileCopyrightText: 2026 Farhan Kurnia Pratama
//
// SPDX-License-Identifier: AGPL-3.0-only

import { afterEach, expect, test } from 'bun:test';
import { flushSync, mount, tick, unmount } from 'svelte';
import { resumeDocumentInfo } from '../packages/lib/src/resumeVerification.ts';
import { a11yStore } from '../packages/ui/src/stores/a11yStore.svelte.ts';

const ProfileCard = (
    (await import('../apps/web/src/lib/components/ProfileCard.svelte')) as { default: never }
).default;
const ResumeDownloadMenu = (
    (await import('../apps/web/src/lib/components/ResumeDownloadMenu.svelte')) as { default: never }
).default;
const Tooltip = (
    (await import('../packages/ui/src/components/Tooltip.svelte')) as { default: never }
).default;
const RefineImage = (
    (await import('../packages/ui/src/components/RefineImage.svelte')) as { default: never }
).default;
const AccessibilitySelect = (
    (await import('../packages/ui/src/components/filter/AccessibilitySelect.svelte')) as {
        default: never;
    }
).default;

const mounted: object[] = [];

const settle = async () => {
    for (let round = 0; round < 4; round++) {
        await tick();
        await new Promise(resolve => setTimeout(resolve, 0));
        flushSync();
    }
};

const mountInto = (component: unknown, props: Record<string, unknown>) => {
    const instance = mount(component as never, { target: document.body, props: props as never });
    mounted.push(instance);
    return instance;
};

afterEach(() => {
    for (const instance of mounted.splice(0)) {
        try {
            void unmount(instance);
        } catch {}
    }
    document.body.innerHTML = '';
});

test('profile card shows the author with and without optional details', async () => {
    mountInto(ProfileCard, {
        name: 'Ada Lovelace',
        pronunciation: 'AY-da',
        headline: 'Engineer',
        jobTitle: 'Developer',
        location: 'London',
        bio: 'Builds small, careful tools.',
        avatarUrl: '',
        socialLinks: []
    });
    await settle();
    expect(document.body.textContent).toContain('Ada Lovelace');
    document.body.innerHTML = '';
    mountInto(ProfileCard, { name: 'Ada', socialLinks: [] });
    await settle();
    expect(document.body.textContent).toContain('Ada');
}, 60000);

test('resume download menu lists the document actions', async () => {
    mountInto(ResumeDownloadMenu, {
        document: resumeDocumentInfo(
            { filename: 'resume.pdf', version: '1' },
            null,
            'https://example.com',
            'https://api.example.com'
        ),
        shortcutGroup: 'resume',
        shortcutChordKey: 'r'
    });
    await settle();
    const trigger = document.querySelector<HTMLElement>('button[aria-haspopup="menu"]');
    expect(trigger?.textContent).toContain('Download resume');
    trigger?.click();
    flushSync();
    await settle();
    const items = [...document.querySelectorAll('[role="menuitem"]')].map(item =>
        item.textContent?.trim()
    );
    expect(items).toEqual(['Download PDF', 'Download all', 'Verify integrity']);
}, 60000);

test('tooltip and refined image render their content', async () => {
    mountInto(Tooltip, { content: 'Help text', children: () => {} });
    await settle();
    expect(document.querySelector('[role="tooltip"]')).toBeNull();
    mountInto(RefineImage, { src: 'https://cdn.example.com/a.webp', alt: 'A picture' });
    await settle();
    const image = document.querySelector('img');
    expect(image?.getAttribute('src')).toBe('https://cdn.example.com/a.webp');
    expect(image?.getAttribute('alt')).toBe('A picture');
    expect(image?.getAttribute('loading')).toBe('lazy');
}, 60000);

test('accessibility select changes the font and motion settings', async () => {
    a11yStore.reset();
    mountInto(AccessibilitySelect, { dropdownDirection: 'down' });
    await settle();
    const press = async (label: string) => {
        document.querySelector<HTMLElement>(`button[aria-label^="${label}"]`)?.click();
        flushSync();
        await settle();
    };
    await press('Accessibility');
    expect(document.querySelector('[role="dialog"]')).not.toBeNull();

    expect(a11yStore.current.fontScale).toBe(100);
    await press('Decrease text size');
    expect(a11yStore.current.fontScale).toBe(100);
    await press('Increase text size');
    await press('Increase text size');
    expect(a11yStore.current.fontScale).toBe(120);
    await press('Decrease text size');
    expect(a11yStore.current.fontScale).toBe(110);

    const motion = a11yStore.current.reduceMotion;
    const toggle = document.querySelector<HTMLElement>(
        '[role="switch"][aria-label^="Reduce motion"]'
    );
    expect(toggle?.getAttribute('aria-checked')).toBe(String(motion));
    toggle?.click();
    flushSync();
    await settle();
    expect(a11yStore.current.reduceMotion).toBe(!motion);
    expect(toggle?.getAttribute('aria-checked')).toBe(String(!motion));

    await press('Close accessibility selector');
    expect(document.querySelector('[role="dialog"]')).toBeNull();
    a11yStore.reset();
}, 60000);
