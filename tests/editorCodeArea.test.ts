// SPDX-FileCopyrightText: 2026 Farhan Kurnia Pratama
//
// SPDX-License-Identifier: AGPL-3.0-only

import { afterEach, expect, test } from 'bun:test';
import { flushSync, mount, tick, unmount } from 'svelte';
import EditorCodeArea from '../packages/mdrs/editor/src/EditorCodeArea.svelte';
import MarkdownEditor from '../packages/mdrs/editor/src/MarkdownEditor.svelte';
import { EditorPreferences } from '../packages/mdrs/editor/src/preferences.svelte';
import { reactiveValue } from './support/reactiveValue.svelte';

interface CodeArea {
    insert(prefix: string, suffix?: string): void;
    insertBlock(opening: string, closing?: string): void;
    insertVerbatim(): void;
    insertDefine(): void;
    prefixLines(prefix: string): void;
    focus(): void;
    goTo(position: { line: number; column: number }): void;
}

const mounted: object[] = [];

afterEach(() => {
    for (const instance of mounted.splice(0)) void unmount(instance);
    document.body.innerHTML = '';
});

async function settle() {
    flushSync();
    await tick();
    flushSync();
}

function render(value: string, preferences = new EditorPreferences()) {
    const instance = mount(EditorCodeArea as never, {
        target: document.body,
        props: {
            value,
            preferences,
            theme: 'light',
            placeholder: 'Write here',
            minHeight: '200px',
            problemLines: new Map([[2, 'error']])
        }
    }) as unknown as CodeArea;
    mounted.push(instance);
    flushSync();
    const textarea = document.querySelector<HTMLTextAreaElement>('#markdown-content');
    if (!textarea) throw new Error('editor did not render');
    return { area: instance, textarea };
}

function renderEditor(value: string) {
    mounted.push(
        mount(MarkdownEditor as never, {
            target: document.body,
            props: { value, render: async () => '' }
        })
    );
    flushSync();
    const textarea = document.querySelector<HTMLTextAreaElement>('#markdown-content');
    if (!textarea) throw new Error('editor did not render');
    return { textarea };
}

function select(textarea: HTMLTextAreaElement, start: number, end = start) {
    textarea.setSelectionRange(start, end);
}

function press(textarea: HTMLTextAreaElement, key: string) {
    const event = new KeyboardEvent('keydown', { key, cancelable: true, bubbles: true });
    textarea.dispatchEvent(event);
    flushSync();
    return event.defaultPrevented;
}

test('the no-wrap layout numbers lines and marks the problem line', () => {
    const preferences = new EditorPreferences();
    preferences.lineWrapMode = 'none';
    render('first\nsecond\nthird', preferences);

    const numbers = [...document.querySelectorAll('.editor-gutter-num')];
    expect(numbers.map(node => node.textContent?.trim())).toEqual(['1', '2', '3']);
    expect(numbers[1]?.className).toContain('text-fg-danger');
    expect(numbers[0]?.className).toContain('editor-line-number-active');
    expect(document.querySelectorAll('.editor-code-line')).toHaveLength(3);
});

test('every exported edit changes the text and keeps the selection', async () => {
    const preferences = new EditorPreferences();
    preferences.lineWrapMode = 'none';
    const { area, textarea } = render('hello world', preferences);

    select(textarea, 0, 5);
    area.insert('**', '**');
    await settle();
    expect(textarea.value).toBe('**hello** world');
    expect(document.activeElement).toBe(textarea);

    select(textarea, textarea.value.length);
    area.insertBlock('```\n', '\n```');
    await settle();
    expect(textarea.value).toContain('```\n\n```');

    select(textarea, 0, 9);
    area.prefixLines('# ');
    await settle();
    expect(textarea.value.startsWith('# **hello**')).toBe(true);

    area.insertDefine();
    await settle();
    expect(textarea.value.startsWith(':::define\n')).toBe(true);

    textarea.value = ':::tip\nKeep it short.\n:::';
    textarea.dispatchEvent(new Event('input', { bubbles: true }));
    flushSync();
    select(textarea, 0, textarea.value.length);
    area.insertVerbatim();
    await settle();
    expect(textarea.value.startsWith('::::verbatim\n:::tip')).toBe(true);
    expect(textarea.value.endsWith(':::\n::::')).toBe(true);
});

