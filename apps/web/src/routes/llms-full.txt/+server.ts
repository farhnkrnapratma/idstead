// SPDX-FileCopyrightText: 2026 Farhan Kurnia Pratama
//
// SPDX-License-Identifier: AGPL-3.0-only

import { error } from '@sveltejs/kit';
import type { RequestHandler } from './$types';
import { markdownText, publicResponse, readSite } from '#lib/server/publicMetadata.ts';
import { publishedPostsMarkdown } from '#lib/server/rawDocuments.ts';

export const GET: RequestHandler = async ({ request, platform, fetch }) => {
    const { siteUrl, profile: author } = await readSite(platform);
    const host = markdownText(new URL(siteUrl).hostname);
    if (!author)
        return publicResponse(
            request,
            `# ${host}\n\n> This site is being set up. Check back soon.\n`,
            'text/markdown; charset=utf-8',
            300
        );
    let posts: string[];
    try {
        posts = await publishedPostsMarkdown(fetch, siteUrl);
    } catch {
        error(503, 'Published content is temporarily unavailable.');
    }
    const header = `# ${markdownText(author.name)} — ${markdownText(author.headline)}

> ${markdownText(author.bio)}

The full text of every published post on ${host}. [llms.txt](${siteUrl}/llms.txt) lists the profile, APIs and feeds.
`;
    const body = posts.length ? posts.join('\n\n---\n\n') : '*No published posts available.*';
    return publicResponse(
        request,
        `${header}\n---\n\n${body}\n`,
        'text/markdown; charset=utf-8',
        300
    );
};
