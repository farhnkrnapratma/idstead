// SPDX-FileCopyrightText: 2026 Farhan Kurnia Pratama
//
// SPDX-License-Identifier: AGPL-3.0-only

import { afterEach, beforeEach, expect, mock, test } from 'bun:test';
import { flushSync, mount, tick, unmount } from 'svelte';
import { page } from '$app/state';

mock.module('$app/env/public', () => ({ PUBLIC_API_BASE_URL: 'https://api.example.com' }));

const { default: BlogIndexPage } = (await import(
    '../apps/web/src/routes/(site)/blog/+page.svelte'
)) as { default: never };

const realFetch = globalThis.fetch;
const mounted: object[] = [];

const settle = async () => {
    for (let round = 0; round < 4; round++) {
        await tick();
        await new Promise(resolve => setTimeout(resolve, 0));
        flushSync();
    }
};

const posts = [
    {
        id: 'post-1',
        slug: 'alpha',
        title: 'Alpha notes',
        excerpt: 'About alpha',
        created_at: '2026-03-01T10:00:00.000Z',
        updated_at: null,
        read_time: '3 min read',
        comment_count: 4,
        views_count: 20,
        tags: ['svelte', 'tests'],
        pinned: true,
        banner_url: null
    },
    {
        id: 'post-2',
        slug: 'beta',
        title: 'Beta &amp; gamma',
        excerpt: null,
        created_at: '2025-06-01T10:00:00.000Z',
        updated_at: '2025-07-01T10:00:00.000Z',
        read_time: '8 min read',
        comment_count: 0,
        views_count: 1,
        tags: ['rust'],
        pinned: false,
        banner_url: null
    }
];

const listing = (overrides: Record<string, unknown> = {}) => ({
    posts,
    total: 2,
    page: 1,
    totalPages: 1,
    tags: ['rust', 'svelte', 'tests'],
    query: { page: 1, search: '', tags: [], sort: { field: 'date', direction: 'desc' } },
    ...overrides
});

beforeEach(() => {
    (page as unknown as { url: URL }).url = new URL('https://example.com/blog');
    (page as { data: unknown }).data = {
        author: { name: 'Ada', username: 'ada', siteUrl: 'https://example.com', avatar: '' }
    };
    globalThis.fetch = (async () => Response.json({})) as unknown as typeof fetch;
});

afterEach(() => {
    globalThis.fetch = realFetch;
    for (const instance of mounted.splice(0)) {
        try {
            void unmount(instance);
        } catch {}
    }
    document.body.innerHTML = '';
});

test('lists the server-paged posts and their count', async () => {
    mounted.push(
        mount(BlogIndexPage, { target: document.body, props: { data: listing() } as never })
    );
    await settle();
    expect(document.body.textContent).toContain('Alpha notes');
    expect(document.body.textContent).toContain('Showing 2 of 2 articles');
    expect(document.querySelector('nav[aria-label="Pagination"]')).toBeNull();
});

test('shows the pagination and the filter state of a later page', async () => {
    mounted.push(
        mount(BlogIndexPage, {
            target: document.body,
            props: {
                data: listing({
                    total: 30,
                    page: 2,
                    totalPages: 3,
                    query: {
                        page: 2,
                        search: 'alpha',
                        tags: ['svelte'],
                        sort: { field: 'views', direction: 'asc' }
                    }
                })
            } as never
        })
    );
    await settle();
    expect(document.body.textContent).toContain('Showing 2 of 30 articles');
    expect(document.querySelector<HTMLInputElement>('input[type="search"]')?.value).toBe('alpha');
    expect(document.querySelector('button[aria-label="Go to page 3"]')).not.toBeNull();
    for (const button of [...document.querySelectorAll<HTMLButtonElement>('button')]) {
        button.click();
        flushSync();
    }
    await settle();
    expect(document.body.textContent).toContain('Alpha notes');
}, 60000);

test('explains an empty site and an empty filter result differently', async () => {
    mounted.push(
        mount(BlogIndexPage, {
            target: document.body,
            props: { data: listing({ posts: [], total: 0 }) } as never
        })
    );
    await settle();
    expect(document.body.textContent).toContain('No posts yet');
    unmount(mounted.pop() as never);
    document.body.innerHTML = '';
    mounted.push(
        mount(BlogIndexPage, {
            target: document.body,
            props: {
                data: listing({
                    posts: [],
                    total: 0,
                    query: {
                        page: 1,
                        search: 'zzz',
                        tags: [],
                        sort: { field: 'date', direction: 'desc' }
                    }
                })
            } as never
        })
    );
    await settle();
    expect(document.body.textContent).toContain('No articles match these filters');
}, 60000);
