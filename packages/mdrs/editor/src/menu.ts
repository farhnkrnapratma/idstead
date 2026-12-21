// SPDX-FileCopyrightText: 2026 Farhan Kurnia Pratama
//
// SPDX-License-Identifier: MIT OR Apache-2.0

import { keyLabel, shortcutKeyParts } from '@idstead/ui/shortcuts.ts';
import type { Platform } from '@idstead/ui/platform.ts';
import { INDENT_SIZES, type EditorPreferences } from './preferences.svelte';

export interface EditorMenuItem {
    label: string;
    combo?: string;
    alternates?: string[];
    native?: boolean;
    disabled?: boolean;
    checked?: boolean;
    radio?: boolean;
    submenu?: EditorMenuGroup[];
    run?: () => void;
}

export interface EditorMenuGroup {
    title?: string;
    items: EditorMenuItem[];
}

export interface EditorMenu {
    name: string;
    groups: EditorMenuGroup[];
}

export interface EditorCommands {
    insert(prefix: string, suffix?: string): void;
    prefixLines(prefix: string): void;
    insertBlock(opening: string, closing?: string): void;
    insertDefine(): void;
    insertVerbatim(): void;
    undo(): void;
    redo(): void;
    cut(): void;
    copy(): void;
    paste(): void;
    selectAll(): void;
    hasSelection(): boolean;
}

export type EditorMode = 'editor' | 'preview';

export interface EditorMenuContext {
    commands: EditorCommands;
    canUndo: boolean;
    canRedo: boolean;
    preferences: EditorPreferences;
    mode: EditorMode;
    setMode: (mode: EditorMode) => void;
    importFile?: () => void;
    showAutosave: boolean;
    image: () => void;
    video: () => void;
}

const KEY_CODES: Record<string, string> = {
    '.': 'Period',
    ',': 'Comma',
    '/': 'Slash',
    '-': 'Minus',
    '=': 'Equal',
    '[': 'BracketLeft',
    ']': 'BracketRight'
};

function keyCode(key: string): string {
    if (/^[a-z]$/i.test(key)) return `Key${key.toUpperCase()}`;
    if (/^\d$/.test(key)) return `Digit${key}`;
    return KEY_CODES[key] ?? key;
}

export function matchesCombo(event: KeyboardEvent, combo: string): boolean {
    const parts = combo.split('+');
    const key = parts.pop() ?? '';
    const mod = parts.includes('Mod');
    if ((event.ctrlKey || event.metaKey) !== mod) return false;
    if (event.ctrlKey && event.metaKey) return false;
    if (event.shiftKey !== parts.includes('Shift')) return false;
    if (event.altKey !== parts.includes('Alt')) return false;
    if (
        event.ctrlKey &&
        event.altKey &&
        event.key.length === 1 &&
        event.key.toLowerCase() !== key.toLowerCase()
    )
        return false;
    return event.code === keyCode(key);
}

export function findShortcut(
    event: KeyboardEvent,
    groups: EditorMenuGroup[]
): EditorMenuItem | undefined {
    for (const group of groups) {
        for (const item of group.items) {
            if (item.submenu) {
                const found = findShortcut(event, item.submenu);
                if (found) return found;
                continue;
            }
            if (item.native || !item.combo) continue;
            if ([item.combo, ...(item.alternates ?? [])].some(combo => matchesCombo(event, combo)))
                return item;
        }
    }
    return undefined;
}

export function comboText(combo: string, platform: Platform): string {
    const keys = shortcutKeyParts(combo, platform).map(token => {
        const text = keyLabel(token, platform).text;
        return text.charAt(0).toUpperCase() + text.slice(1);
    });
    return keys.join(platform === 'mac' ? '' : '+');
}

export function ariaKeys(combo: string, platform: Platform): string {
    return combo.replace('Mod', platform === 'mac' ? 'Meta' : 'Control');
}

function editGroups({ commands, canUndo, canRedo }: EditorMenuContext): EditorMenuGroup[] {
    const selected = commands.hasSelection();
    return [
        {
            items: [
                { label: 'Undo', combo: 'Mod+Z', disabled: !canUndo, run: () => commands.undo() },
                {
                    label: 'Redo',
                    combo: 'Mod+Shift+Z',
                    alternates: ['Mod+Y'],
                    disabled: !canRedo,
                    run: () => commands.redo()
                }
            ]
        },
        {
            items: [
                {
                    label: 'Cut',
                    combo: 'Mod+X',
                    native: true,
                    disabled: !selected,
                    run: () => commands.cut()
                },
                {
                    label: 'Copy',
                    combo: 'Mod+C',
                    native: true,
                    disabled: !selected,
                    run: () => commands.copy()
                },
                { label: 'Paste', combo: 'Mod+V', native: true, run: () => commands.paste() },
                {
                    label: 'Select all',
                    combo: 'Mod+A',
                    native: true,
                    run: () => commands.selectAll()
                }
            ]
        }
    ];
}

