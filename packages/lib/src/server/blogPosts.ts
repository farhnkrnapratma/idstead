// SPDX-FileCopyrightText: 2026 Farhan Kurnia Pratama
//
// SPDX-License-Identifier: AGPL-3.0-only

import type {
    BlogRepository,
    PostListOptions,
    PublishedPost,
    PublishedPostWithStats
} from '@idstead/data';
import { publicPostFields, type PublicPostFields } from '@idstead/domain/blog.ts';
import { BLOG_PAGE_SIZE, type BlogListQuery } from '@idstead/domain/blogList.ts';
import { formatReadTime } from '@idstead/domain/formatters.ts';
import { estimateReadTime } from '@idstead/domain/readTime.ts';
import { decodeHtmlEntities } from '@idstead/domain/entities.ts';
import { publicRepositories } from './repositories';

export interface BlogPost extends PublicPostFields {
    read_time?: string;
    comment_count?: number;
    views_count?: number;
    banner_url?: string | null;
}

const FALLBACK_READ_TIME = '1 min read';

export async function postReadTime(
    blog: BlogRepository,
    post: PublishedPost,
    timeoutMs = 3000
): Promise<string> {
    if (post.read_minutes) return formatReadTime(post.read_minutes);
    const markdown = await blog.readMarkdown(post.source, { timeoutMs });
    return markdown === null ? FALLBACK_READ_TIME : estimateReadTime(markdown);
}

export async function loadPublishedPosts(
    fetchFn: typeof fetch,
    options: Pick<PostListOptions, 'limit' | 'pinnedFirst'> = {}
): Promise<BlogPost[]> {
    const { blog } = publicRepositories(fetchFn);
    try {
        const { posts } = await blog.listPublishedWithStats(options);
        return await Promise.all(
            posts.map(async post => {
                const fields = publicPostFields(post);
                return {
                    ...fields,
                    tags: fields.tags.map(decodeHtmlEntities),
                    read_time: await postReadTime(blog, post),
                    comment_count: post.comment_count,
                    views_count: post.views_count,
                    banner_url: post.banner_url
                } satisfies BlogPost;
            })
        );
    } catch (err) {
        console.error(err);
        return [];
    }
}

export async function loadPublishedPostPage(fetchFn: typeof fetch, query: BlogListQuery) {
    const { blog } = publicRepositories(fetchFn);
    const listPage = (page: number) =>
        blog.listPublishedWithStats({
            limit: BLOG_PAGE_SIZE,
            offset: (page - 1) * BLOG_PAGE_SIZE,
            search: query.search,
            tags: query.tags,
            sort: query.sort,
            pinnedFirst: true
        });
    try {
        const [tags, first] = await Promise.all([blog.listPublishedTags(), listPage(query.page)]);
        const totalPages = Math.max(1, Math.ceil(first.total / BLOG_PAGE_SIZE));
        const page = Math.min(query.page, totalPages);
        const { posts } = page === query.page ? first : await listPage(page);
        return {
            posts: await Promise.all(posts.map(post => blogCard(blog, post))),
            total: first.total,
            page,
            totalPages,
            tags
        };
    } catch (err) {
        console.error(err);
        return { posts: [], total: 0, page: 1, totalPages: 1, tags: [] };
    }
}

async function blogCard(blog: BlogRepository, post: PublishedPostWithStats): Promise<BlogPost> {
    return {
        ...publicPostFields(post),
        read_time: await postReadTime(blog, post),
        comment_count: post.comment_count,
        views_count: post.views_count,
        banner_url: post.banner_url
    };
}
