// SPDX-FileCopyrightText: 2026 Farhan Kurnia Pratama
//
// SPDX-License-Identifier: AGPL-3.0-only

import { expect, test } from 'bun:test';
import { shortcutStore } from '../packages/ui/src/stores/shortcutStore.svelte.ts';

test('a disabled shortcut store stops listening and ignores further registration', () => {
    const element = document.createElement('button');
    document.body.append(element);
    shortcutStore.register({ combos: ['Shift+X'], label: 'x', scope: 'page', element });
    shortcutStore.disable();
    expect(shortcutStore.enabled).toBe(false);
    expect(shortcutStore.register({ combos: [], label: 'x', scope: 'page', element })).toBe('');
    expect(shortcutStore.registerCommand('Shift+Q', 'q', () => {})()).toBeUndefined();
    shortcutStore.pushScope('x', true);
    shortcutStore.popScope('x');
    shortcutStore.armGroup('posts');
    window.dispatchEvent(
        new window.KeyboardEvent('keydown', { code: 'Space', key: ' ', ctrlKey: true })
    );
    expect(shortcutStore.leaderArmed).toBe(false);
    expect(shortcutStore.catalogEntries()).toEqual([]);
});
