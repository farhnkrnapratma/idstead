// SPDX-FileCopyrightText: 2026 Farhan Kurnia Pratama
//
// SPDX-License-Identifier: AGPL-3.0-only

import { sequence } from '@sveltejs/kit/hooks';
import * as Sentry from '@sentry/sveltekit';
import { redirect } from '@sveltejs/kit';
import type { Handle, ServerInit } from '@sveltejs/kit/hooks';
import { writeFreezeHandle } from '#lib/server/writeFreeze.ts';
import { csrfHandle } from '#lib/server/csrf.ts';
import * as publicEnv from '$app/env/public';
import { dev } from '$app/env';
import { assetNames, serveIdentityAsset } from '#lib/server/profileAssets.ts';
import { publicResponse } from '#lib/server/publicResponse.ts';
import { privateRequestIntegrations } from '#lib/server/sentryPrivacy.ts';
import { htmlContentSecurityPolicy } from '#lib/server/csp.ts';
import { loadMdrs } from '#lib/server/mdrs.ts';
import { inlineScriptHashes } from '#lib/server/cspHashes.ts';
import { apiErrorEnvelope, needsApiEnvelope } from '#lib/server/apiEnvelope.ts';
import { checkRateLimit, clientIp } from '#lib/server/rateLimit.ts';
import { apiBaseUrl } from '#lib/apiConfig.ts';
import { discoveryLinks } from '#lib/server/discoveryLinks.ts';
import {
    htmlToMarkdown,
    markdownResponse,
    markdownSourcePath,
    negotiablePath,
    prefersMarkdown,
    varyOnAccept
} from '#lib/server/markdownNegotiation.ts';
import { pageDataCache } from '#lib/server/pageDataCache.ts';
import { analyticsHead, analyticsSources, siteAnalytics } from '#lib/server/analytics.ts';
import { publicRepositories } from '#lib/server/repositories.ts';
import { persistAcrossHmr } from '#lib/server/hmrCache.ts';

const sentryInitHandle = persistAcrossHmr<Handle>(import.meta.hot, 'sentryInitHandle', () =>
    Sentry.getClient()
        ? ({ event, resolve }) => resolve(event)
        : Sentry.initCloudflareSentryHandle({
              dsn: publicEnv.PUBLIC_SENTRY_DSN || '',
              enabled: !dev,
              environment: publicEnv.PUBLIC_SENTRY_ENVIRONMENT || import.meta.env.MODE,
              tracesSampleRate: dev ? 0 : 1.0,
              integrations: privateRequestIntegrations()
          })
);

function getCdnBaseUrl(): string {
    const base = (publicEnv.PUBLIC_CDN_BASE_URL ?? '').trim();
    return base.replace(/\/+$/, '');
}

const PUBLIC_API_EXPOSED_HEADERS =
    'ETag, Link, X-Request-ID, X-RateLimit-Limit, X-RateLimit-Remaining, X-RateLimit-Reset, Retry-After, X-Checksum-SHA256, Repr-Digest, Content-Disposition';

const markdownHandle: Handle = async ({ event, resolve }) => {
    const method = event.request.method;
    if (
        (method !== 'GET' && method !== 'HEAD') ||
        !negotiablePath(event.url.pathname) ||
        !prefersMarkdown(event.request.headers.get('accept'))
    )
        return varyOnAccept(await resolve(event));
    const source = markdownSourcePath(event.url.pathname);
    if (source) {
        const document = await event.fetch(source);
        if (document.ok) return markdownResponse(await document.text(), document, method);
    }
    const response = await resolve(event);
    if (!response.ok || !response.headers.get('content-type')?.includes('text/html'))
        return response;
    return markdownResponse(htmlToMarkdown(await response.text()), response, method);
};

