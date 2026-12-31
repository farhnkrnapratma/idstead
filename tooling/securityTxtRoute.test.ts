// SPDX-FileCopyrightText: 2026 Farhan Kurnia Pratama
//
// SPDX-License-Identifier: AGPL-3.0-only

import { beforeEach, describe, expect, mock, test } from 'bun:test';

const state = {
    email: null as string | null,
    key: null as { armored: string } | null,
    policy: null as { content: string } | null,
    failKey: false
};
mock.module('../packages/lib/src/server/repositories.ts', () => ({
    publicRepositories: () => ({
        author: {
            profile: async () =>
                state.email ? { siteUrl: 'https://example.com', email: state.email } : null,
            activeOpenPgpKey: async () => {
                if (state.failKey) throw new Error('down');
                return state.key;
            }
        },
        legal: { page: async () => state.policy }
    })
}));

const route = (await import('../apps/web/src/routes/.well-known/security.txt/+server.ts')) as {
    GET: (event: unknown) => Promise<Response>;
};

const event = (headers: Record<string, string> = {}) => ({
    request: new Request('https://example.com/.well-known/security.txt', { headers }),
    fetch,
    platform: { env: { PUBLIC_SITE_URL: 'https://example.com' } }
});

beforeEach(() => {
    state.email = null;
    state.key = null;
    state.policy = null;
    state.failKey = false;
});

describe('security.txt route', () => {
    test('is not found without a published contact address', async () => {
        await expect(route.GET(event())).rejects.toMatchObject({ status: 404 });
    });

    test('serves the contact, key and policy as plain text', async () => {
        state.email = 'author@example.com';
        state.key = { armored: 'key' };
        state.policy = { content: 'Report issues by email.' };
        const response = await route.GET(event());
        expect(response.status).toBe(200);
        expect(response.headers.get('content-type')).toBe('text/plain; charset=utf-8');
        expect(response.headers.get('access-control-allow-origin')).toBe('*');
        expect(response.headers.get('cache-control')).toContain('s-maxage=300');
        const body = await response.text();
        expect(body).toContain('Contact: mailto:author@example.com\n');
        expect(body).toContain('Encryption: https://example.com/pgp.asc\n');
        expect(body).toContain('Policy: https://example.com/security\n');
        expect(body).toContain('Canonical: https://example.com/.well-known/security.txt\n');
        const expires = new Date(body.match(/^Expires: (.+)$/m)?.[1] ?? '').getTime();
        expect(expires).toBeGreaterThan(Date.now());
        expect(expires - Date.now()).toBeLessThan(365 * 86_400_000);
    });

    test('drops the key and policy when they are missing, empty or unavailable', async () => {
        state.email = 'author@example.com';
        state.failKey = true;
        state.policy = { content: '   ' };
        const body = await (await route.GET(event())).text();
        expect(body).not.toContain('Encryption:');
        expect(body).not.toContain('Policy:');
    });

    test('answers a matching ETag with 304', async () => {
        state.email = 'author@example.com';
        const etag = (await route.GET(event())).headers.get('etag') ?? '';
        expect((await route.GET(event({ 'if-none-match': etag }))).status).toBe(304);
    });
});
