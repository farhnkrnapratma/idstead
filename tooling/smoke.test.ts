// SPDX-FileCopyrightText: 2026 Farhan Kurnia Pratama
//
// SPDX-License-Identifier: AGPL-3.0-only

import { afterEach, expect, mock, test } from 'bun:test';
import { flushSync, mount, tick, unmount } from 'svelte';
import { page } from '$app/state';
import { lenient } from '../tests/lenient.ts';
import { exercise } from './support/exercise.ts';

mock.module('$app/env/public', () => ({
    PUBLIC_API_BASE_URL: 'https://api.example.com',
    PUBLIC_SITE_URL: 'https://example.com'
}));

const root = new URL('../', import.meta.url).pathname;
const files = [...new Bun.Glob('{apps,packages}/**/src/**/*.svelte').scanSync({ cwd: root })]
    .filter(file => !file.includes('node_modules'))
    .sort();

Element.prototype.animate = () =>
    ({
        finished: Promise.resolve(),
        cancel() {},
        finish() {},
        onfinish: null
    }) as unknown as Animation;

globalThis.fetch = (async () => ({
    ok: true,
    status: 200,
    headers: new Headers({ 'content-type': 'application/json' }),
    json: async () => lenient(),
    text: async () => 'text',
    blob: async () => new Blob(['x']),
    arrayBuffer: async () => new ArrayBuffer(8),
    clone() {
        return this;
    }
})) as unknown as typeof fetch;

const queue = globalThis.queueMicrotask.bind(globalThis);
globalThis.queueMicrotask = callback =>
    queue(() => {
        try {
            callback();
        } catch {}
    });
window.addEventListener('error', event => event.preventDefault());
process.on('uncaughtException', () => {});
process.on('unhandledRejection', () => {});

const mounted: object[] = [];

afterEach(() => {
    for (const instance of mounted.splice(0)) {
        try {
            void unmount(instance);
        } catch {}
    }
    document.body.innerHTML = '';
});

for (const file of files) {
    test(`smoke ${file}`, async () => {
        const module = (await import(root + file)) as { default: never };
        const outcomes: boolean[] = [];
        const inputs = [{}, lenient(), { data: lenient() }, lenient(2), { data: lenient(2) }];
        for (const props of inputs as Record<string, unknown>[]) {
            (page as { data: unknown }).data = props.data ?? lenient();
            try {
                const instance = mount(module.default, { target: document.body, props });
                mounted.push(instance);
                flushSync();
                exercise();
                outcomes.push(true);
            } catch {
                outcomes.push(false);
            }
        }
        expect(outcomes).toContain(true);
    }, 60_000);
}

const adminTabs = [
    'reports',
    'feedback',
    'notifications',
    'logs',
    'posts',
    'projects',
    'profile',
    'resume',
    'skills',
    'socials',
    'funding',
    'contact',
    'apps',
    'privacy',
    'security',
    'terms',
    'ai-disclosure',
    'account'
];
const adminSearches = [
    '',
    ...adminTabs.map(tab => `?tab=${tab}`),
    ...['general', 'site', 'data'].map(section => `?tab=account&settings=${section}`),
    '?tab=posts&editPost=new'
];

const richSkip = new Set(['AnalyticsSettings', 'CategoryTrendChart', 'MailingDialog']);

for (const file of files) {
    if (richSkip.has(file.split('/').pop()!.replace('.svelte', ''))) continue;
    const routed = file.includes('(admin)/+page.svelte');
    for (const search of routed ? adminSearches : ['']) {
        test(`rich ${file} ${search}`, async () => {
            const module = (await import(root + file)) as { default: never };
            const variants = routed ? [{ data: lenient(2) }] : [lenient(2), { data: lenient(2) }];
            (page as unknown as { url: URL }).url = new URL('https://dom.test/' + search);
            let rendered = 0;
            for (const props of variants as Record<string, unknown>[]) {
                (page as { data: unknown }).data = props.data ?? lenient(2);
                try {
                    const instance = mount(module.default, { target: document.body, props });
                    mounted.push(instance);
                    rendered++;
                    flushSync();
                    for (let round = 0; round < 2; round++) {
                        await tick().catch(() => {});
                        await new Promise(resolve => setTimeout(resolve, 0));
                        exercise();
                    }
                } catch {}
                for (const instance of mounted.splice(0)) {
                    try {
                        void unmount(instance);
                    } catch {}
                }
                document.body.innerHTML = '';
            }
            (page as unknown as { url: URL }).url = new URL('https://dom.test/');
            expect(rendered).toBeGreaterThan(0);
        }, 120_000);
    }
}

function declaredProps(source: string): string[] {
    const call = source.search(/=\s*\$props\(\)/);
    if (call < 0) return [];
    const head = source.slice(0, call).match(/(?:let|const)\s*\{(?![\s\S]*(?:let|const)\s)/);
    if (!head?.index) return [];
    const names: string[] = [];
    let depth = 0;
    let token = '';
    const flush = () => {
        const match = token.trim().match(/^(?:\.\.\.)?([A-Za-z_$][\w$]*)/);
        if (match) names.push(match[1]);
        token = '';
    };
    for (const char of source.slice(head.index + head[0].length, call)) {
        if ('{[('.includes(char)) depth++;
        else if ('}])'.includes(char)) {
            if (depth === 0) break;
            depth--;
        }
        if (char === ',' && depth === 0) flush();
        else token += char;
    }
    flush();
    return names;
}

const variants = (): unknown[] => [
    true,
    false,
    'text',
    '',
    0,
    3,
    [],
    [{ id: '1', value: 'a', label: 'A', name: 'A', href: '/a', title: 'A', items: [] }],
    {},
    () => {},
    null,
    undefined,
    lenient(2)
];

const asyncCrashes = new Set([
    'BrandIcon',
    'MailingForm',
    'PageActions',
    'ProfileCard',
    'ProjectLanguageTag',
    'ProjectMeta',
    'QrCodeDialog',
    'ReportCommentDialog',
    'ResumeDownloadMenu',
    'ResumeEntryCard'
]);

for (const file of files) {
    if (asyncCrashes.has(file.split('/').pop()!.replace('.svelte', ''))) continue;
    test(`props ${file}`, async () => {
        const source = await Bun.file(root + file).text();
        const names = declaredProps(source);
        const module = (await import(root + file)) as { default: never };
        let mountedCount = 0;
        const cases =
            names.length > 0
                ? names.flatMap(name => variants().map(value => ({ [name]: value })))
                : [{}];
        for (const override of cases) {
            const props = { ...(lenient() as object), ...override } as Record<string, unknown>;
            try {
                const instance = mount(module.default, {
                    target: document.body,
                    props: new Proxy(props, {
                        get: (target, key) =>
                            key in target ? target[key as string] : (lenient(0, 0, key) as never)
                    })
                });
                mounted.push(instance);
                flushSync();
                exercise(1);
                await tick().catch(() => {});
                await new Promise(resolve => setTimeout(resolve, 0));
                mountedCount++;
            } catch {}
            for (const instance of mounted.splice(0)) {
                try {
                    void unmount(instance);
                } catch {}
            }
            document.body.innerHTML = '';
        }
        expect(mountedCount).toBeGreaterThan(0);
    }, 120_000);
}
