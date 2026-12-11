// SPDX-FileCopyrightText: 2026 Farhan Kurnia Pratama
//
// SPDX-License-Identifier: AGPL-3.0-only

import { describe, expect, test } from 'bun:test';
import { existsSync, readFileSync } from 'node:fs';

const ui = new URL('../packages/ui/src/', import.meta.url);
const read = (path: string) => readFileSync(new URL(path, ui), 'utf8');

describe('typography', () => {
    test('vendors only the Martian Mono variable font with its license', () => {
        for (const file of ['fonts/MartianMono-VF.woff2', 'fonts/MartianMono-OFL.txt']) {
            expect(existsSync(new URL(file, ui))).toBe(true);
        }
    });

    test('maps sans to Atkinson Hyperlegible Next, mono to Martian Mono and titles to Archivo', () => {
        const tokens = read('styles/tokens.css');
        expect(tokens).toMatch(/--font-sans:\s*'Atkinson Hyperlegible Next Variable'/);
        expect(tokens).toMatch(/--font-mono:\s*'Martian Mono'/);
        expect(tokens).toMatch(/--font-title:\s*'Archivo Variable'/);
    });

    test('enables the requested OpenType features for mono only', () => {
        const css = read('styles/global.css');
        expect(css).not.toContain("'ss01'");
        expect(css).toContain("font-feature-settings: 'calt', 'case', 'cv01';");
    });

    test('loads sans and titles from Fontsource and mono from the bundled file', () => {
        const css = read('styles/global.css');
        expect(css).toContain(
            "@import '@fontsource-variable/atkinson-hyperlegible-next/wght.css';"
        );
        expect(css).toContain(
            "@import '@fontsource-variable/atkinson-hyperlegible-next/wght-italic.css';"
        );
        expect(css).toContain("url('../fonts/MartianMono-VF.woff2')");
        expect(css).toContain("@import '@fontsource-variable/archivo/wdth.css';");
        expect(css).not.toContain('ia-writer-quattro');
        expect(css).not.toContain('lilex');
    });
});
