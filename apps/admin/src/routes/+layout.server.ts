// SPDX-FileCopyrightText: 2026 Farhan Kurnia Pratama
//
// SPDX-License-Identifier: AGPL-3.0-only

import type { LayoutServerLoad } from './$types';
import { publicRepositories } from '#lib/server/repositories.ts';
import { avatarSource } from '#lib/siteIdentity.ts';
import { siteTheme } from '#lib/server/siteTheme.ts';

export const load: LayoutServerLoad = async ({ fetch }) => {
    const repos = publicRepositories(fetch);
    const { author: authorRepository } = repos;
    const [profile, socialLinks, theme] = await Promise.all([
        authorRepository.profile().catch(() => null),
        authorRepository.socialLinks().catch(() => []),
        siteTheme(repos)
    ]);
    const author = profile ? { ...profile, socialLinks } : null;
    return { author: author ? { ...author, avatar: avatarSource(author) } : author, theme };
};
