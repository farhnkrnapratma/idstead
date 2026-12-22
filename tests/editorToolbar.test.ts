// SPDX-FileCopyrightText: 2026 Farhan Kurnia Pratama
//
// SPDX-License-Identifier: AGPL-3.0-only

import { afterEach, expect, test } from 'bun:test';
import { flushSync, mount, tick, unmount } from 'svelte';
import MarkdownEditor from '../packages/mdrs/editor/src/MarkdownEditor.svelte';
import { ariaKeys, comboText, matchesCombo } from '../packages/mdrs/editor/src/menu';

const mounted: object[] = [];
const nativeClick = HTMLInputElement.prototype.click;

afterEach(() => {
    for (const instance of mounted.splice(0)) void unmount(instance);
    document.body.innerHTML = '';
    localStorage.clear();
    HTMLInputElement.prototype.click = nativeClick;
});

async function settle() {
    for (let round = 0; round < 3; round++) {
        flushSync();
        await tick();
        await new Promise(resolve => setTimeout(resolve, 0));
    }
    flushSync();
}

function render(props: Record<string, unknown> = {}) {
    mounted.push(
        mount(MarkdownEditor as never, {
            target: document.body,
            props: { value: 'text', render: async () => '<p>preview</p>', ...props }
        })
    );
    flushSync();
    const textarea = () => document.querySelector<HTMLTextAreaElement>('#markdown-content');
    return { textarea };
}

function trigger(name: string) {
    return [
        ...document.querySelectorAll<HTMLButtonElement>('[role="menubar"] [role="menuitem"]')
    ].find(button => button.textContent?.trim() === name);
}

function menuNames() {
    return [
        ...document.querySelectorAll<HTMLButtonElement>('[role="menubar"] [role="menuitem"]')
    ].map(button => button.textContent?.trim());
}

function items(menu: Element | null) {
    return [...(menu?.querySelectorAll<HTMLButtonElement>(':scope > [role^="menuitem"]') ?? [])];
}

function open(name: string) {
    flushSync();
    const button = trigger(name);
    if (button?.getAttribute('aria-expanded') !== 'true') button?.click();
    flushSync();
    return items(document.querySelector(`[role="menu"][aria-label="${name}"]`));
}

function item(name: string, label: string) {
    return open(name).find(entry => entry.textContent?.trim().startsWith(label));
}

test('the tabs and the menu bar share one row and the menus follow the mode', async () => {
    render({ onImport: () => {}, autosaveKey: 'draft' });
    expect(menuNames()).toEqual([
        'File',
        'Edit',
        'Format',
        'Paragraph',
        'Insert',
        'Blocks',
        'View'
    ]);
    const preview = [...document.querySelectorAll<HTMLButtonElement>('[role="tab"]')][1];
    preview.click();
    await settle();
    expect(menuNames()).toEqual(['File', 'View']);
    expect(document.querySelector('#markdown-content')).toBeNull();
    item('View', 'Editor')?.click();
    await settle();
    expect(menuNames()).toHaveLength(7);
});

test('every Format, Paragraph, Insert and Blocks item edits the text', async () => {
    const { textarea } = render();
    const counts: Record<string, number> = {};
    for (const name of ['Format', 'Paragraph', 'Insert', 'Blocks']) {
        const labels = open(name).map(entry => entry.textContent?.trim() ?? '');
        counts[name] = labels.length;
        trigger(name)?.click();
        flushSync();
        for (const label of labels) {
            const before = textarea()?.value;
            item(name, label)?.click();
            await settle();
            expect(document.querySelector('[role="menu"]')).toBeNull();
            expect(textarea()?.value).not.toBe(before);
        }
    }
    expect(counts).toEqual({ Format: 9, Paragraph: 10, Insert: 6, Blocks: 18 });
});

test('images and videos go through the upload handlers', async () => {
    const { textarea } = render({
        onImageUpload: async () => 'https://cdn.example.com/a.png',
        onVideoUpload: async () => {
            throw new Error('failed');
        }
    });
    let clicked = '';
    HTMLInputElement.prototype.click = function (this: HTMLInputElement) {
        clicked = this.name;
    };
    item('Insert', 'Image')?.click();
    expect(clicked).toBe('image-upload');
    item('Insert', 'Video')?.click();
    expect(clicked).toBe('video-upload');

    const upload = (name: string, file: File) => {
        const input = document.querySelector<HTMLInputElement>(`input[name="${name}"]`);
        if (!input) throw new Error(`missing ${name}`);
        Object.defineProperty(input, 'files', { configurable: true, value: [file] });
        input.dispatchEvent(new Event('change', { bubbles: true }));
    };
    upload('image-upload', new File(['x'], 'photo.png'));
    await settle();
    expect(textarea()?.value).toContain('(https://cdn.example.com/a.png');
    const before = textarea()?.value;
    upload('video-upload', new File(['x'], 'clip.webm'));
    await settle();
    expect(textarea()?.value).toBe(before);
});

test('without upload handlers images and videos insert a placeholder', async () => {
    const { textarea } = render({ value: '' });
    item('Insert', 'Image')?.click();
    await settle();
    expect(textarea()?.value).toBe('![](url)');
    item('Insert', 'Video')?.click();
    await settle();
    expect(textarea()?.value).toContain('![Video](');
});