test('focus and goTo move the caret to a line and column', async () => {
    const { area, textarea } = render('alpha\nbeta\ngamma');
    textarea.blur();
    area.focus();
    expect(document.activeElement).toBe(textarea);

    area.goTo({ line: 3, column: 3 });
    await settle();
    expect(textarea.selectionStart).toBe('alpha\nbeta\nga'.length);
    expect(textarea.selectionEnd).toBe(textarea.selectionStart);
});

test('Tab indents, Enter continues lists and leaves plain lines to the browser', async () => {
    const preferences = new EditorPreferences();
    preferences.indentMode = 'tabs';
    const { textarea } = render('- first', preferences);

    select(textarea, 0);
    expect(press(textarea, 'Tab')).toBe(true);
    await settle();
    expect(textarea.value).toBe('\t- first');

    select(textarea, textarea.value.length);
    expect(press(textarea, 'Enter')).toBe(true);
    await settle();
    expect(textarea.value).toBe('\t- first\n\t- ');

    textarea.value = 'plain text';
    textarea.dispatchEvent(new Event('input', { bubbles: true }));
    flushSync();
    select(textarea, textarea.value.length);
    expect(press(textarea, 'Enter')).toBe(false);
    expect(textarea.value).toBe('plain text');
});

test('an inserted block takes focus without scrolling the page to the end', async () => {
    const preferences = new EditorPreferences();
    preferences.lineWrapMode = 'none';
    const { area, textarea } = render('alpha\nbeta\ngamma\ndelta', preferences);
    const focusOptions: (FocusOptions | undefined)[] = [];
    const focus = textarea.focus.bind(textarea);
    textarea.focus = (options?: FocusOptions) => {
        focusOptions.push(options);
        focus(options);
    };
    textarea.blur();

    select(textarea, 'alpha\n'.length);
    area.insertBlock(':::note\n', '\n:::');
    await settle();

    expect(focusOptions).toEqual([{ preventScroll: true }]);
    expect(document.activeElement).toBe(textarea);
    expect(textarea.value).toBe('alpha\n:::note\n\n:::\nbeta\ngamma\ndelta');
    expect(textarea.selectionStart).toBe('alpha\n:::note\n'.length);
});

test('the caret line scrolls into view only when it is outside the editor viewport', async () => {
    const preferences = new EditorPreferences();
    preferences.lineWrapMode = 'none';
    const { area, textarea } = render('alpha\nbeta\ngamma', preferences);
    const scrolled: (ScrollIntoViewOptions | boolean | undefined)[] = [];
    const original = HTMLElement.prototype.scrollIntoView;
    const originalRect = HTMLElement.prototype.getBoundingClientRect;
    let lineTop = 10;
    HTMLElement.prototype.scrollIntoView = options => {
        scrolled.push(options);
    };
    HTMLElement.prototype.getBoundingClientRect = function () {
        const top = this.classList.contains('editor-code-line') ? lineTop : 0;
        return {
            top,
            bottom: top + 24,
            left: 0,
            right: 0,
            width: 0,
            height: 24,
            x: 0,
            y: top
        } as DOMRect;
    };
    try {
        select(textarea, 0);
        area.insert('**', '**');
        await settle();
        expect(scrolled).toEqual([]);

        lineTop = window.innerHeight + 100;
        select(textarea, 0);
        area.insert('_', '_');
        await settle();
        expect(scrolled).toEqual([{ block: 'center' }]);
    } finally {
        HTMLElement.prototype.scrollIntoView = original;
        HTMLElement.prototype.getBoundingClientRect = originalRect;
    }
});

