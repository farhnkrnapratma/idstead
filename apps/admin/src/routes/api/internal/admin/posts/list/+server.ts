// SPDX-FileCopyrightText: 2026 Farhan Kurnia Pratama
//
// SPDX-License-Identifier: AGPL-3.0-only

import type { RequestHandler } from './$types';
import { adminServices } from '#lib/server/adminRequest.ts';
import { apiError } from '#lib/server/apiError.ts';
import { ADMIN_POST_PAGE_SIZE, parseAdminPostQuery } from '@idstead/domain/adminPostList.ts';

export const GET: RequestHandler = async ({ request, url, platform }) => {
    const admin = await adminServices(request, url, platform, {
        code: 'BLOG_POSTS_UNAVAILABLE',
        message: 'Post storage is not configured.'
    });
    if (admin.response) return admin.response;
    const { service } = admin;
    try {
        const query = parseAdminPostQuery(url.searchParams);
        const result = await service.adminPosts.posts.list(query);
        return Response.json(
            {
                ...result,
                page: query.page,
                pageSize: ADMIN_POST_PAGE_SIZE,
                totalPages: Math.max(1, Math.ceil(result.total / ADMIN_POST_PAGE_SIZE))
            },
            { headers: { 'Cache-Control': 'no-store' } }
        );
    } catch (error) {
        console.error('Admin post list failed:', error);
        return apiError(503, 'BLOG_POSTS_UNAVAILABLE', 'Posts could not be loaded.');
    }
};
