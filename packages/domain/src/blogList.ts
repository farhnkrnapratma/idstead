// SPDX-FileCopyrightText: 2026 Farhan Kurnia Pratama
//
// SPDX-License-Identifier: AGPL-3.0-only

export const POST_SORT_FIELDS = ['date', 'views', 'comments', 'readingTime', 'title'] as const;
export type PostSortField = (typeof POST_SORT_FIELDS)[number];
export type SortDirection = 'asc' | 'desc';

export interface BlogListQuery {
    page: number;
    search: string;
    tags: string[];
    sort: { field: PostSortField; direction: SortDirection };
}

export const BLOG_PAGE_SIZE = 12;

const MAX_PAGE = 100_000;
const MAX_SEARCH = 200;
const MAX_TAGS = 10;
const MAX_TAG = 30;

export function parseListPage(params: URLSearchParams): number {
    const requested = Number.parseInt(params.get('page') ?? '', 10);
    return Number.isFinite(requested) ? Math.min(Math.max(requested, 1), MAX_PAGE) : 1;
}

export function parseListSearch(params: URLSearchParams): string {
    return (params.get('q') ?? '').trim().slice(0, MAX_SEARCH);
}

export function parseListTags(params: URLSearchParams): string[] {
    const tags = params
        .getAll('tag')
        .flatMap(value => value.split(','))
        .map(tag => tag.trim().slice(0, MAX_TAG))
        .filter(Boolean);
    return [...new Set(tags)].slice(0, MAX_TAGS);
}

export function parseListDirection(params: URLSearchParams): SortDirection {
    return params.get('dir') === 'asc' ? 'asc' : 'desc';
}

export function parseBlogListQuery(params: URLSearchParams): BlogListQuery {
    return {
        page: parseListPage(params),
        search: parseListSearch(params),
        tags: parseListTags(params),
        sort: {
            field: POST_SORT_FIELDS.find(field => field === params.get('sort')) ?? 'date',
            direction: parseListDirection(params)
        }
    };
}