function chord(textarea: HTMLTextAreaElement, key: string, init: KeyboardEventInit = {}) {
    const code = /^\d$/.test(key) ? `Digit${key}` : `Key${key.toUpperCase()}`;
    const event = new KeyboardEvent('keydown', {
        key,
        code,
        ctrlKey: true,
        cancelable: true,
        bubbles: true,
        ...init
    });
    textarea.dispatchEvent(event);
    flushSync();
    return event.defaultPrevented;
}

function type(textarea: HTMLTextAreaElement, data: string) {
    const start = textarea.selectionStart;
    textarea.dispatchEvent(
        new InputEvent('beforeinput', { inputType: 'insertText', data, bubbles: true })
    );
    textarea.value =
        textarea.value.slice(0, start) + data + textarea.value.slice(textarea.selectionEnd);
    textarea.setSelectionRange(start + data.length, start + data.length);
    textarea.dispatchEvent(new Event('input', { bubbles: true }));
    flushSync();
}

test('keyboard shortcuts undo, redo and format the selection', async () => {
    const { textarea } = renderEditor('hello');
    select(textarea, 0, 5);
    expect(chord(textarea, 'b')).toBe(true);
    await settle();
    expect(textarea.value).toBe('**hello**');

    expect(chord(textarea, 'z')).toBe(true);
    await settle();
    expect(textarea.value).toBe('hello');
    expect(textarea.selectionStart).toBe(0);
    expect(textarea.selectionEnd).toBe(5);

    expect(chord(textarea, 'Z', { shiftKey: true })).toBe(true);
    await settle();
    expect(textarea.value).toBe('**hello**');
    chord(textarea, 'z');
    await settle();
    expect(chord(textarea, 'y')).toBe(true);
    await settle();
    expect(textarea.value).toBe('**hello**');

    for (const [key, expected] of [
        ['i', '*'],
        ['e', '`'],
        ['k', '[']
    ]) {
        select(textarea, 0, 0);
        chord(textarea, key);
        await settle();
        expect(textarea.value.startsWith(expected)).toBe(true);
        chord(textarea, 'z');
        await settle();
    }
    expect(chord(textarea, 'b', { altKey: true })).toBe(false);
    expect(chord(textarea, 'q')).toBe(false);
    expect(chord(textarea, 'b', { shiftKey: true })).toBe(false);
    expect(chord(textarea, 'b', { metaKey: true })).toBe(false);
});

test('menu shortcuts insert blocks, headings and lists', async () => {
    const { textarea } = renderEditor('line');
    for (const [key, init, expected] of [
        ['n', { altKey: true }, ':::note'],
        ['2', { altKey: true }, '## line'],
        ['8', { shiftKey: true }, '- line'],
        ['x', { altKey: true }, ':::math'],
        ['v', { altKey: true }, ':::define']
    ] as const) {
        select(textarea, 0, 0);
        expect(chord(textarea, key, init)).toBe(true);
        await settle();
        expect(textarea.value).toContain(expected);
        chord(textarea, 'z');
        await settle();
        expect(textarea.value).toBe('line');
    }
    const wrap = new KeyboardEvent('keydown', {
        key: 'z',
        code: 'KeyZ',
        altKey: true,
        cancelable: true,
        bubbles: true
    });
    textarea.dispatchEvent(wrap);
    expect(wrap.defaultPrevented).toBe(true);
});

test('typed text undoes word by word and the browser history commands use the editor history', async () => {
    const { textarea } = renderEditor('');
    select(textarea, 0);
    for (const char of 'hi there') type(textarea, char);
    expect(textarea.value).toBe('hi there');

    const undo = new InputEvent('beforeinput', {
        inputType: 'historyUndo',
        cancelable: true,
        bubbles: true
    });
    textarea.dispatchEvent(undo);
    await settle();
    expect(undo.defaultPrevented).toBe(true);
    expect(textarea.value).toBe('hi ');

    textarea.dispatchEvent(
        new InputEvent('beforeinput', { inputType: 'historyRedo', cancelable: true, bubbles: true })
    );
    await settle();
    expect(textarea.value).toBe('hi there');

    textarea.dispatchEvent(new Event('pointerdown', { bubbles: true }));
    chord(textarea, 'z');
    await settle();
    chord(textarea, 'z');
    await settle();
    chord(textarea, 'z');
    await settle();
    expect(textarea.value).toBe('');
});

