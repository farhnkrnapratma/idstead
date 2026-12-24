// SPDX-FileCopyrightText: 2026 Farhan Kurnia Pratama
//
// SPDX-License-Identifier: AGPL-3.0-only

import { describe, expect, test } from 'bun:test';
import type { BeforeNavigate } from '$app/navigation';
import { loadFullPageWithoutSanitizer } from '../apps/web/src/lib/sanitizerFallback.ts';
import { mdrsSanitizerFailed, sanitizeMdrsHtml } from '../packages/mdrs/dom/src/sanitizer.ts';

function navigation(to: string | null, willUnload = false) {
    const calls = { cancelled: 0 };
    const value: Pick<BeforeNavigate, 'to' | 'willUnload' | 'cancel'> = {
        to: to ? ({ url: new URL(to) } as BeforeNavigate['to']) : null,
        willUnload,
        cancel: () => {
            calls.cancelled++;
        }
    };
    return { value, calls };
}

describe('client navigation without the MDRS sanitizer', () => {
    test('becomes one full page load to the same URL', () => {
        const { value, calls } = navigation('https://example.com/terms#scope');
        const assigned: string[] = [];
        loadFullPageWithoutSanitizer(value, true, url => assigned.push(url.href));
        expect(calls.cancelled).toBe(1);
        expect(assigned).toEqual(['https://example.com/terms#scope']);
    });

    test('stays a client navigation while the sanitizer works', () => {
        const { value, calls } = navigation('https://example.com/terms');
        const assigned: URL[] = [];
        loadFullPageWithoutSanitizer(value, false, url => assigned.push(url));
        expect(calls.cancelled).toBe(0);
        expect(assigned).toEqual([]);
    });

    test('leaves navigations that already unload the page alone', () => {
        for (const [to, willUnload] of [
            ['https://other.example/', true],
            [null, true]
        ] as const) {
            const { value, calls } = navigation(to, willUnload);
            const assigned: URL[] = [];
            loadFullPageWithoutSanitizer(value, true, url => assigned.push(url));
            expect(calls.cancelled).toBe(0);
            expect(assigned).toEqual([]);
        }
    });
});

describe('the browser sanitizer', () => {
    test('has loaded and strips scripts', () => {
        expect(mdrsSanitizerFailed()).toBe(false);
        expect(sanitizeMdrsHtml('<p onclick="x()">a</p><script>alert(1)</script>')).toBe(
            '<p>a</p>'
        );
    });
});
