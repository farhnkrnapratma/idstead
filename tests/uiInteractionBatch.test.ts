// SPDX-FileCopyrightText: 2026 Farhan Kurnia Pratama
//
// SPDX-License-Identifier: AGPL-3.0-only

import { afterEach, expect, test } from 'bun:test';
import { flushSync, mount, tick, unmount } from 'svelte';

const RefineImage = (
    (await import('../packages/ui/src/components/RefineImage.svelte')) as { default: never }
).default;
const Tooltip = (
    (await import('../packages/ui/src/components/Tooltip.svelte')) as { default: never }
).default;

window.addEventListener('error', event => event.preventDefault());
Element.prototype.animate = () =>
    ({
        finished: Promise.resolve(),
        cancel() {},
        finish() {},
        set onfinish(done: (() => void) | null) {
            if (done) queueMicrotask(done);
        }
    }) as unknown as Animation;

const mounted: object[] = [];

const settle = async () => {
    for (let round = 0; round < 4; round++) {
        await tick();
        await new Promise(resolve => setTimeout(resolve, 0));
        flushSync();
    }
};

afterEach(() => {
    for (const instance of mounted.splice(0)) {
        try {
            void unmount(instance);
        } catch {}
    }
    document.body.innerHTML = '';
});

test('refined images report load and error outcomes and fall back to sources', async () => {
    let loaded = 0;
    let failed = 0;
    mounted.push(
        mount(RefineImage, {
            target: document.body,
            props: {
                src: 'https://cdn.example.com/a.webp',
                alt: 'A',
                variant: 'avatar',
                aspectRatio: '1 / 1',
                onload: () => loaded++,
                onerror: () => failed++
            } as never
        })
    );
    await settle();
    document.querySelector<HTMLImageElement>('img')?.dispatchEvent(new Event('load'));
    flushSync();
    await settle();
    document.querySelector<HTMLImageElement>('img')?.dispatchEvent(new Event('error'));
    flushSync();
    await settle();
    expect(loaded).toBe(1);
    expect(failed).toBe(1);
    expect(document.querySelector('img')).toBeNull();
    expect(document.querySelector('svg')).not.toBeNull();
    document.body.innerHTML = '';
    mounted.push(
        mount(RefineImage, {
            target: document.body,
            props: {
                alt: 'Fallback',
                sources: [{ srcset: 'https://cdn.example.com/a.avif', type: 'image/avif' }],
                src: 'https://cdn.example.com/a.webp'
            } as never
        })
    );
    await settle();
    expect(document.querySelector('picture source')?.getAttribute('type')).toBe('image/avif');
    document.querySelector<HTMLImageElement>('img')?.dispatchEvent(new Event('error'));
    flushSync();
    await settle();
    expect(document.querySelector('picture')).toBeNull();
    expect(document.querySelector('img')?.getAttribute('src')).toBe(
        'https://cdn.example.com/a.webp'
    );
}, 60000);

test('tooltips open on hover, focus and key presses and close again', async () => {
    mounted.push(
        mount(Tooltip, {
            target: document.body,
            props: { content: 'Help', delay: 0, toggleOnClick: true, children: () => {} } as never
        })
    );
    await settle();
    const trigger = document.querySelector<HTMLElement>('[role="presentation"]');
    if (!trigger) throw new Error('No tooltip trigger');
    const tooltip = () => document.querySelector('[role="tooltip"]')?.textContent?.trim() ?? null;
    const fire = async (event: Event) => {
        trigger.dispatchEvent(event);
        flushSync();
        await settle();
    };

    await fire(new PointerEvent('pointerenter', { pointerType: 'mouse' }));
    expect(tooltip()).toBe('Help');
    await fire(new PointerEvent('pointerleave', { pointerType: 'mouse' }));
    expect(tooltip()).toBeNull();

    await fire(new PointerEvent('pointerenter', { pointerType: 'touch' }));
    await fire(new FocusEvent('focusin', { bubbles: true }));
    expect(tooltip()).toBeNull();

    await fire(new PointerEvent('pointerenter', { pointerType: 'mouse' }));
    await fire(new FocusEvent('focusin', { bubbles: true }));
    expect(tooltip()).toBe('Help');
    await fire(new FocusEvent('focusout', { bubbles: true }));
    expect(tooltip()).toBeNull();

    await fire(new MouseEvent('click', { bubbles: true }));
    expect(tooltip()).toBe('Help');
    await fire(new MouseEvent('click', { bubbles: true }));
    expect(tooltip()).toBeNull();

    await fire(new KeyboardEvent('keydown', { key: 'Enter', bubbles: true }));
    expect(tooltip()).toBe('Help');
    window.dispatchEvent(new KeyboardEvent('keydown', { key: 'Escape' }));
    flushSync();
    await settle();
    expect(tooltip()).toBeNull();

    await fire(new KeyboardEvent('keydown', { key: ' ', bubbles: true }));
    expect(tooltip()).toBe('Help');
    document.body.dispatchEvent(new PointerEvent('pointerdown', { bubbles: true }));
    flushSync();
    await settle();
    expect(tooltip()).toBeNull();
}, 60000);