test('Tab indents, Shift+Tab outdents and a multi-line selection shifts every line', async () => {
    const { textarea } = render('a\nb');
    select(textarea, 0, 3);
    press(textarea, 'Tab');
    await settle();
    expect(textarea.value).toBe('    a\n    b');

    const outdent = new KeyboardEvent('keydown', {
        key: 'Tab',
        shiftKey: true,
        cancelable: true,
        bubbles: true
    });
    textarea.dispatchEvent(outdent);
    await settle();
    expect(outdent.defaultPrevented).toBe(true);
    expect(textarea.value).toBe('a\nb');

    select(textarea, 1);
    press(textarea, 'Tab');
    await settle();
    expect(textarea.value).toBe('a    \nb');

    const composing = new KeyboardEvent('keydown', {
        key: 'Tab',
        isComposing: true,
        cancelable: true,
        bubbles: true
    });
    textarea.dispatchEvent(composing);
    expect(composing.defaultPrevented).toBe(false);
});

test('an external value change starts a fresh history', async () => {
    const value = reactiveValue('start');
    const instance = mount(EditorCodeArea as never, {
        target: document.body,
        props: {
            get value() {
                return value.current;
            },
            set value(next: string) {
                value.current = next;
            },
            preferences: new EditorPreferences(),
            theme: 'light',
            placeholder: '',
            minHeight: '200px'
        }
    }) as unknown as CodeArea & { undo(): void };
    mounted.push(instance);
    flushSync();
    const textarea = document.querySelector<HTMLTextAreaElement>('#markdown-content');
    if (!textarea) throw new Error('editor did not render');
    select(textarea, 0, 0);
    instance.insert('**', '**');
    await settle();
    expect(value.current).toBe('****start');
    value.current = 'loaded';
    await settle();
    expect(textarea.selectionStart).toBe(0);
    instance.undo();
    await settle();
    expect(value.current).toBe('loaded');
});

function openMenu(textarea: HTMLTextAreaElement, init: MouseEventInit = {}) {
    const event = new MouseEvent('contextmenu', {
        clientX: 40,
        clientY: 60,
        cancelable: true,
        bubbles: true,
        ...init
    });
    textarea.dispatchEvent(event);
    flushSync();
    return event;
}

function menuItem(label: string) {
    return [
        ...document.querySelectorAll<HTMLButtonElement>('[role="menu"] [role="menuitem"]')
    ].find(item => item.textContent?.includes(label));
}

test('the context menu offers history, clipboard and formatting actions', async () => {
    const clipboard = { text: 'pasted', writes: [] as string[] };
    Object.defineProperty(navigator, 'clipboard', {
        configurable: true,
        value: {
            writeText: async (text: string) => {
                clipboard.writes.push(text);
            },
            readText: async () => clipboard.text
        }
    });
    const { textarea } = renderEditor('hello world');

    expect(openMenu(textarea, { shiftKey: true }).defaultPrevented).toBe(false);
    expect(document.querySelector('[role="menu"]')).toBeNull();

    select(textarea, 0, 5);
    expect(openMenu(textarea).defaultPrevented).toBe(true);
    await settle();
    expect(menuItem('Undo')?.disabled).toBe(true);
    expect(menuItem('Copy')?.disabled).toBe(false);
    expect(document.activeElement).toBe(menuItem('Cut') ?? null);

    menuItem('Copy')?.click();
    await settle();
    expect(clipboard.writes).toEqual(['hello']);
    expect(document.querySelector('[role="menu"]')).toBeNull();
    expect(document.activeElement).toBe(textarea);

    select(textarea, 0, 5);
    openMenu(textarea);
    menuItem('Cut')?.click();
    await settle();
    await settle();
    expect(textarea.value).toBe(' world');

    select(textarea, 0);
    openMenu(textarea);
    expect(menuItem('Copy')?.disabled).toBe(true);
    menuItem('Paste')?.click();
    await settle();
    await settle();
    expect(textarea.value).toBe('pasted world');

    openMenu(textarea);
    menuItem('Undo')?.click();
    await settle();
    expect(textarea.value).toBe(' world');
    openMenu(textarea);
    menuItem('Redo')?.click();
    await settle();
    expect(textarea.value).toBe('pasted world');

    openMenu(textarea);
    menuItem('Select all')?.click();
    await settle();
    expect(textarea.selectionStart).toBe(0);
    expect(textarea.selectionEnd).toBe(textarea.value.length);

    for (const label of ['Bold', 'Italic', 'Inline code', 'Link']) {
        select(textarea, 0, 0);
        openMenu(textarea);
        menuItem(label)?.click();
        await settle();
    }
    expect(textarea.value.startsWith('[')).toBe(true);
});

