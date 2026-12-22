// SPDX-FileCopyrightText: 2026 Farhan Kurnia Pratama
//
// SPDX-License-Identifier: AGPL-3.0-only

import { BUILTIN_SCHEMES } from './colorSchemeCatalog.ts';

export { BUILTIN_SCHEMES };

export const BASE16_SLOTS = [
    'base00',
    'base01',
    'base02',
    'base03',
    'base04',
    'base05',
    'base06',
    'base07',
    'base08',
    'base09',
    'base0A',
    'base0B',
    'base0C',
    'base0D',
    'base0E',
    'base0F'
] as const;

export type Base16Slot = (typeof BASE16_SLOTS)[number];
export type Base16Palette = Record<Base16Slot, string>;
export type SchemeMode = 'light' | 'dark';
export const APPEARANCES = ['auto', 'light', 'dark'] as const;
export type Appearance = (typeof APPEARANCES)[number];

export interface ColorScheme {
    id: string;
    name: string;
    mode: SchemeMode;
    palette: Base16Palette;
}

export interface ThemeSettings {
    appearance: Appearance;
    light: string;
    dark: string;
    custom: ColorScheme[];
}

export const BASE16_SLOT_ROLES: Record<Base16Slot, string> = {
    base00: 'Background',
    base01: 'Raised background',
    base02: 'Selection and borders',
    base03: 'Comments',
    base04: 'Secondary text',
    base05: 'Text',
    base06: 'Bright text',
    base07: 'Brightest text',
    base08: 'Variables and errors',
    base09: 'Numbers and constants',
    base0A: 'Classes and warnings',
    base0B: 'Strings and success',
    base0C: 'Support and escapes',
    base0D: 'Functions and accent',
    base0E: 'Keywords',
    base0F: 'Embedded tags'
};

export const DEFAULT_SCHEMES: Record<SchemeMode, string> = { light: 'github', dark: 'github-dark' };
export const THEME_DEFAULT: ThemeSettings = { appearance: 'auto', ...DEFAULT_SCHEMES, custom: [] };
export const SCHEME_SOURCE_MAX = 65536;
export const CUSTOM_SCHEME_LIMIT = 12;
export const SCHEME_NAME_MAX = 40;

const HEX = /^#?([0-9a-f]{6})$/i;
const CUSTOM_ID = /^custom-[a-z0-9]+(?:-[a-z0-9]+)*$/;

export class ThemeSettingsError extends Error {
    readonly field: string;

    constructor(field: string, message: string) {
        super(message);
        this.field = field;
    }
}

export function normalizeHex(value: unknown): string | null {
    const match = typeof value === 'string' ? value.trim().match(HEX) : null;
    return match ? `#${match[1].toLowerCase()}` : null;
}

export function customSchemeId(name: string): string {
    const slug = name
        .normalize('NFKD')
        .toLowerCase()
        .replace(/[^a-z0-9]+/g, '-')
        .replace(/^-+|-+$/g, '')
        .slice(0, 32)
        .replace(/-+$/, '');
    return `custom-${slug || 'theme'}`;
}

function record(value: unknown, field: string): Record<string, unknown> {
    if (!value || typeof value !== 'object' || Array.isArray(value))
        throw new ThemeSettingsError(field, 'Expected an object.');
    return value as Record<string, unknown>;
}

function parsePalette(value: unknown, field: string): Base16Palette {
    const input = record(value, field);
    const palette = {} as Base16Palette;
    for (const slot of BASE16_SLOTS) {
        const hex = normalizeHex(input[slot]);
        if (!hex)
            throw new ThemeSettingsError(`${field}.${slot}`, `${slot} must be a #rrggbb color.`);
        palette[slot] = hex;
    }
    return palette;
}

function parseCustomScheme(value: unknown, index: number): ColorScheme {
    const field = `custom.${index}`;
    const input = record(value, field);
    const name = typeof input.name === 'string' ? input.name.trim() : '';
    if (!name || name.length > SCHEME_NAME_MAX)
        throw new ThemeSettingsError(
            `${field}.name`,
            `Name must be 1–${SCHEME_NAME_MAX} characters.`
        );
    if (input.mode !== 'light' && input.mode !== 'dark')
        throw new ThemeSettingsError(`${field}.mode`, 'Mode must be light or dark.');
    const id = typeof input.id === 'string' ? input.id : '';
    if (!CUSTOM_ID.test(id) || id.length > 40)
        throw new ThemeSettingsError(`${field}.id`, 'Custom theme ID is invalid.');
    return { id, name, mode: input.mode, palette: parsePalette(input.palette, `${field}.palette`) };
}

