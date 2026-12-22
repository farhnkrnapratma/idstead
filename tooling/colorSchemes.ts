// SPDX-FileCopyrightText: 2026 Farhan Kurnia Pratama
//
// SPDX-License-Identifier: AGPL-3.0-only

import path from 'node:path';
import {
    BASE16_SLOTS,
    DEFAULT_SCHEMES,
    normalizeHex,
    SCHEME_ROLES,
    schemeRoles,
    type Base16Palette,
    type Base16Slot,
    type ColorScheme,
    type SchemeMode
} from '../packages/domain/src/colorSchemes.ts';

const ROOT = path.resolve(import.meta.dir, '..');
const STYLES = path.join(ROOT, 'node_modules/highlight.js/styles');

export const OUTPUTS = {
    catalog: 'packages/domain/src/colorSchemeCatalog.ts',
    schemes: 'packages/ui/src/styles/schemes.css',
    hljs: 'packages/mdrs/dom/src/hljs.css'
} as const;

type Source =
    { base16: string } | { hljs: string; palette: Base16Palette } | { palette: Base16Palette };

interface SchemeSpec {
    id: string;
    name: string;
    mode: SchemeMode;
    source: Source;
}

function palette(values: string): Base16Palette {
    const colors = values.trim().split(/\s+/);
    if (colors.length !== 16) throw new Error(`Expected 16 colors, got ${colors.length}.`);
    return Object.fromEntries(
        BASE16_SLOTS.map((slot, index) => [slot, normalizeHex(colors[index])])
    ) as Base16Palette;
}

