// SPDX-FileCopyrightText: 2026 Farhan Kurnia Pratama
//
// SPDX-License-Identifier: MIT OR Apache-2.0

import type { TextEdit } from './textEdits';

const MERGE_WINDOW_MS = 1000;
const LIMIT = 200;

export class EditHistory {
    #past = $state.raw<TextEdit[]>([]);
    #future = $state.raw<TextEdit[]>([]);
    #kind = '';
    #at = 0;

    get canUndo() {
        return this.#past.length > 0;
    }

    get canRedo() {
        return this.#future.length > 0;
    }

    record(before: TextEdit, kind = '', now = Date.now()) {
        const merge = kind !== '' && kind === this.#kind && now - this.#at < MERGE_WINDOW_MS;
        this.#kind = kind;
        this.#at = now;
        if (this.#future.length) this.#future = [];
        if (!merge) this.#past = [...this.#past.slice(1 - LIMIT), before];
    }

    breakMerge() {
        this.#kind = '';
    }

    clear() {
        this.#past = [];
        this.#future = [];
        this.#kind = '';
    }

    undo(current: TextEdit): TextEdit | null {
        const previous = this.#past.at(-1);
        if (!previous) return null;
        this.#past = this.#past.slice(0, -1);
        this.#future = [...this.#future, current];
        this.#kind = '';
        return previous;
    }

    redo(current: TextEdit): TextEdit | null {
        const next = this.#future.at(-1);
        if (!next) return null;
        this.#future = this.#future.slice(0, -1);
        this.#past = [...this.#past, current];
        this.#kind = '';
        return next;
    }
}
