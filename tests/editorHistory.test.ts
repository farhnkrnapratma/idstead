// SPDX-FileCopyrightText: 2026 Farhan Kurnia Pratama
//
// SPDX-License-Identifier: AGPL-3.0-only

import { expect, test } from 'bun:test';
import { EditHistory } from '../packages/mdrs/editor/src/history.svelte';

const at = (value: string) => ({ value, selectionStart: value.length, selectionEnd: value.length });

test('undo and redo walk the recorded snapshots', () => {
    const history = new EditHistory();
    expect(history.canUndo).toBe(false);
    expect(history.undo(at('a'))).toBeNull();
    expect(history.redo(at('a'))).toBeNull();

    history.record(at(''));
    history.record(at('a'));
    expect(history.canUndo).toBe(true);
    expect(history.undo(at('ab'))).toEqual(at('a'));
    expect(history.undo(at('a'))).toEqual(at(''));
    expect(history.canUndo).toBe(false);
    expect(history.redo(at(''))).toEqual(at('a'));
    expect(history.redo(at('a'))).toEqual(at('ab'));
    expect(history.canRedo).toBe(false);
});

test('typing in one burst merges into one step and a new edit drops the redo stack', () => {
    const history = new EditHistory();
    history.record(at(''), 'insertText', 0);
    history.record(at('a'), 'insertText', 500);
    history.record(at('ab'), 'insertText', 900);
    history.record(at('abc'), 'insertText', 5000);
    expect(history.undo(at('abcd'))).toEqual(at('abc'));
    expect(history.undo(at('abc'))).toEqual(at(''));

    history.redo(at(''));
    history.record(at('abc'));
    expect(history.canRedo).toBe(false);

    history.breakMerge();
    history.record(at('x'), 'insertText', 0);
    history.record(at('xy'), 'insertText', 10);
    history.clear();
    expect(history.canUndo).toBe(false);
});

test('the history keeps the latest 200 steps', () => {
    const history = new EditHistory();
    for (let index = 0; index < 250; index++) history.record(at(String(index)));
    let oldest = '';
    for (let step = history.undo(at('end')); step; step = history.undo(step)) oldest = step.value;
    expect(oldest).toBe('50');
});
