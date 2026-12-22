// SPDX-FileCopyrightText: 2026 Farhan Kurnia Pratama
//
// SPDX-License-Identifier: AGPL-3.0-only

import type { PageServerLoad } from './$types';
import { parseBlogListQuery } from '@idstead/domain/blogList.ts';
import { loadPublishedPostPage } from '#lib/server/blogPosts.ts';

export const load: PageServerLoad = async ({ fetch, url }) => {
    const query = parseBlogListQuery(url.searchParams);
    return { query, ...(await loadPublishedPostPage(fetch, query)) };
};