export const SPECS: SchemeSpec[] = [
    {
        id: 'github',
        name: 'GitHub',
        mode: 'light',
        source: {
            hljs: 'github',
            palette: palette(`
                #ffffff #f6f8fa #e1e4e8 #6a737d #586069 #24292e #1b1f23 #1b1f23
                #d73a49 #005cc5 #e36209 #22863a #032f62 #005cc5 #6f42c1 #735c0f`)
        }
    },
    { id: 'one-light', name: 'Atom One Light', mode: 'light', source: { base16: 'one-light' } },
    {
        id: 'ayu-light',
        name: 'Ayu Light',
        mode: 'light',
        source: {
            palette: palette(`
                #f8f9fa #edeff1 #d2d4d8 #a0a6ac #8a9199 #5c6166 #4e5257 #404447
                #f07171 #fa8d3e #f2ae49 #6cbf49 #4cbf99 #399ee6 #a37acc #e6ba7e`)
        }
    },
    {
        id: 'gruvbox-light',
        name: 'Gruvbox Light',
        mode: 'light',
        source: { base16: 'gruvbox-light-medium' }
    },
    {
        id: 'material-lighter',
        name: 'Material Lighter',
        mode: 'light',
        source: { base16: 'material-lighter' }
    },
    {
        id: 'papercolor-light',
        name: 'PaperColor Light',
        mode: 'light',
        source: { base16: 'papercolor-light' }
    },
    {
        id: 'rose-pine-dawn',
        name: 'Rosé Pine Dawn',
        mode: 'light',
        source: { base16: 'ros-pine-dawn' }
    },
    {
        id: 'solarized-light',
        name: 'Solarized Light',
        mode: 'light',
        source: { base16: 'solarized-light' }
    },
    {
        id: 'tokyo-night-light',
        name: 'Tokyo Night Light',
        mode: 'light',
        source: {
            hljs: 'tokyo-night-light',
            palette: palette(`
                #d5d6db #cbccd1 #b4b5b9 #9699a3 #6c6e75 #565a6e #4c505e #343b58
                #8c4351 #965027 #8f5e15 #485e30 #166775 #34548a #5a4a78 #33635c`)
        }
    },
    { id: 'tomorrow', name: 'Tomorrow', mode: 'light', source: { base16: 'tomorrow' } },
    {
        id: 'github-dark',
        name: 'GitHub Dark',
        mode: 'dark',
        source: {
            hljs: 'github-dark',
            palette: palette(`
                #0d1117 #161b22 #30363d #8b949e #8b949e #c9d1d9 #e6edf3 #f0f6fc
                #ff7b72 #79c0ff #ffa657 #7ee787 #a5d6ff #79c0ff #d2a8ff #f2cc60`)
        }
    },
    {
        id: 'github-dark-dimmed',
        name: 'GitHub Dark Dimmed',
        mode: 'dark',
        source: {
            hljs: 'github-dark-dimmed',
            palette: palette(`
                #22272e #2d333b #444c56 #768390 #768390 #adbac7 #cdd9e5 #cdd9e5
                #f47067 #6cb6ff #f69d50 #8ddb8c #96d0ff #6cb6ff #dcbdfb #eac55f`)
        }
    },
    { id: 'one-dark', name: 'Atom One Dark', mode: 'dark', source: { base16: 'onedark' } },
    {
        id: 'ayu-dark',
        name: 'Ayu Dark',
        mode: 'dark',
        source: {
            palette: palette(`
                #0b0e14 #131721 #202229 #3e4b59 #bfbdb6 #e6e1cf #ece8db #f2f0e7
                #f07178 #ff8f40 #ffb454 #aad94c #95e6cb #59c2ff #d2a6ff #e6b450`)
        }
    },
    {
        id: 'ayu-mirage',
        name: 'Ayu Mirage',
        mode: 'dark',
        source: {
            palette: palette(`
                #1f2430 #242936 #323844 #4a5059 #707a8c #cccac2 #d9d7ce #f3f4f5
                #f28779 #ffad66 #ffd173 #d5ff80 #95e6cb #73d0ff #d4bfff #f27983`)
        }
    },
    { id: 'dracula', name: 'Dracula', mode: 'dark', source: { base16: 'dracula' } },
    {
        id: 'gruvbox-dark',
        name: 'Gruvbox Dark',
        mode: 'dark',
        source: { base16: 'gruvbox-dark-medium' }
    },
    {
        id: 'gruvbox-dark-hard',
        name: 'Gruvbox Dark Hard',
        mode: 'dark',
        source: { base16: 'gruvbox-dark-hard' }
    },
    { id: 'material', name: 'Material', mode: 'dark', source: { base16: 'material' } },
    {
        id: 'material-palenight',
        name: 'Material Palenight',
        mode: 'dark',
        source: { base16: 'material-palenight' }
    },
    { id: 'monokai', name: 'Monokai', mode: 'dark', source: { base16: 'monokai' } },
    { id: 'nord', name: 'Nord', mode: 'dark', source: { base16: 'nord' } },
    { id: 'rose-pine', name: 'Rosé Pine', mode: 'dark', source: { base16: 'ros-pine' } },
    {
        id: 'rose-pine-moon',
        name: 'Rosé Pine Moon',
        mode: 'dark',
        source: { base16: 'ros-pine-moon' }
    },
    {
        id: 'solarized-dark',
        name: 'Solarized Dark',
        mode: 'dark',
        source: { base16: 'solarized-dark' }
    },
    {
        id: 'tokyo-night-dark',
        name: 'Tokyo Night Dark',
        mode: 'dark',
        source: {
            hljs: 'tokyo-night-dark',
            palette: palette(`
                #1a1b26 #24283b #2f3549 #565f89 #9aa5ce #9aa5ce #c0caf5 #cfc9c2
                #f7768e #ff9e64 #e0af68 #9ece6a #2ac3de #7aa2f7 #bb9af7 #7dcfff`)
        }
    },
    {
        id: 'tomorrow-night',
        name: 'Tomorrow Night',
        mode: 'dark',
        source: { base16: 'tomorrow-night' }
    }
];

interface Token {
    key: string;
    selectors: string[];
    slot: Base16Slot | null;
    parent?: string;
    extra?: string;
}

