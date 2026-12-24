// SPDX-FileCopyrightText: 2026 Farhan Kurnia Pratama
//
// SPDX-License-Identifier: AGPL-3.0-only

import { expect, mock, test } from 'bun:test';
import * as sanitize from '@mdrs/core/sanitize';

const captured: unknown[] = [];
const failure = new Error('blocked');
mock.module('@sentry/sveltekit', () => ({
    getClient: () => ({}),
    init: () => {},
    replayIntegration: () => ({}),
    handleErrorWithSentry: (handler?: unknown) => handler ?? (() => {}),
    captureException: (error: unknown) => captured.push(error)
}));
mock.module('@mdrs/core/sanitize', () => ({
    ...sanitize,
    load: async () => {
        throw failure;
    }
}));

test('both client init hooks report a failed sanitizer load and let hydration continue', async () => {
    for (const path of ['../apps/web/src/hooks.client.ts', '../apps/admin/src/hooks.client.ts']) {
        captured.length = 0;
        const { init } = await import(path);
        await expect(init()).resolves.toBeUndefined();
        expect(captured).toEqual([failure]);
    }
});
