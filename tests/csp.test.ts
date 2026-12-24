// SPDX-FileCopyrightText: 2026 Farhan Kurnia Pratama
//
// SPDX-License-Identifier: AGPL-3.0-only

import { describe, expect, test } from 'bun:test';
import { buildContentSecurityPolicy } from '../packages/lib/src/server/csp';

const policy = buildContentSecurityPolicy({
    sentryDsn: 'https://key@o1.ingest.de.sentry.io/42',
    cdnBaseUrl: 'https://cdn.example.test/',
    apiBaseUrl: 'https://api.example.test/v1'
});

function directive(name: string) {
    const entry = policy.split('; ').find(part => part.startsWith(`${name} `));
    return entry ? entry.slice(name.length + 1).split(' ') : [];
}

describe('content security policy', () => {
    test('every source is a valid, separated token', () => {
        for (const part of policy.split('; ')) {
            for (const source of part.split(' ').slice(1)) {
                expect(source).toMatch(
                    /^(?:'[a-z-]+'|'sha256-[A-Za-z0-9+/]+={0,2}'|data:|blob:|https:\/\/[\w*.-]+(?::\d+)?|wss:\/\/[\w*.-]+|ws:\/\/localhost:\*|http:\/\/localhost:\*)$/
                );
            }
        }
    });

    test('pages may call the public API host', () => {
        expect(directive('connect-src')).toContain('https://api.example.test');
    });

    test('markdown embeds are allowed to frame youtube and codepen', () => {
        expect(directive('frame-src')).toContain('https://www.youtube.com');
        expect(directive('frame-src')).toContain('https://codepen.io');
    });

    test('no analytics host is allowed without an analytics provider', () => {
        expect(policy).not.toContain('google');
        expect(policy).not.toContain('cloudflareinsights');
    });

    test('the active analytics provider adds only its own hosts', () => {
        const withAnalytics = buildContentSecurityPolicy({
            analytics: {
                script: ['https://cloud.umami.is'],
                connect: ['https://cloud.umami.is'],
                img: []
            }
        });
        const part = (name: string) =>
            withAnalytics
                .split('; ')
                .find(entry => entry.startsWith(`${name} `))
                ?.split(' ')
                .slice(1) ?? [];
        expect(part('script-src')).toContain('https://cloud.umami.is');
        expect(part('connect-src')).toContain('https://cloud.umami.is');
        expect(part('img-src')).not.toContain('https://cloud.umami.is');
    });

    test('sentry and cdn origins come from the env', () => {
        expect(directive('connect-src')).toContain('https://o1.ingest.de.sentry.io');
        expect(directive('img-src')).toContain('https://cdn.example.test');
        expect(directive('media-src')).toContain('https://cdn.example.test');
    });

    test('images and media are not opened to arbitrary https hosts', () => {
        expect(directive('img-src')).not.toContain('https:');
        expect(directive('media-src')).not.toContain('https:');
        expect(directive('default-src')).toEqual(["'self'"]);
    });

    test('dangerous capabilities stay closed', () => {
        expect(policy).not.toContain("'unsafe-eval'");
        expect(directive('object-src')).toEqual(["'none'"]);
        expect(directive('frame-ancestors')).toEqual(["'none'"]);
        expect(directive('base-uri')).toEqual(["'self'"]);
    });

    test('missing env values are skipped instead of producing broken tokens', () => {
        const bare = buildContentSecurityPolicy();
        expect(bare).not.toContain('undefined');
        expect(bare).not.toContain('wss://');
        expect(bare).not.toMatch(/\s{2,}/);
    });

    test('scripts run only from self, listed hosts and hashes, never inline', () => {
        expect(directive('script-src')).not.toContain("'unsafe-inline'");
        expect(directive('script-src')).toContain("'self'");
        const hashed = buildContentSecurityPolicy({ scriptHashes: ["'sha256-abc='"] });
        expect(hashed).toContain(
            "script-src 'self' 'wasm-unsafe-eval' https://challenges.cloudflare.com https://api.dashboard.instatus.com 'unsafe-hashes' 'sha256-7dQwUgLau1NFCCGjfn9FsYptB6ZtWxJin6VohGIu20I=' 'sha256-abc='"
        );
    });

    test('scripts may compile WebAssembly for the MDRS engine but never eval', () => {
        expect(directive('script-src')).toContain("'wasm-unsafe-eval'");
        expect(directive('script-src')).not.toContain("'unsafe-eval'");
    });

    test("allows only Svelte's image event replay handler by hash", () => {
        const digest = new Bun.CryptoHasher('sha256').update('this.__e=event').digest('base64');
        expect(directive('script-src')).toEqual(
            expect.arrayContaining(["'unsafe-hashes'", `'sha256-${digest}'`])
        );
    });

    test('styles keep inline allowance for component styles', () => {
        expect(directive('style-src')).toContain("'unsafe-inline'");
    });

    test('dev adds the local websocket for hot reload', () => {
        expect(buildContentSecurityPolicy({ dev: true })).toContain('ws://localhost:*');
        expect(policy).not.toContain('localhost');
    });
});