test('the File menu imports a file and toggles autosave', async () => {
    const imported: string[] = [];
    render({ onImport: (file: File) => imported.push(file.name), autosaveKey: 'draft' });
    let clicked = '';
    HTMLInputElement.prototype.click = function (this: HTMLInputElement) {
        clicked = this.name;
    };
    item('File', 'Import file')?.click();
    expect(clicked).toBe('markdown-import');
    const input = document.querySelector<HTMLInputElement>('input[name="markdown-import"]');
    if (!input) throw new Error('missing import input');
    Object.defineProperty(input, 'files', {
        configurable: true,
        value: [new File(['# hi'], 'post.md')]
    });
    input.dispatchEvent(new Event('change', { bubbles: true }));
    expect(imported).toEqual(['post.md']);

    expect(item('File', 'Autosave')?.getAttribute('aria-checked')).toBe('true');
    item('File', 'Autosave')?.click();
    await settle();
    expect(item('File', 'Autosave')?.getAttribute('aria-checked')).toBe('false');
});

test('the View menu changes wrapping, line numbers and indentation through submenus', async () => {
    render();
    const checked = (label: string) => item('View', label)?.getAttribute('aria-checked');
    item('View', 'Wrap long lines')?.click();
    await settle();
    expect(checked('Wrap long lines')).toBe('false');
    item('View', 'Line numbers')?.click();
    await settle();
    expect(checked('Line numbers')).toBe('false');

    const indentation = item('View', 'Indentation');
    indentation?.click();
    await settle();
    const level = (index: number) => items(document.querySelectorAll('[role="menu"]')[index]);
    expect(level(1).map(entry => entry.textContent?.trim())).toEqual(['Spaces', 'Tabs']);
    expect(level(1)[0].getAttribute('aria-checked')).toBe('true');
    level(1)[1].click();
    await settle();
    expect(level(2).map(entry => entry.textContent?.trim())).toEqual([
        '2 columns wide',
        '4 columns wide',
        '8 columns wide'
    ]);
    level(2)[0].click();
    await settle();
    expect(document.querySelector('[role="menu"]')).toBeNull();
    expect(document.body.textContent).toContain('Tabs');

    item('View', 'Indentation')?.click();
    await settle();
    level(1)[0].dispatchEvent(new Event('pointermove', { bubbles: true }));
    await settle();
    expect(level(2)[1].getAttribute('aria-checked')).toBe('false');
    level(2)[1].click();
    await settle();
    expect(document.body.textContent).toContain('Spaces: 4');
});

test('the menu bar works with the keyboard and the pointer', async () => {
    render();
    const edit = trigger('Edit');
    edit?.focus();
    const bar = document.querySelector<HTMLElement>('[role="menubar"]');
    const press = (target: Element | null | undefined, key: string) => {
        target?.dispatchEvent(
            new KeyboardEvent('keydown', { key, cancelable: true, bubbles: true })
        );
        flushSync();
    };
    press(bar, 'ArrowRight');
    expect(document.activeElement).toBe(trigger('Format') ?? null);
    press(bar, 'ArrowLeft');
    press(bar, 'ArrowLeft');
    expect(document.activeElement).toBe(trigger('View') ?? null);
    press(bar, 'ArrowRight');
    expect(document.activeElement).toBe(trigger('Edit') ?? null);
    press(bar, 'x');
    press(bar, 'ArrowDown');
    await settle();
    const menu = () => document.querySelector<HTMLElement>('[role="menu"]');
    expect(menu()?.getAttribute('aria-label')).toBe('Edit');
    expect(document.activeElement?.textContent).toContain('Paste');

    press(menu(), 'ArrowRight');
    await settle();
    expect(menu()?.getAttribute('aria-label')).toBe('Format');
    press(menu(), 'ArrowLeft');
    await settle();
    expect(menu()?.getAttribute('aria-label')).toBe('Edit');

    trigger('Blocks')?.dispatchEvent(new Event('pointerenter'));
    flushSync();
    expect(menu()?.getAttribute('aria-label')).toBe('Blocks');
    expect(document.querySelectorAll('[role="menu"] span')[0]?.textContent).toBe('Data');

    trigger('Edit')?.dispatchEvent(new PointerEvent('pointerdown', { bubbles: true }));
    flushSync();
    expect(menu()).not.toBeNull();

    press(menu(), 'Escape');
    await settle();
    expect(menu()).toBeNull();
    expect(document.activeElement).toBe(trigger('Blocks') ?? null);

    trigger('Blocks')?.dispatchEvent(new Event('pointerenter'));
    flushSync();
    expect(menu()).toBeNull();
    trigger('Blocks')?.click();
    flushSync();
    trigger('Blocks')?.click();
    flushSync();
    expect(menu()).toBeNull();
});

test('shortcut labels follow the platform and ignore AltGr characters', () => {
    expect(comboText('Mod+Shift+Z', 'linux')).toBe('Ctrl+Shift+Z');
    expect(comboText('Mod+Shift+Z', 'mac')).toBe('⇧⌘Z');
    expect(ariaKeys('Mod+Alt+N', 'mac')).toBe('Meta+Alt+N');
    expect(ariaKeys('Mod+Alt+N', 'linux')).toBe('Control+Alt+N');
    const key = (init: KeyboardEventInit) => new KeyboardEvent('keydown', init);
    expect(
        matchesCombo(key({ key: 'n', code: 'KeyN', ctrlKey: true, altKey: true }), 'Mod+Alt+N')
    ).toBe(true);
    expect(
        matchesCombo(key({ key: 'ń', code: 'KeyN', ctrlKey: true, altKey: true }), 'Mod+Alt+N')
    ).toBe(false);
    expect(
        matchesCombo(
            key({ key: '>', code: 'Period', ctrlKey: true, shiftKey: true }),
            'Mod+Shift+.'
        )
    ).toBe(true);
    expect(
        matchesCombo(key({ key: 'z', code: 'KeyZ', ctrlKey: true, metaKey: true }), 'Mod+Z')
    ).toBe(false);
    expect(
        matchesCombo(
            key({ key: 'Enter', code: 'Enter', metaKey: true, altKey: true }),
            'Mod+Alt+Enter'
        )
    ).toBe(true);
});
