// SPDX-FileCopyrightText: 2026 Farhan Kurnia Pratama
//
// SPDX-License-Identifier: AGPL-3.0-only

import palette from 'tailwindcss/theme.css?raw';
import tokens from './styles/tokens.css?raw';
import {
    DEFAULT_SCHEMES,
    findScheme,
    mixHex,
    schemeRoles,
    type SchemeRole,
    type Base16Slot,
    type ColorScheme,
    type SchemeMode
} from '@idstead/domain/colorSchemes.ts';

const selectors = { light: '@theme', dark: ':root.dark' } as const;

export function defaultScheme(mode: SchemeMode = 'light'): ColorScheme {
    const scheme = findScheme(DEFAULT_SCHEMES[mode]);
    if (!scheme) throw new Error(`The default ${mode} scheme is missing.`);
    return scheme;
}

function declaration(source: string, name: string): string | undefined {
    return source.match(new RegExp(`(?<![\\w-])${name}:\\s*([^;]+);`))?.[1].trim();
}

function themeBlock(mode: SchemeMode): string {
    return tokens.slice(tokens.indexOf(selectors[mode])).split('\n}')[0];
}

function hexByte(channel: number): string {
    const encoded = channel <= 0.0031308 ? 12.92 * channel : 1.055 * channel ** (1 / 2.4) - 0.055;
    return Math.round(Math.min(1, Math.max(0, encoded)) * 255)
        .toString(16)
        .padStart(2, '0');
}

function oklchToHex(lightness: number, chroma: number, hue: number): string {
    const a = chroma * Math.cos((hue * Math.PI) / 180);
    const b = chroma * Math.sin((hue * Math.PI) / 180);
    const l = (lightness + 0.3963377774 * a + 0.2158037573 * b) ** 3;
    const m = (lightness - 0.1055613458 * a - 0.0638541728 * b) ** 3;
    const s = (lightness - 0.0894841775 * a - 1.291485548 * b) ** 3;
    return `#${hexByte(4.0767416621 * l - 3.3077115913 * m + 0.2309699292 * s)}${hexByte(
        -1.2684380046 * l + 2.6097574011 * m - 0.3413193965 * s
    )}${hexByte(-0.0041960863 * l - 0.7034186147 * m + 1.707614701 * s)}`;
}

function literal(value: string): string | undefined {
    const hex = value.match(/^#([0-9a-f]{3}|[0-9a-f]{6})$/i)?.[1];
    if (hex)
        return `#${(hex.length === 3 ? [...hex].map(digit => digit + digit).join('') : hex).toLowerCase()}`;
    const oklch = value.match(/^oklch\(([\d.]+)%\s+([\d.]+|none)\s+([\d.]+|none)\)$/);
    if (oklch)
        return oklchToHex(
            Number(oklch[1]) / 100,
            oklch[2] === 'none' ? 0 : Number(oklch[2]),
            oklch[3] === 'none' ? 0 : Number(oklch[3])
        );
}

function splitArguments(value: string): string[] {
    const parts: string[] = [];
    let depth = 0;
    let start = 0;
    for (let index = 0; index < value.length; index++) {
        const char = value[index];
        if (char === '(') depth++;
        else if (char === ')') depth--;
        else if (char === ',' && depth === 0) {
            parts.push(value.slice(start, index).trim());
            start = index + 1;
        }
    }
    parts.push(value.slice(start).trim());
    return parts;
}

function resolve(value: string, scheme: ColorScheme, name: string): string {
    const role = value.match(/^var\(--scheme-([a-z-]+)\)$/)?.[1] as SchemeRole | undefined;
    if (role) return schemeRoles(scheme.palette)[role] ?? missing(name, scheme);
    const slot = value.match(/^var\(--(base0[0-9A-F])\)$/)?.[1] as Base16Slot | undefined;
    if (slot) return scheme.palette[slot];
    const reference = value.match(/^var\((--color-[a-z0-9-]+)\)$/)?.[1];
    if (reference) {
        const token = declaration(tokens, reference);
        if (token) return themeToken(reference, scheme);
        const color = literal(declaration(palette, reference) ?? '');
        if (color) return color;
        return missing(reference, scheme);
    }
    const mix = value.match(/^color-mix\(in [a-z]+,\s*([\s\S]+)\)$/);
    if (mix) {
        const [first, second] = splitArguments(mix[1]).map(part => {
            const weighted = part.match(/^([\s\S]+?)\s+([\d.]+)%$/);
            return weighted
                ? { color: weighted[1], weight: Number(weighted[2]) / 100 }
                : { color: part, weight: undefined };
        });
        if (!first || !second || first.color === 'transparent' || second.color === 'transparent')
            return missing(name, scheme);
        const weight = first.weight ?? (second.weight === undefined ? 0.5 : 1 - second.weight);
        return mixHex(
            resolve(first.color, scheme, name),
            resolve(second.color, scheme, name),
            weight
        );
    }
    return literal(value) ?? missing(name, scheme);
}

export function themeToken(name: string, scheme: ColorScheme = defaultScheme()): string {
    const value =
        declaration(themeBlock(scheme.mode), name) ?? declaration(themeBlock('light'), name);
    return value ? resolve(value, scheme, name) : missing(name, scheme);
}

function missing(name: string, scheme: ColorScheme): never {
    throw new Error(`Missing an opaque ${name} color for the ${scheme.id} scheme`);
}

export function themeColors(scheme: ColorScheme = defaultScheme()) {
    const background = scheme.palette.base00;
    return { theme_color: background, background_color: background };
}