export const TOKENS: Token[] = [
    { key: 'comment', selectors: ['.hljs-comment'], slot: 'base03' },
    { key: 'tag', selectors: ['.hljs-tag'], slot: 'base04' },
    { key: 'subst', selectors: ['.hljs-subst'], slot: 'base05' },
    { key: 'punctuation', selectors: ['.hljs-punctuation'], slot: 'base05' },
    {
        key: 'operator',
        selectors: ['.hljs-operator'],
        slot: 'base05',
        extra: 'opacity:var(--hl-operator-opacity, 0.7)'
    },
    { key: 'bullet', selectors: ['.hljs-bullet'], slot: 'base08' },
    { key: 'variable', selectors: ['.hljs-variable'], slot: 'base08' },
    { key: 'template-variable', selectors: ['.hljs-template-variable'], slot: 'base08' },
    { key: 'selector-tag', selectors: ['.hljs-selector-tag'], slot: 'base08' },
    { key: 'name', selectors: ['.hljs-name'], slot: 'base08' },
    { key: 'deletion', selectors: ['.hljs-deletion'], slot: 'base08' },
    { key: 'symbol', selectors: ['.hljs-symbol'], slot: 'base09' },
    { key: 'number', selectors: ['.hljs-number'], slot: 'base09' },
    { key: 'link', selectors: ['.hljs-link'], slot: 'base09' },
    { key: 'attr', selectors: ['.hljs-attr'], slot: 'base09' },
    {
        key: 'constant',
        selectors: ['.hljs-variable.constant_'],
        slot: 'base09',
        parent: 'variable'
    },
    { key: 'literal', selectors: ['.hljs-literal'], slot: 'base09' },
    { key: 'title', selectors: ['.hljs-title'], slot: 'base0A' },
    {
        key: 'title-class',
        selectors: ['.hljs-class .hljs-title', '.hljs-title.class_'],
        slot: 'base0A',
        parent: 'title'
    },
    { key: 'strong', selectors: ['.hljs-strong'], slot: 'base0A', extra: 'font-weight:bold' },
    { key: 'code', selectors: ['.hljs-code'], slot: 'base0B' },
    { key: 'addition', selectors: ['.hljs-addition'], slot: 'base0B' },
    {
        key: 'inherited',
        selectors: ['.hljs-title.class_.inherited__'],
        slot: 'base0B',
        parent: 'title-class'
    },
    { key: 'string', selectors: ['.hljs-string'], slot: 'base0B' },
    { key: 'built-in', selectors: ['.hljs-built_in'], slot: 'base0C' },
    { key: 'doctag', selectors: ['.hljs-doctag'], slot: 'base0C' },
    { key: 'quote', selectors: ['.hljs-quote'], slot: 'base0C' },
    { key: 'atrule', selectors: ['.hljs-keyword.hljs-atrule'], slot: 'base0C', parent: 'keyword' },
    { key: 'regexp', selectors: ['.hljs-regexp'], slot: 'base0C' },
    {
        key: 'function',
        selectors: ['.hljs-function .hljs-title', '.hljs-title.function_'],
        slot: 'base0D',
        parent: 'title'
    },
    { key: 'attribute', selectors: ['.hljs-attribute'], slot: 'base0D' },
    { key: 'section', selectors: ['.hljs-section'], slot: 'base0D' },
    { key: 'type', selectors: ['.hljs-type'], slot: 'base0E' },
    { key: 'template-tag', selectors: ['.hljs-template-tag'], slot: 'base0E' },
    { key: 'diff-meta', selectors: ['.diff .hljs-meta'], slot: 'base0E', parent: 'meta' },
    { key: 'keyword', selectors: ['.hljs-keyword'], slot: 'base0E' },
    { key: 'emphasis', selectors: ['.hljs-emphasis'], slot: 'base0E', extra: 'font-style:italic' },
    { key: 'meta', selectors: ['.hljs-meta'], slot: 'base0F' },
    {
        key: 'meta-keyword',
        selectors: ['.hljs-meta .hljs-keyword', '.hljs-meta-keyword'],
        slot: 'base0F',
        parent: 'keyword',
        extra: 'font-weight:bold'
    },
    {
        key: 'meta-string',
        selectors: ['.hljs-meta .hljs-string'],
        slot: 'base0F',
        parent: 'string'
    },
    {
        key: 'variable-language',
        selectors: ['.hljs-variable.language_'],
        slot: null,
        parent: 'variable'
    },
    { key: 'selector-id', selectors: ['.hljs-selector-id'], slot: null },
    { key: 'selector-class', selectors: ['.hljs-selector-class'], slot: null },
    { key: 'selector-attr', selectors: ['.hljs-selector-attr'], slot: null },
    { key: 'selector-pseudo', selectors: ['.hljs-selector-pseudo'], slot: null },
    { key: 'char-escape', selectors: ['.hljs-char.escape_'], slot: null },
    { key: 'params', selectors: ['.hljs-params'], slot: null },
    { key: 'property', selectors: ['.hljs-property'], slot: null },
    { key: 'formula', selectors: ['.hljs-formula'], slot: null }
];

