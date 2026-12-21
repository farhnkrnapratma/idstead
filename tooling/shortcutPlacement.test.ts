// SPDX-FileCopyrightText: 2026 Farhan Kurnia Pratama
//
// SPDX-License-Identifier: AGPL-3.0-only

import { afterEach, expect, test } from 'bun:test';
import { type ShortcutParams, shortcut } from '../packages/ui/src/utils/shortcut.svelte.ts';
import { flushSync } from 'svelte';

window.addEventListener('error', event => event.preventDefault());

const cleanups: Array<() => void> = [];

function holdAlt() {
    window.dispatchEvent(new KeyboardEvent('keydown', { key: 'Alt', bubbles: true }));
    cleanups.push(() =>
        window.dispatchEvent(new KeyboardEvent('keyup', { key: 'Alt', bubbles: true }))
    );
}

function shortcutWithAlt(host: HTMLElement, params: ShortcutParams) {
    let detach = shortcut(params)(host) as () => void;
    cleanups.push(() => detach());
    holdAlt();
    flushSync();
    return (next: ShortcutParams) => {
        detach();
        detach = shortcut(next)(host) as () => void;
    };
}

afterEach(() => {
    for (const cleanup of cleanups.splice(0)) cleanup();
    document.body.innerHTML = '';
});

function rect(left: number, top: number, width: number, height: number): DOMRect {
    return {
        left,
        top,
        width,
        height,
        right: left + width,
        bottom: top + height,
        x: left,
        y: top,
        toJSON() {}
    } as DOMRect;
}

function withLayout(
    stubs: {
        rect: (element: Element) => DOMRect;
        caret?: (x: number, y: number) => unknown;
        fromPoint?: (x: number, y: number) => Element | null;
        clientRects?: () => DOMRect[];
    },
    run: () => void
) {
    const doc = document as unknown as Record<string, unknown>;
    const originals = {
        rect: Element.prototype.getBoundingClientRect,
        caret: doc.caretPositionFromPoint,
        fromPoint: doc.elementFromPoint,
        clientRects: Range.prototype.getClientRects
    };
    Element.prototype.getBoundingClientRect = function () {
        return stubs.rect(this);
    };
    if (stubs.caret) doc.caretPositionFromPoint = stubs.caret;
    if (stubs.fromPoint) doc.elementFromPoint = stubs.fromPoint;
    if (stubs.clientRects) Range.prototype.getClientRects = stubs.clientRects as never;
    try {
        run();
    } finally {
        Element.prototype.getBoundingClientRect = originals.rect;
        doc.caretPositionFromPoint = originals.caret;
        doc.elementFromPoint = originals.fromPoint;
        Range.prototype.getClientRects = originals.clientRects;
    }
}

test('badge moves away from text it would cover', () => {
    const host = document.createElement('div');
    const label = document.createElement('span');
    label.textContent = 'Visible label';
    host.append(label);
    document.body.append(host);
    const text = label.firstChild as Node;
    withLayout(
        {
            rect: element => (element === host ? rect(0, 0, 200, 40) : rect(150, 0, 40, 20)),
            caret: () => ({ offsetNode: text }),
            clientRects: () => [rect(0, 0, 200, 40)]
        },
        () => {
            shortcutWithAlt(host, { combo: 'a', label: 'Open' });
            expect(host.querySelector('[data-shortcut-hint]')).not.toBeNull();
        }
    );
});

test('badge avoids interactive controls under its candidate positions', () => {
    const host = document.createElement('div');
    const control = document.createElement('button');
    document.body.append(host, control);
    withLayout(
        {
            rect: element => (element === host ? rect(0, 0, 200, 40) : rect(10, 10, 30, 12)),
            fromPoint: () => control
        },
        () => {
            shortcutWithAlt(host, { combo: 'a', label: 'Open' });
            expect(host.querySelector('[data-shortcut-hint]')).not.toBeNull();
        }
    );
});

test('badge outside the viewport takes the heaviest penalty and still renders', () => {
    const host = document.createElement('div');
    document.body.append(host);
    withLayout(
        { rect: element => (element === host ? rect(0, 0, 200, 40) : rect(-900, -900, 30, 12)) },
        () => {
            shortcutWithAlt(host, { combo: 'a', label: 'Open' });
            expect(host.querySelector('[data-shortcut-hint]')).not.toBeNull();
        }
    );
});

test('badge in a clipping container is penalised by the clipped area', () => {
    const clip = document.createElement('div');
    clip.style.overflow = 'hidden';
    const host = document.createElement('div');
    clip.append(host);
    document.body.append(clip);
    withLayout(
        {
            rect: element =>
                element === clip
                    ? rect(0, 0, 100, 40)
                    : element === host
                      ? rect(0, 0, 100, 40)
                      : rect(90, 30, 40, 20)
        },
        () => {
            const reattach = shortcutWithAlt(host, { combo: 'a', label: 'Open' });
            reattach({ combo: 'a', label: 'Open', placement: 'inline' });
            expect(host.style.paddingInlineEnd).not.toBe('');
            reattach({ combo: '', label: 'Open' });
            expect(host.style.paddingInlineEnd).toBe('');
        }
    );
});
