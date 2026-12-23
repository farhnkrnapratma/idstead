// SPDX-FileCopyrightText: 2026 Farhan Kurnia Pratama
//
// SPDX-License-Identifier: AGPL-3.0-only

import { describe, expect, test } from 'bun:test';
import { parseBlogListQuery } from '../packages/domain/src/blogList.ts';

describe('parseBlogListQuery', () => {
    test('defaults to the first page, date sort and no filters', () => {
        expect(parseBlogListQuery(new URLSearchParams())).toEqual({
            page: 1,
            search: '',
            tags: [],
            sort: { field: 'date', direction: 'desc' }
        });
    });

    test('reads page, search, tags, sort and direction', () => {
        const query = parseBlogListQuery(
            new URLSearchParams(
                'page=3&q=%20patroli%20&tag=audit,akses&tag=audit&sort=views&dir=asc'
            )
        );
        expect(query).toEqual({
            page: 3,
            search: 'patroli',
            tags: ['audit', 'akses'],
            sort: { field: 'views', direction: 'asc' }
        });
    });

    test('falls back to defaults for invalid values', () => {
        expect(parseBlogListQuery(new URLSearchParams('page=abc&sort=bogus&dir=sideways'))).toEqual(
            { page: 1, search: '', tags: [], sort: { field: 'date', direction: 'desc' } }
        );
        expect(parseBlogListQuery(new URLSearchParams('page=-4')).page).toBe(1);
        expect(parseBlogListQuery(new URLSearchParams('page=999999999')).page).toBe(100_000);
    });

    test('bounds search length and the number of tags', () => {
        const long = 'a'.repeat(500);
        const tags = Array.from({ length: 15 }, (_, index) => `tag${index}`).join(',');
        const query = parseBlogListQuery(new URLSearchParams(`q=${long}&tag=${tags}`));
        expect(query.search).toHaveLength(200);
        expect(query.tags).toHaveLength(10);
        expect(
            parseBlogListQuery(new URLSearchParams(`tag=${'b'.repeat(80)}`)).tags[0]
        ).toHaveLength(30);
    });
});
