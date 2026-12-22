// SPDX-FileCopyrightText: 2026 Farhan Kurnia Pratama
//
// SPDX-License-Identifier: AGPL-3.0-only

import {
    parseListDirection,
    parseListPage,
    parseListSearch,
    parseListTags,
    type SortDirection
} from './blogList.ts';

export const ADMIN_POST_SORT_FIELDS = ['date', 'title', 'status', 'views', 'comments'] as const;
export type AdminPostSortField = (typeof ADMIN_POST_SORT_FIELDS)[number];
export const ADMIN_POST_STATUSES = ['all', 'published', 'draft'] as const;
export type AdminPostStatus = (typeof ADMIN_POST_STATUSES)[number];
export const ADMIN_POST_PAGE_SIZE = 4;

export interface AdminPostListQuery {
    page: number;
    search: string;
    status: AdminPostStatus;
    tags: string[];
    sort: { field: AdminPostSortField; direction: SortDirection };
}

export function parseAdminPostQuery(params: URLSearchParams): AdminPostListQuery {
    const status = params.get('status');
    return {
        page: parseListPage(params),
        search: parseListSearch(params),
        status: ADMIN_POST_STATUSES.find(value => value === status) ?? 'all',
        tags: parseListTags(params),
        sort: {
            field: ADMIN_POST_SORT_FIELDS.find(field => field === params.get('sort')) ?? 'date',
            direction: parseListDirection(params)
        }
    };
}