function formatGroups({ commands }: EditorMenuContext): EditorMenuGroup[] {
    const wrap = (label: string, prefix: string, suffix: string, combo?: string) => ({
        label,
        combo,
        run: () => commands.insert(prefix, suffix)
    });
    return [
        {
            items: [
                wrap('Bold', '**', '**', 'Mod+B'),
                wrap('Italic', '*', '*', 'Mod+I'),
                wrap('Underline', '<u>', '</u>', 'Mod+U'),
                wrap('Strikethrough', '~~', '~~', 'Mod+Shift+X'),
                wrap('Inline code', '`', '`', 'Mod+E')
            ]
        },
        {
            items: [
                wrap('Highlight', '<mark>', '</mark>', 'Mod+Shift+H'),
                wrap('Keyboard key', '<kbd>', '</kbd>'),
                wrap('Subscript', '<sub>', '</sub>'),
                wrap('Superscript', '<sup>', '</sup>')
            ]
        }
    ];
}

function paragraphGroups({ commands }: EditorMenuContext): EditorMenuGroup[] {
    const prefix = (label: string, marker: string, combo?: string) => ({
        label,
        combo,
        run: () => commands.prefixLines(marker)
    });
    return [
        {
            items: [1, 2, 3, 4, 5, 6].map(level =>
                prefix(`Heading ${level}`, `${'#'.repeat(level)} `, `Mod+Alt+${level}`)
            )
        },
        {
            items: [
                prefix('Bulleted list', '- ', 'Mod+Shift+8'),
                prefix('Numbered list', '1. ', 'Mod+Shift+7'),
                prefix('Task list', '- [ ] ', 'Mod+Shift+9'),
                prefix('Blockquote', '> ', 'Mod+Shift+.')
            ]
        }
    ];
}

function insertGroups({ commands, image, video }: EditorMenuContext): EditorMenuGroup[] {
    return [
        {
            items: [
                { label: 'Link', combo: 'Mod+K', run: () => commands.insert('[', '](url)') },
                { label: 'Image', combo: 'Mod+Alt+F', run: image },
                { label: 'Video', run: video }
            ]
        },
        {
            items: [
                {
                    label: 'Table',
                    combo: 'Mod+Alt+G',
                    run: () =>
                        commands.insertBlock(
                            '| Header 1 | Header 2 |\n| -------- | -------- |\n| Cell 1   | Cell 2   |'
                        )
                },
                {
                    label: 'Code block',
                    combo: 'Mod+Alt+K',
                    run: () => commands.insertBlock('```\n', '\n```')
                },
                {
                    label: 'Horizontal rule',
                    combo: 'Mod+Alt+R',
                    run: () => commands.insertBlock('---')
                }
            ]
        }
    ];
}

function blockGroups({ commands }: EditorMenuContext): EditorMenuGroup[] {
    const block = (label: string, opening: string, closing = '', combo?: string) => ({
        label,
        combo,
        run: () => commands.insertBlock(opening, closing)
    });
    const container = (label: string, name: string, combo?: string) =>
        block(label, `:::${name}\n`, '\n:::', combo);
    return [
        {
            title: 'Data',
            items: [
                { label: 'Variables', combo: 'Mod+Alt+V', run: () => commands.insertDefine() },
                block('Conditional', ':::if true\n', '\n:::endif')
            ]
        },
        {
            title: 'Callouts',
            items: [
                block('Callout', ':::callout title="Title"\n', '\n:::', 'Mod+Alt+A'),
                container('Note', 'note', 'Mod+Alt+N'),
                container('Tip', 'tip'),
                container('Important', 'important'),
                container('Warning', 'warning'),
                container('Caution', 'caution')
            ]
        },
        {
            title: 'Layout',
            items: [
                block('Details', ':::details summary="Details"\n', '\n:::', 'Mod+Alt+S'),
                block(
                    'Tabs',
                    ':::tabs\n::tab label="First"\n',
                    '\n::\n::tab label="Second"\n\n::\n:::',
                    'Mod+Alt+O'
                ),
                block(
                    'Snippets',
                    ':::snippets\n::tab label="JavaScript"\n```js\n',
                    '\n```\n::\n::tab label="Python"\n```python\n\n```\n::\n:::'
                ),
                container('Steps', 'steps')
            ]
        },
        {
            title: 'Media',
            items: [
                container('Math', 'math', 'Mod+Alt+X'),
                block('Embed', ':::embed url="https://youtu.be/"'),
                block(
                    'Chart',
                    '```chart\ntype: line\nx: month\ny: users\ndata:\n  - { month: "Jan", users: 10 }\n  - { month: "Feb", users: 20 }\n```'
                ),
                block('Diagram', '```mermaid\nflowchart LR\n  A --> B\n```', '', 'Mod+Alt+Y')
            ]
        },
        {
            title: 'Other',
            items: [
                block('References', ':::references\n[^1]: Source\n\n:::'),
                { label: 'Verbatim', run: () => commands.insertVerbatim() }
            ]
        }
    ];
}

