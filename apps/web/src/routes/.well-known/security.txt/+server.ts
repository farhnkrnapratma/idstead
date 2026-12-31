// SPDX-FileCopyrightText: 2026 Farhan Kurnia Pratama
//
// SPDX-License-Identifier: AGPL-3.0-only

import type { RequestHandler } from './$types';
import { error } from '@sveltejs/kit';
import { securityTxt } from '@idstead/domain/securityTxt.ts';
import { publicResponse, readSite } from '#lib/server/publicMetadata.ts';
import { publicRepositories } from '#lib/server/repositories.ts';

export const GET: RequestHandler = async ({ request, fetch, platform }) => {
    const repositories = publicRepositories(fetch);
    const [{ siteUrl, profile }, key, policy] = await Promise.all([
        readSite(platform),
        repositories.author.activeOpenPgpKey().catch(() => null),
        repositories.legal.page('security').catch(() => null)
    ]);
    if (!profile?.email) error(404, 'No security contact is published.');
    const body = securityTxt({
        siteUrl,
        email: profile.email,
        encryption: Boolean(key),
        policy: Boolean(policy?.content?.trim()),
        now: new Date()
    });
    const response = await publicResponse(request, body, 'text/plain; charset=utf-8', 300);
    response.headers.set('Access-Control-Allow-Origin', '*');
    return response;
};