test('the context menu moves with the arrow keys and closes on Escape or outside clicks', async () => {
    const { textarea } = renderEditor('text');
    openMenu(textarea);
    await settle();
    const menu = document.querySelector<HTMLElement>('[role="menu"]');
    const key = (name: string) => {
        menu?.dispatchEvent(
            new KeyboardEvent('keydown', { key: name, cancelable: true, bubbles: true })
        );
        flushSync();
        return document.activeElement?.textContent ?? '';
    };
    expect(key('ArrowUp')).toContain('Blocks');
    expect(key('ArrowDown')).toContain('Paste');
    expect(key('End')).toContain('Blocks');
    expect(key('Home')).toContain('Paste');
    expect(key('x')).toContain('Paste');
    key('End');
    key('ArrowRight');
    await settle();
    await settle();
    const menus = () => document.querySelectorAll<HTMLElement>('[role="menu"]');
    expect(menus().length).toBe(2);
    expect(document.activeElement?.textContent).toContain('Variables');
    menus()[1].dispatchEvent(
        new KeyboardEvent('keydown', { key: 'ArrowLeft', cancelable: true, bubbles: true })
    );
    flushSync();
    expect(menus().length).toBe(1);
    expect(document.activeElement?.textContent).toContain('Blocks');
    key('Escape');
    expect(document.querySelector('[role="menu"]')).toBeNull();

    openMenu(textarea);
    const inside = document.querySelector<HTMLElement>('[role="menu"] [role="menuitem"]');
    inside?.dispatchEvent(new Event('pointerdown', { bubbles: true }));
    flushSync();
    expect(document.querySelector('[role="menu"]')).not.toBeNull();
    document.body.dispatchEvent(new Event('pointerdown', { bubbles: true }));
    flushSync();
    expect(document.querySelector('[role="menu"]')).toBeNull();

    openMenu(textarea);
    window.dispatchEvent(new Event('resize'));
    flushSync();
    expect(document.querySelector('[role="menu"]')).toBeNull();
    menuItem('Bold')?.dispatchEvent(new Event('pointermove', { bubbles: true }));
});

test('a blocked clipboard shows an error and leaves the text alone', async () => {
    Object.defineProperty(navigator, 'clipboard', {
        configurable: true,
        value: {
            writeText: async () => {
                throw new Error('denied');
            },
            readText: async () => {
                throw new Error('denied');
            }
        }
    });
    const { toastStore } = await import('../packages/ui/src/stores/toastStore.svelte.ts');
    const { textarea } = renderEditor('keep');
    select(textarea, 0, 4);
    openMenu(textarea);
    menuItem('Cut')?.click();
    await settle();
    await settle();
    expect(textarea.value).toBe('keep');
    expect(toastStore.message).toContain('clipboard');

    openMenu(textarea);
    menuItem('Paste')?.click();
    await settle();
    await settle();
    expect(textarea.value).toBe('keep');
});

test('the caret starts where the status bar says it is', async () => {
    const { textarea } = render('first\nsecond');
    expect(textarea.selectionStart).toBe(0);
    expect(textarea.selectionEnd).toBe(0);
});