const SELECTOR_KEYS = new Map(
    TOKENS.flatMap(token => token.selectors.map(selector => [selector, token.key] as const))
);
const IGNORED_SELECTORS = new Set([
    'pre code.hljs',
    'code.hljs',
    '.hljs',
    '.hljs::selection',
    '.hljs ::selection',
    '.ruby .hljs-property'
]);

export interface CssRule {
    selectors: string[];
    declarations: Record<string, string>;
}

export function parseCss(css: string): CssRule[] {
    const rules: CssRule[] = [];
    const body = css.replace(/\/\*[\s\S]*?\*\//g, '');
    for (const [, selectorText, block] of body.matchAll(/([^{}]+)\{([^{}]*)\}/g)) {
        const declarations: Record<string, string> = {};
        for (const part of block.split(';')) {
            const index = part.indexOf(':');
            if (index > 0) declarations[part.slice(0, index).trim()] = part.slice(index + 1).trim();
        }
        rules.push({
            selectors: selectorText
                .split(',')
                .map(selector => selector.trim().replace(/\s+/g, ' '))
                .filter(Boolean),
            declarations
        });
    }
    return rules;
}

async function readStyle(file: string): Promise<string> {
    return Bun.file(path.join(STYLES, file)).text();
}

export async function base16Palette(name: string): Promise<Base16Palette> {
    const css = await readStyle(`base16/${name}.css`);
    const entries = BASE16_SLOTS.map(slot => {
        const hex = normalizeHex(css.match(new RegExp(`${slot}\\s+(#[0-9a-fA-F]{6})`))?.[1]);
        if (!hex) throw new Error(`base16/${name}.css has no ${slot} color.`);
        return [slot, hex];
    });
    return Object.fromEntries(entries) as Base16Palette;
}

export async function hljsOverrides(
    name: string,
    schemePalette: Base16Palette
): Promise<Record<string, string>> {
    const colors = new Map<string, string>();
    let foreground = '';
    let background = '';
    for (const rule of parseCss(await readStyle(`${name}.css`))) {
        const color = normalizeHex(rule.declarations.color);
        const fill = normalizeHex(
            rule.declarations.background ?? rule.declarations['background-color']
        );
        for (const selector of rule.selectors) {
            if (selector === '.hljs') {
                foreground = color ?? foreground;
                background = fill ?? background;
                continue;
            }
            if (IGNORED_SELECTORS.has(selector)) continue;
            const key = SELECTOR_KEYS.get(selector);
            if (!key) throw new Error(`${name}.css: unmapped selector "${selector}".`);
            if (color) colors.set(key, color);
        }
    }
    if (foreground !== schemePalette.base05 || background !== schemePalette.base00)
        throw new Error(`${name}: base00/base05 must match .hljs (${background}, ${foreground}).`);
    const overrides: Record<string, string> = { '--hl-operator-opacity': '1' };
    const byKey = new Map(TOKENS.map(token => [token.key, token]));
    const original = (key: string | undefined): string =>
        (key && (colors.get(key) ?? original(byKey.get(key)?.parent))) || foreground;
    for (const token of TOKENS) {
        const color = original(token.key);
        const fallback = token.slot ? schemePalette[token.slot] : foreground;
        if (color !== fallback) overrides[`--hl-${token.key}`] = color;
    }
    return overrides;
}

export async function resolveSchemes(): Promise<
    (ColorScheme & { overrides: Record<string, string> })[]
> {
    return Promise.all(
        SPECS.map(async spec => {
            const source = spec.source;
            const schemePalette =
                'base16' in source ? await base16Palette(source.base16) : source.palette;
            const overrides =
                'hljs' in source ? await hljsOverrides(source.hljs, schemePalette) : {};
            return {
                id: spec.id,
                name: spec.name,
                mode: spec.mode,
                palette: schemePalette,
                overrides
            };
        })
    );
}

const CSS_HEADER = `/*
 * SPDX-FileCopyrightText: 2026 Farhan Kurnia Pratama
 *
 * SPDX-License-Identifier: AGPL-3.0-only
 */
`;

const MDRS_CSS_HEADER = `/*
 * SPDX-FileCopyrightText: 2026 Farhan Kurnia Pratama
 *
 * SPDX-License-Identifier: MIT OR Apache-2.0
 */
`;

function overrideKeys(schemes: Awaited<ReturnType<typeof resolveSchemes>>): string[] {
    return [...new Set(schemes.flatMap(scheme => Object.keys(scheme.overrides)))].sort();
}

export function renderSchemesCss(schemes: Awaited<ReturnType<typeof resolveSchemes>>): string {
    const byId = new Map(schemes.map(scheme => [scheme.id, scheme]));
    const block = (selector: string, scheme: (typeof schemes)[number]) =>
        `${selector} {\n${[
            ...BASE16_SLOTS.map(slot => `    --${slot}: ${scheme.palette[slot]};`),
            ...SCHEME_ROLES.map(
                role => `    --scheme-${role}: ${schemeRoles(scheme.palette)[role]};`
            ),
            ...Object.entries(scheme.overrides).map(([name, value]) => `    ${name}: ${value};`)
        ].join('\n')}\n}\n`;
    const light = byId.get(DEFAULT_SCHEMES.light);
    const dark = byId.get(DEFAULT_SCHEMES.dark);
    if (!light || !dark) throw new Error('The default schemes are missing from the catalog.');
    return [
        CSS_HEADER,
        block(':where(:root)', light),
        block(':where(:root.dark)', dark),
        `[data-scheme] {\n${overrideKeys(schemes)
            .map(name => `    ${name}: initial;`)
            .join('\n')}\n}\n`,
        ...schemes.map(scheme => block(`[data-scheme='${scheme.id}']`, scheme))
    ].join('\n');
}

export function renderHljsCss(): string {
    const rules = [
        'pre code.hljs {\n    display: block;\n    overflow-x: auto;\n    padding: 1em;\n}\n',
        'code.hljs {\n    padding: 3px 5px;\n}\n',
        '.hljs {\n    color: var(--base05);\n    background: var(--base00);\n}\n',
        '.hljs::selection,\n.hljs ::selection {\n    background-color: var(--base02);\n    color: var(--base05);\n}\n',
        ...TOKENS.map(token => {
            const fallback = token.slot ? `var(--${token.slot})` : 'currentColor';
            const declarations = [`color: var(--hl-${token.key}, ${fallback})`];
            if (token.extra) declarations.push(token.extra.replace(':', ': '));
            return `${token.selectors.join(',\n')} {\n${declarations.map(line => `    ${line};`).join('\n')}\n}\n`;
        })
    ];
    return [MDRS_CSS_HEADER, ...rules].join('\n');
}

export function renderCatalog(schemes: Awaited<ReturnType<typeof resolveSchemes>>): string {
    const entries = schemes.map(
        scheme =>
            `    {\n        id: '${scheme.id}',\n        name: '${scheme.name}',\n        mode: '${scheme.mode}',\n        palette: {\n${BASE16_SLOTS.map(
                slot => `            ${slot}: '${scheme.palette[slot]}'`
            ).join(',\n')}\n        }\n    }`
    );
    return `// SPDX-FileCopyrightText: 2026 Farhan Kurnia Pratama
//
// SPDX-License-Identifier: AGPL-3.0-only

import type { ColorScheme } from './colorSchemes.ts';

export const BUILTIN_SCHEMES: readonly ColorScheme[] = [
${entries.join(',\n')}
];
`;
}

export async function renderAll(): Promise<Record<keyof typeof OUTPUTS, string>> {
    const schemes = await resolveSchemes();
    return {
        catalog: renderCatalog(schemes),
        schemes: renderSchemesCss(schemes),
        hljs: renderHljsCss()
    };
}

if (import.meta.main) {
    const check = process.argv.includes('--check');
    const rendered = await renderAll();
    let stale = false;
    for (const [name, file] of Object.entries(OUTPUTS) as [keyof typeof OUTPUTS, string][]) {
        const target = Bun.file(path.join(ROOT, file));
        const current = (await target.exists()) ? await target.text() : '';
        if (current === rendered[name]) continue;
        if (check) {
            console.error(`${file} is out of date; run bun run schemes.`);
            stale = true;
        } else {
            await Bun.write(target, rendered[name]);
            console.log(`Wrote ${file}`);
        }
    }
    if (stale) process.exit(1);
}
