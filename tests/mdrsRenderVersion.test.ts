// SPDX-FileCopyrightText: 2026 Farhan Kurnia Pratama
//
// SPDX-License-Identifier: AGPL-3.0-only

import { expect, test } from 'bun:test';
import path from 'node:path';
import { RENDER_VERSION } from '@mdrs/core/lazy';

const pinned = {
    renderVersion: 9,
    snapshotSha256: 'e9508a6ea2046edf4d71e6363d70e3fab9751c2476a14cd4816cf103a4d1f6e1'
};

test('RENDER_VERSION changes whenever MDRS output changes', async () => {
    const snapshot = await Bun.file(
        path.resolve(import.meta.dir, '__snapshots__/mdrsDocsSnapshot.test.ts.snap')
    ).bytes();
    const hash = new Bun.CryptoHasher('sha256').update(snapshot).digest('hex');
    const message =
        'The MDRS snapshot changed. If @mdrs/core changed its output without raising RENDER_VERSION, report it in the mdrs repository; once RENDER_VERSION is raised, update renderVersion and snapshotSha256 here.';
    expect(hash, message).toBe(pinned.snapshotSha256);
    expect(RENDER_VERSION, message).toBe(pinned.renderVersion);
});