export const handle: Handle = sequence(
    sentryInitHandle,
    Sentry.sentryHandle(),
    csrfHandle,
    markdownHandle,
    async ({ event, resolve }) => {
        const requestId = event.request.headers.get('x-request-id') || crypto.randomUUID();

        if (event.url.hostname.startsWith('www.')) {
            const apex = `${event.url.protocol}//${event.url.host.slice(4)}`;
            throw redirect(301, `${apex}${event.url.pathname}${event.url.search}`, {
                external: [apex]
            });
        }

        if (
            assetNames.includes(event.url.pathname.slice(1)) ||
            event.url.pathname === '/hero.png'
        ) {
            if (!['GET', 'HEAD'].includes(event.request.method))
                return new Response(null, { status: 405, headers: { Allow: 'GET, HEAD' } });
            try {
                return await serveIdentityAsset(event.request, event.url, event.platform);
            } catch (error) {
                Sentry.captureException(error);
                return new Response('Image storage unavailable.', {
                    status: 503,
                    headers: { 'Cache-Control': 'no-store' }
                });
            }
        }

        const isApiRequest =
            event.url.pathname.startsWith('/api/') || event.url.pathname === '/api';
        const isInternalApi =
            event.url.pathname === '/api/internal' ||
            event.url.pathname.startsWith('/api/internal/');
        const isArdRequest =
            event.url.pathname === '/api/ard' || event.url.pathname.startsWith('/api/ard/');
        const ardPath = event.url.pathname.replace(/\/$/, '');
        const isArdPostRequest = ardPath === '/api/ard/search' || ardPath === '/api/ard/explore';
        const publicAllow = isArdPostRequest ? 'POST, OPTIONS' : 'GET, HEAD, OPTIONS';

        if (isApiRequest && event.request.method === 'OPTIONS') {
            const origin = event.request.headers.get('origin');
            if (isInternalApi && origin && origin !== event.url.origin)
                return new Response(null, {
                    status: 403,
                    headers: { 'Cache-Control': 'no-store' }
                });
            return new Response(null, {
                status: 204,
                headers: {
                    ...(isInternalApi ? {} : { 'Access-Control-Allow-Origin': '*' }),
                    'Access-Control-Allow-Methods': isInternalApi
                        ? 'GET, HEAD, POST, OPTIONS'
                        : publicAllow,
                    'Access-Control-Allow-Headers': 'Content-Type, Authorization, If-None-Match',
                    'Access-Control-Max-Age': '86400',
                    'X-Request-ID': requestId
                }
            });
        }

        let rateLimitHeaders: Record<string, string> = {};

        if (isApiRequest) {
            const limit = await checkRateLimit(clientIp(event.request, event.getClientAddress));
            rateLimitHeaders = limit.headers;
            if (limit.limited)
                return new Response(
                    JSON.stringify(
                        isArdRequest
                            ? {
                                  errorCode: 'RATE_LIMIT_EXCEEDED',
                                  message: 'Rate limit exceeded. Please wait before retrying.'
                              }
                            : {
                                  error: {
                                      code: 'RATE_LIMITED',
                                      message: 'Rate limit exceeded. Please wait before retrying.'
                                  }
                              }
                    ),
                    {
                        status: 429,
                        headers: {
                            'Content-Type': 'application/json; charset=utf-8',
                            'Cache-Control': 'no-store',
                            'X-Request-ID': requestId,
                            ...(isInternalApi
                                ? {}
                                : {
                                      'Access-Control-Allow-Origin': '*',
                                      'Access-Control-Expose-Headers': PUBLIC_API_EXPOSED_HEADERS
                                  }),
                            ...limit.headers
                        }
                    }
                );
        }

        const analytics = isApiRequest
            ? null
            : await siteAnalytics(publicRepositories(event.fetch));
        const head = analytics ? analyticsHead(analytics.settings, event.url.hostname) : '';
        const analyticsHashes = await inlineScriptHashes(head);
        let response = await resolve(event, {
            transformPageChunk: ({ html }) => {
                const cdn = getCdnBaseUrl();
                const withAnalytics = html.replace('%idstead.analytics%', () => head);
                return cdn ? withAnalytics.replaceAll(`${cdn}//`, `${cdn}/`) : withAnalytics;
            }
        });
        const contentType = response.headers.get('content-type') ?? '';
        const preview =
            publicEnv.PUBLIC_SENTRY_ENVIRONMENT === 'preview' ||
            event.url.hostname.endsWith('.pages.dev') ||
            event.url.hostname.endsWith('.workers.dev');
        if (contentType.includes('text/html')) {
            response.headers.set(
                'Content-Security-Policy',
                htmlContentSecurityPolicy(
                    response,
                    {
                        sentryDsn: publicEnv.PUBLIC_SENTRY_DSN,
                        cdnBaseUrl: publicEnv.PUBLIC_CDN_BASE_URL,
                        apiBaseUrl: apiBaseUrl(publicEnv.PUBLIC_API_BASE_URL),
                        analytics: analytics ? analyticsSources(analytics.settings) : undefined,
                        dev
                    },
                    analyticsHashes
                )
            );
        }
        if (isInternalApi || preview) response.headers.set('X-Robots-Tag', 'noindex, nofollow');
        if (isInternalApi || response.status >= 400)
            response.headers.set('Cache-Control', 'no-store');
        if (isApiRequest && !isInternalApi) {
            response.headers.append('Vary', 'Accept');
            response.headers.set('Access-Control-Expose-Headers', PUBLIC_API_EXPOSED_HEADERS);
        }

        if (isApiRequest) {
            response.headers.set('X-Request-ID', requestId);
            if (!isInternalApi) response.headers.set('Access-Control-Allow-Origin', '*');
            for (const [key, value] of Object.entries(rateLimitHeaders))
                response.headers.set(key, value);
        }

        if (isApiRequest && needsApiEnvelope(response))
            return apiErrorEnvelope(response, {
                requestId,
                ard: isArdRequest,
                publicCors: !isInternalApi,
                allow: isInternalApi ? undefined : publicAllow,
                fallbackAllow: isInternalApi ? 'GET, HEAD, POST' : undefined,
                noindex: isInternalApi || preview,
                headers: rateLimitHeaders
            });

        if (contentType.includes('text/html')) {
            for (const link of discoveryLinks(publicEnv.PUBLIC_API_BASE_URL))
                response.headers.append('Link', link);
        }

        if (
            response.status === 200 &&
            ['GET', 'HEAD'].includes(event.request.method) &&
            ((isApiRequest && !isInternalApi) || event.url.pathname.startsWith('/.well-known/')) &&
            !response.headers.has('ETag') &&
            !contentType.includes('application/pdf') &&
            !contentType.includes('application/octet-stream')
        ) {
            const conditional = await publicResponse(
                event.request,
                await response.clone().text(),
                contentType,
                60
            );
            response.headers.set('ETag', conditional.headers.get('ETag')!);
            if (conditional.status === 304)
                response = new Response(null, { status: 304, headers: response.headers });
        }
        if (event.request.method === 'HEAD' && response.body)
            response = new Response(null, { status: response.status, headers: response.headers });
        return response;
    },
    pageDataCache,
    writeFreezeHandle
);

export const init: ServerInit = loadMdrs;

export const handleError = Sentry.handleErrorWithSentry();