export function schemeCatalog(custom: readonly ColorScheme[] = []): ColorScheme[] {
    return [...BUILTIN_SCHEMES, ...custom];
}

export function findScheme(
    id: string | null | undefined,
    custom: readonly ColorScheme[] = []
): ColorScheme | undefined {
    return id ? schemeCatalog(custom).find(scheme => scheme.id === id) : undefined;
}

export function parseThemeSettings(input: unknown): ThemeSettings {
    const value = record(input, 'theme');
    const appearance = value.appearance ?? 'auto';
    if (!APPEARANCES.includes(appearance as Appearance))
        throw new ThemeSettingsError('appearance', 'Appearance must be auto, light or dark.');
    const rawCustom = value.custom ?? [];
    if (!Array.isArray(rawCustom)) throw new ThemeSettingsError('custom', 'Expected a list.');
    if (rawCustom.length > CUSTOM_SCHEME_LIMIT)
        throw new ThemeSettingsError('custom', `Add at most ${CUSTOM_SCHEME_LIMIT} custom themes.`);
    const custom = rawCustom.map(parseCustomScheme);
    const ids = new Set<string>();
    for (const [index, scheme] of custom.entries()) {
        if (ids.has(scheme.id))
            throw new ThemeSettingsError(`custom.${index}.name`, 'Theme names must be unique.');
        ids.add(scheme.id);
    }
    const choice = (mode: SchemeMode) => {
        const id = value[mode];
        const scheme = typeof id === 'string' ? findScheme(id, custom) : undefined;
        if (!scheme || scheme.mode !== mode)
            throw new ThemeSettingsError(mode, `Choose a ${mode} theme.`);
        return scheme.id;
    };
    return {
        appearance: appearance as Appearance,
        light: choice('light'),
        dark: choice('dark'),
        custom
    };
}

export function storedThemeSettings(value: unknown): ThemeSettings {
    try {
        return parseThemeSettings(value);
    } catch {
        return THEME_DEFAULT;
    }
}

export function paletteDeclarations(palette: Base16Palette): string {
    return BASE16_SLOTS.map(slot => `--${slot}:${palette[slot]};`).join('');
}

export function customSchemeCss(schemes: readonly ColorScheme[]): string {
    return schemes
        .filter(scheme => CUSTOM_ID.test(scheme.id))
        .map(
            scheme =>
                `[data-scheme='${scheme.id}']{${schemeDeclarations(parsePalette(scheme.palette, scheme.id))}}`
        )
        .join('');
}

export interface ParsedBase16 {
    name?: string;
    mode?: SchemeMode;
    palette: Partial<Base16Palette>;
}

