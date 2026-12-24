// SPDX-FileCopyrightText: 2026 Farhan Kurnia Pratama
//
// SPDX-License-Identifier: AGPL-3.0-only

import type { RenderOptions } from '@mdrs/core/lazy';

export function siteRenderOptions(siteUrl: string | null | undefined): RenderOptions {
    let url: URL;
    try {
        url = new URL(siteUrl ?? '');
    } catch {
        return { diagrams: 'placeholder' };
    }
    const host = url.hostname.replace(/^www\./, '');
    return {
        diagrams: 'placeholder',
        internalOrigins: [`${url.protocol}//${host}`, `${url.protocol}//www.${host}`]
    };
}
