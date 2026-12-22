// SPDX-FileCopyrightText: 2026 Farhan Kurnia Pratama
//
// SPDX-License-Identifier: AGPL-3.0-only

import { describe, expect, test } from 'bun:test';
import { BUILTIN_SCHEMES, findScheme } from '../packages/domain/src/colorSchemes.ts';
import { defaultScheme, themeColors, themeToken } from '../packages/ui/src/themeColors.ts';

const tokens = await Bun.file(
    new URL('../packages/ui/src/styles/tokens.css', import.meta.url)
).text();

function block(selector: string): string {
    const start = tokens.indexOf(`${selector} {`);
    expect(start).toBeGreaterThanOrEqual(0);
    return tokens.slice(start, tokens.indexOf('\n}', start));
}

describe('theme tokens', () => {
    test('surface, text and line colors come from the color scheme', () => {
        const themed = [
            ...block('@theme').matchAll(
                /(--color-(?:canvas|surface|fg|line|accent)[a-z-]*):\s*([^;]+);/g
            )
        ];
        expect(themed.length).toBeGreaterThan(15);
        for (const [, name, value] of themed)
            expect(value, name).toMatch(/var\(--(base0|scheme-|color-)|color-mix/);
        expect(block(':root.dark')).not.toMatch(/--color-(canvas|fg|line)/);
    });

    test('resolves tokens to hex for every built-in scheme', () => {
        for (const scheme of BUILTIN_SCHEMES) {
            for (const name of [
                '--color-canvas',
                '--color-fg-muted',
                '--color-accent',
                '--color-line-strong'
            ])
                expect(themeToken(name, scheme)).toMatch(/^#[0-9a-f]{6}$/);
            expect(themeToken('--color-brand-rss', scheme)).toMatch(/^#[0-9a-f]{6}$/);
        }
        expect(themeToken('--color-canvas')).toBe('#ffffff');
        expect(themeToken('--color-canvas', findScheme('nord'))).toBe('#2e3440');
        expect(themeColors(defaultScheme('dark')).theme_color).toBe('#0d1117');
        expect(() => themeToken('--color-surface-hover')).toThrow('github');
        expect(() => themeToken('--color-nope')).toThrow();
    });
});
