// SPDX-FileCopyrightText: 2026 Farhan Kurnia Pratama
//
// SPDX-License-Identifier: AGPL-3.0-only

import type { LayoutServerLoad } from './$types';
import { publicRepositories } from '#lib/server/repositories.ts';
import { avatarSource } from '#lib/siteIdentity.ts';
import { fetchCachedProjects, withoutExcludedProjects } from '#lib/server/projectsCache.ts';
import { publishedLegalSlugs } from '@idstead/domain/legal.ts';
import { resendApiKey, senderAddress } from '#lib/server/subscribers.ts';
import { siteAnalytics } from '#lib/server/analytics.ts';
import { siteContentLicense, sourceCodeUrl } from '#lib/server/siteLicense.ts';
import { contentLicense as resolveContentLicense } from '@idstead/domain/contentLicense.ts';
import { siteTheme } from '#lib/server/siteTheme.ts';

export const load: LayoutServerLoad = async ({ fetch, platform, setHeaders }) => {
    const repos = publicRepositories(fetch);
    const { author: authorRepository, legal } = repos;
    const [profile, socialLinks, legalPages, analytics, siteLicense, sourceUrl, theme] =
        await Promise.all([
            authorRepository.profile().catch(() => null),
            authorRepository.socialLinks().catch(() => []),
            legal
                .pages()
                .then(publishedLegalSlugs)
                .catch(() => []),
            siteAnalytics(repos),
            siteContentLicense(repos),
            sourceCodeUrl(),
            siteTheme(repos)
        ]);
    const author = profile ? { ...profile, socialLinks } : null;

    const [projects, repoRules] = await Promise.all([
        fetchCachedProjects(fetch, platform),
        authorRepository.projectRepoRules().catch(() => ({ excluded: [], pinned: [] }))
    ]);

    try {
        setHeaders({ 'cache-control': 'public, max-age=0, s-maxage=60, must-revalidate' });
    } catch {}
    return {
        author: author ? { ...author, avatar: avatarSource(author) } : author,
        projects: withoutExcludedProjects(projects, repoRules.excluded),
        pinnedRepoNames: repoRules.pinned,
        legalPages,
        newsletterEnabled: Boolean(resendApiKey(platform) && senderAddress(platform)),
        cookieConsent: analytics.consent,
        contentLicense: resolveContentLicense(siteLicense.license),
        sourceUrl,
        theme
    };
};
