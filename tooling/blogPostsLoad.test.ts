// SPDX-FileCopyrightText: 2026 Farhan Kurnia Pratama
//
// SPDX-License-Identifier: AGPL-3.0-only

import { expect, mock, test } from 'bun:test';

const state = {
    posts: [] as Record<string, unknown>[],
    total: 0,
    tags: [] as string[],
    fail: false,
    requests: [] as Record<string, unknown>[]
};

mock.module('../packages/lib/src/server/repositories.ts', () => ({
    publicRepositories: () => ({
        blog: {
            listPublishedWithStats: async (options: Record<string, unknown>) => {
                if (state.fail) throw new Error('db');
                state.requests.push(options);
                return { posts: state.posts, total: state.total };
            },
            listPublishedTags: async () => state.tags,
            readMarkdown: async () => '# Hello\n\nA few words of body text.'
        }
    })
}));

const { loadPublishedPosts, loadPublishedPostPage } = await import(
    '../packages/lib/src/server/blogPosts.ts'
);
const { parseBlogListQuery } = await import('../packages/domain/src/blogList.ts');

const post = (overrides: Record<string, unknown> = {}) => ({
    id: 'p1',
    slug: 'hello',
    title: 'Hello &amp; welcome',
    excerpt: 'Intro',
    tags: ['svelte &amp; tests'],
    collaborators: [],
    created_at: '2026-01-02T00:00:00.000Z',
    updated_at: null,
    pinned: true,
    comment_count: 3,
    views_count: 9,
    banner_url: null,
    read_minutes: null,
    source: { postId: 'p1', storagePath: 'posts/p1.md' },
    ...overrides
});

test('maps published posts with decoded tags, read time and counts', async () => {
    state.posts = [post(), post({ id: 'p2', slug: 'quick', read_minutes: 2, tags: [] })];
    state.fail = false;
    const posts = await loadPublishedPosts(globalThis.fetch, { limit: 2, pinnedFirst: true });
    expect(posts).toHaveLength(2);
    expect(posts[0]).toMatchObject({
        id: 'p1',
        slug: 'hello',
        tags: ['svelte & tests'],
        comment_count: 3,
        views_count: 9
    });
    expect(posts[0].read_time).toBeDefined();
    expect(posts[1].read_time).toBeDefined();
});

test('returns nothing when the listing fails', async () => {
    state.fail = true;
    expect(await loadPublishedPosts(globalThis.fetch)).toEqual([]);
});

test('loads one page of posts with the filters, clamping a page past the end', async () => {
    state.posts = [post({ id: 'p3', slug: 'gamma', tags: ['x'], read_minutes: 1 })];
    state.total = 25;
    state.tags = ['svelte', 'x'];
    state.fail = false;
    state.requests = [];
    const query = parseBlogListQuery(
        new URLSearchParams('page=9&q=gamma&tag=x&sort=title&dir=asc')
    );
    const result = await loadPublishedPostPage(globalThis.fetch, query);
    expect(result).toMatchObject({ total: 25, page: 3, totalPages: 3, tags: ['svelte', 'x'] });
    expect(result.posts[0]).toMatchObject({ slug: 'gamma', tags: ['x'], read_time: '1 min read' });
    expect(state.requests.map(request => request.offset)).toEqual([96, 24]);
    expect(state.requests[0]).toMatchObject({
        limit: 12,
        search: 'gamma',
        tags: ['x'],
        sort: { field: 'title', direction: 'asc' },
        pinnedFirst: true
    });
});

test('returns an empty first page when the listing fails', async () => {
    state.fail = true;
    expect(
        await loadPublishedPostPage(globalThis.fetch, parseBlogListQuery(new URLSearchParams()))
    ).toEqual({ posts: [], total: 0, page: 1, totalPages: 1, tags: [] });
});