function fileGroups({
    importFile,
    preferences,
    showAutosave
}: EditorMenuContext): EditorMenuGroup[] {
    const groups: EditorMenuGroup[] = [];
    if (importFile)
        groups.push({ items: [{ label: 'Import file…', combo: 'Mod+O', run: importFile }] });
    if (showAutosave)
        groups.push({
            items: [
                {
                    label: 'Autosave',
                    checked: preferences.autosaveEnabled,
                    run: () => preferences.toggleAutosave()
                }
            ]
        });
    return groups;
}

function viewGroups({ preferences, mode, setMode }: EditorMenuContext): EditorMenuGroup[] {
    return [
        {
            items: [
                {
                    label: 'Editor',
                    radio: true,
                    checked: mode === 'editor',
                    run: () => setMode('editor')
                },
                {
                    label: 'Preview',
                    radio: true,
                    checked: mode === 'preview',
                    combo: 'Mod+Alt+Enter',
                    run: () => setMode(mode === 'preview' ? 'editor' : 'preview')
                }
            ]
        },
        {
            items: [
                {
                    label: 'Wrap long lines',
                    combo: 'Alt+Z',
                    checked: preferences.lineWrapMode === 'soft',
                    run: () => preferences.toggleLineWrap()
                },
                {
                    label: 'Line numbers',
                    checked: preferences.showLineNumbers,
                    run: () => preferences.toggleLineNumbers()
                }
            ]
        },
        {
            items: [
                {
                    label: 'Indentation',
                    submenu: [
                        {
                            items: (['spaces', 'tabs'] as const).map(indentMode => ({
                                label: indentMode === 'spaces' ? 'Spaces' : 'Tabs',
                                checked: preferences.indentMode === indentMode,
                                submenu: [
                                    {
                                        items: INDENT_SIZES.map(size => ({
                                            label:
                                                indentMode === 'spaces'
                                                    ? `${size} spaces`
                                                    : `${size} columns wide`,
                                            radio: true,
                                            checked:
                                                preferences.indentMode === indentMode &&
                                                preferences.indentSize === size,
                                            run: () => {
                                                if (preferences.indentMode !== indentMode)
                                                    preferences.toggleIndentMode();
                                                preferences.setIndentSize(size);
                                            }
                                        }))
                                    }
                                ]
                            }))
                        }
                    ]
                }
            ]
        }
    ];
}

export function menuBar(context: EditorMenuContext): EditorMenu[] {
    const file = fileGroups(context);
    const menus: EditorMenu[] = file.length ? [{ name: 'File', groups: file }] : [];
    if (context.mode === 'editor')
        menus.push(
            { name: 'Edit', groups: editGroups(context) },
            { name: 'Format', groups: formatGroups(context) },
            { name: 'Paragraph', groups: paragraphGroups(context) },
            { name: 'Insert', groups: insertGroups(context) },
            { name: 'Blocks', groups: blockGroups(context) }
        );
    menus.push({ name: 'View', groups: viewGroups(context) });
    return menus;
}

export function contextMenu(context: EditorMenuContext): EditorMenuGroup[] {
    const [bold, italic, , , code] = formatGroups(context)[0].items;
    const [link] = insertGroups(context)[0].items;
    return [
        ...editGroups(context),
        { items: [bold, italic, code, link] },
        {
            items: [
                { label: 'Format', submenu: formatGroups(context) },
                { label: 'Paragraph', submenu: paragraphGroups(context) },
                { label: 'Insert', submenu: insertGroups(context) },
                { label: 'Blocks', submenu: blockGroups(context) }
            ]
        }
    ];
}
