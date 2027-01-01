// SPDX-FileCopyrightText: 2026 Farhan Kurnia Pratama
//
// SPDX-License-Identifier: AGPL-3.0-only

import { describe, expect, test } from 'bun:test';
import { $ } from 'bun';

const ROOT = new URL('..', import.meta.url).pathname;
const PERSONAL_PREFIX = /fkp/i;
const OWNER_HANDLE = /farhnkrnapratma/i;

const PREFIX_ALLOWLIST = new Set(['tests/naming.test.ts']);

const INSTANCE_FILES = new Set([
    '.github/ISSUE_TEMPLATE/config.yml',
    'ACCESSIBILITY.md',
    'CLAUDE.md',
    'CODE_OF_CONDUCT.md',
    'README.md',
    'SECURITY.md',
    'idstead.jsonc',
    'apps/admin/wrangler.jsonc',
    'apps/api/wrangler.jsonc',
    'apps/jobs/wrangler.jsonc',
    'apps/web/wrangler.jsonc'
]);

const trackedFiles = (await $`git ls-files`.cwd(ROOT).quiet().text())
    .split('\n')
    .filter(file => file && file !== 'bun.lock');

async function mentioning(files: string[], pattern: RegExp): Promise<string[]> {
    const matches = await Promise.all(
        files.map(file =>
            Bun.file(`${ROOT}${file}`)
                .text()
                .then(
                    text => pattern.test(text),
                    () => false
                )
        )
    );
    return files.filter((_, index) => matches[index]);
}

describe('Idstead naming', () => {
    test('only this test and the instance files use the personal prefix', async () => {
        const offenders = await mentioning(
            trackedFiles.filter(file => !PREFIX_ALLOWLIST.has(file) && !INSTANCE_FILES.has(file)),
            PERSONAL_PREFIX
        );
        expect(offenders).toEqual([]);
    });

    test('application code never falls back to the owner handle', async () => {
        const offenders = await mentioning(
            trackedFiles.filter(
                file => /^(apps|packages)\//.test(file) && !INSTANCE_FILES.has(file)
            ),
            OWNER_HANDLE
        );
        expect(offenders).toEqual([]);
    });
});
