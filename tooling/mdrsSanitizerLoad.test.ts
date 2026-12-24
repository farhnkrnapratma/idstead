// SPDX-FileCopyrightText: 2026 Farhan Kurnia Pratama
//
// SPDX-License-Identifier: AGPL-3.0-only

import { expect, mock, test } from 'bun:test';
import * as sanitize from '@mdrs/core/sanitize';

let blocked = true;
mock.module('@mdrs/core/sanitize', () => ({
    ...sanitize,
    load: async () => {
        if (blocked) throw new Error('blocked');
    }
}));

const { loadMdrsSanitizer, mdrsSanitizerFailed } = await import(
    '../packages/mdrs/dom/src/sanitizer.ts'
);

test('a failed sanitizer load is reported until a later load succeeds', async () => {
    expect(mdrsSanitizerFailed()).toBe(false);
    await expect(loadMdrsSanitizer()).rejects.toThrow('blocked');
    expect(mdrsSanitizerFailed()).toBe(true);
    blocked = false;
    await loadMdrsSanitizer();
    expect(mdrsSanitizerFailed()).toBe(false);
});
