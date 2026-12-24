// SPDX-FileCopyrightText: 2026 Farhan Kurnia Pratama
//
// SPDX-License-Identifier: AGPL-3.0-only

import { publicRepositories } from './repositories';
import { fetchJson } from './mdrsFetch';
import { getLegalPage } from '#lib/server/legalPages.ts';
import { isValidPostSlug } from '@idstead/domain/slug.ts';
import { markdownToPlainText, resolveDefinesWithFetcher } from '@mdrs/core/lazy';
import { siteContentLicense } from './siteLicense';
import {
    bannerCreditNotice,
    licenseNotice,
    resolvePostLicense
} from '@idstead/domain/contentLicense.ts';

export type DocumentFormat = 'md' | 'txt';

function documentResponse(body: string, format: DocumentFormat) {
    return new Response(body, {
        headers: {
            'Content-Type':
                format === 'md' ? 'text/markdown; charset=utf-8' : 'text/plain; charset=utf-8',
            'Cache-Control': 'public, max-age=300, s-maxage=3600',
            'X-Robots-Tag': 'noindex'
        }
    });
}

function notFound() {
    return new Response('Not found', {
        status: 404,
        headers: { 'Content-Type': 'text/plain; charset=utf-8', 'Cache-Control': 'no-store' }
    });
}

type Repositories = ReturnType<typeof publicRepositories>;
type PublishedPost = NonNullable<Awaited<ReturnType<Repositories['blog']['getPublishedBySlug']>>>;
type SiteLicense = Awaited<ReturnType<typeof siteContentLicense>>;

async function postDocument(
    repositories: Repositories,
    post: PublishedPost,
    siteLicense: SiteLicense
) {
    const markdown = (await repositories.blog.readMarkdown(post.source)) ?? '';
    const body = markdown
        ? await resolveDefinesWithFetcher(markdown, fetchJson)
        : post.excerpt || '';
    const notice = [
        licenseNotice(resolvePostLicense(post.content_license, siteLicense)),
        post.banner_url ? bannerCreditNotice(post.banner_credit) : null
    ]
        .filter(Boolean)
        .join('\n\n');
    return { body, notice };
}

export async function blogDocument(slug: string, format: DocumentFormat, fetchFn: typeof fetch) {
    if (!isValidPostSlug(slug)) return notFound();
    const repositories = publicRepositories(fetchFn);
    const post = await repositories.blog.getPublishedBySlug(slug).catch(() => null);
    if (!post) return notFound();
    const { body, notice } = await postDocument(
        repositories,
        post,
        await siteContentLicense(repositories)
    );

    if (format === 'txt')
        return documentResponse(
            `${post.title}\n\n${post.excerpt ? `${post.excerpt}\n\n` : ''}${markdownToPlainText(body)}\n\n${notice}`,
            'txt'
        );
    return documentResponse(`# ${post.title}\n\n${body}\n\n---\n\n${notice}`, 'md');
}

export async function publishedPostsMarkdown(fetchFn: typeof fetch, siteUrl: string) {
    const repositories = publicRepositories(fetchFn);
    const siteLicense = await siteContentLicense(repositories);
    const sections: string[] = [];
    for (let offset = 0; ; offset += 500) {
        const page = await repositories.blog.listPublished({ limit: 500, offset });
        for (const post of page.posts) {
            const { body, notice } = await postDocument(repositories, post, siteLicense);
            const url = `${siteUrl}/blog/${encodeURIComponent(post.slug)}`;
            const date = post.created_at.split('T')[0];
            sections.push(
                `# ${post.title}\n\nURL: ${url}\nPublished: ${date}\n\n${body}\n\n${notice}`
            );
        }
        if (page.posts.length < 500) break;
    }
    return sections;
}

export async function legalDocument(slug: string, format: DocumentFormat) {
    const page = await getLegalPage(slug);
    if (!page.content) return notFound();
    const content = await resolveDefinesWithFetcher(page.content, fetchJson);
    if (format === 'txt') {
        const text = markdownToPlainText(content);
        return documentResponse(page.title ? `${page.title}\n\n${text}` : text, 'txt');
    }
    return documentResponse(content, 'md');
}