const SCHEME_COLOR =
    /(?<![\w-])(?:--color-|--|\$)?(["']?)(base0[0-9a-f])\1\s*:\s*["']?#?([0-9a-f]{6})(?![0-9a-f])/gi;
const SCHEME_FIELD =
    /(?<![\w-])(["']?)(name|scheme|variant)\1\s*:\s*(?:"([^"\n]*)"|'([^'\n]*)'|([^\s"',;#][^\n,;#]*))/gi;

export function parseSchemeSource(text: string): ParsedBase16 {
    const result: ParsedBase16 = { palette: {} };
    const source = text.slice(0, SCHEME_SOURCE_MAX);
    for (const [, , key, hex] of source.matchAll(SCHEME_COLOR)) {
        const slot = BASE16_SLOTS.find(name => name.toLowerCase() === key.toLowerCase());
        if (slot) result.palette[slot] = `#${hex.toLowerCase()}`;
    }
    for (const [, , key, double, single, bare] of source.matchAll(SCHEME_FIELD)) {
        const raw = (double ?? single ?? bare).trim();
        const field = key.toLowerCase();
        if (field === 'variant') {
            if (raw === 'light' || raw === 'dark') result.mode = raw;
        } else result.name ??= raw.slice(0, SCHEME_NAME_MAX) || undefined;
    }
    return result;
}

function channels(hex: string): [number, number, number] {
    const value = Number.parseInt(hex.slice(1), 16);
    return [(value >> 16) & 255, (value >> 8) & 255, value & 255];
}

export function relativeLuminance(hex: string): number {
    const [r, g, b] = channels(hex).map(channel => {
        const c = channel / 255;
        return c <= 0.04045 ? c / 12.92 : ((c + 0.055) / 1.055) ** 2.4;
    });
    return 0.2126 * r + 0.7152 * g + 0.0722 * b;
}

export function schemeModeOf(palette: Pick<Base16Palette, 'base00'>): SchemeMode {
    return relativeLuminance(palette.base00) > 0.4 ? 'light' : 'dark';
}

export function mixHex(first: string, second: string, weight: number): string {
    const a = channels(first);
    const b = channels(second);
    return `#${a
        .map((channel, index) =>
            Math.round(channel * weight + b[index] * (1 - weight))
                .toString(16)
                .padStart(2, '0')
        )
        .join('')}`;
}

export const TEXT_CONTRAST = 4.5;

export function contrastRatio(first: string, second: string): number {
    const [light, dark] = [relativeLuminance(first), relativeLuminance(second)].sort(
        (a, b) => b - a
    );
    return (light + 0.05) / (dark + 0.05);
}

function legible(color: string, backgrounds: string[], target: string): string {
    const passes = (candidate: string) =>
        backgrounds.every(background => contrastRatio(candidate, background) >= TEXT_CONTRAST);
    if (passes(color)) return color;
    const background = backgrounds[0];
    const extreme = passes(target)
        ? target
        : relativeLuminance(background) > 0.18
          ? '#000000'
          : '#ffffff';
    for (let step = 1; step <= 20; step++) {
        const mixed = mixHex(color, extreme, 1 - step / 20);
        if (passes(mixed)) return mixed;
    }
    return extreme;
}

function labelOn(fills: string[], candidates: string[]): string {
    const score = (color: string) => Math.min(...fills.map(fill => contrastRatio(color, fill)));
    const preferred = candidates.find(color => score(color) >= TEXT_CONTRAST);
    return (
        preferred ?? candidates.reduce((best, color) => (score(color) > score(best) ? color : best))
    );
}

export const SCHEME_ROLES = [
    'surface-subtle',
    'fg',
    'fg-secondary',
    'fg-muted',
    'fg-accent',
    'fg-success',
    'fg-warning',
    'fg-danger',
    'accent-hover',
    'on-accent',
    'on-accent-hover',
    'on-danger'
] as const;

export type SchemeRole = (typeof SCHEME_ROLES)[number];

export function schemeRoles(palette: Base16Palette): Record<SchemeRole, string> {
    const background = palette.base00;
    const surfaceSubtle =
        contrastRatio(palette.base01, background) <= 1.3
            ? palette.base01
            : mixHex(palette.base05, background, 0.05);
    const surfaces = [background, surfaceSubtle];
    const fg = legible(palette.base05, surfaces, palette.base07);
    const text = (color: string) => legible(color, surfaces, fg);
    const fgAccent = text(palette.base0D);
    const fgDanger = text(palette.base08);
    const accentHover = mixHex(fgAccent, fg, 0.85);
    const labels = [background, fg, '#ffffff', '#000000'];
    return {
        'surface-subtle': surfaceSubtle,
        fg,
        'fg-secondary': text(mixHex(palette.base05, background, 0.85)),
        'fg-muted': text(mixHex(palette.base05, background, 0.7)),
        'fg-accent': fgAccent,
        'fg-success': text(palette.base0B),
        'fg-warning': text(palette.base09),
        'fg-danger': fgDanger,
        'accent-hover': accentHover,
        'on-accent': labelOn([fgAccent], labels),
        'on-accent-hover': labelOn([accentHover], labels),
        'on-danger': labelOn([fgDanger, mixHex(fgDanger, fg, 0.85)], labels)
    };
}

export function schemeDeclarations(palette: Base16Palette): string {
    const roles = schemeRoles(palette);
    return (
        paletteDeclarations(palette) +
        SCHEME_ROLES.map(role => `--scheme-${role}:${roles[role]};`).join('')
    );
}
