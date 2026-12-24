<!--
SPDX-FileCopyrightText: 2026 Farhan Kurnia Pratama

SPDX-License-Identifier: AGPL-3.0-only
-->

<script lang="ts">
    import ThemeHead from '@idstead/ui/components/ThemeHead.svelte';
    import '#lib/global.css';
    import { onMount } from 'svelte';
    import { installSubmitShortcut } from '@idstead/ui/utils/submitShortcut.ts';
    import { beforeNavigate, onNavigate } from '$app/navigation';
    import { mdrsSanitizerFailed } from '@mdrs/dom/sanitizer.ts';
    import { loadFullPageWithoutSanitizer } from '#app/sanitizerFallback.ts';
    import { page } from '$app/state';
    import * as publicEnv from '$app/env/public';
    import { apiUrl } from '#lib/apiConfig.ts';
    import { identityAssetUrl } from '#lib/siteIdentity.ts';
    import { registerWebMcpTools } from '#app/webMcp.ts';
    import ConsentBanner from '#app/components/ConsentBanner.svelte';
    import FeedbackButton from '#app/components/FeedbackButton.svelte';
    import { Toast, ScrollToTopButton } from '@idstead/ui';
    import ShortcutCatalogDialog from '@idstead/ui/components/ShortcutCatalogDialog.svelte';
    import { hiddenLegalPaths } from '#app/legalVisibility.ts';
    import { isLegalSlug } from '@idstead/domain/legal.ts';
    import ShortcutModeIndicator from '@idstead/ui/components/ShortcutModeIndicator.svelte';
    import SkipLink from '@idstead/ui/components/SkipLink.svelte';
    import SiteNav from '#app/components/SiteNav.svelte';
    import { platformStore } from '@idstead/ui/stores/platformStore.svelte.ts';

    import { themeStore } from '@idstead/ui/stores/themeStore.svelte.ts';
    import { a11yStore } from '@idstead/ui/stores/a11yStore.svelte.ts';
    import { codeBlockPrefsStore } from '@mdrs/dom/codeBlockPrefsStore.svelte.ts';
    import { scrollStore } from '@idstead/ui/stores/scrollStore.svelte.ts';
    import { readingModeStore } from '@idstead/ui/stores/readingModeStore.svelte.ts';
    import { refreshCodeBlockPrefs } from '@mdrs/dom/codeBlocks.ts';

    const { data, children } = $props();

    let name = $derived(data?.author?.name || '');
    let siteUrl = $derived((data?.author?.siteUrl || '').replace(/\/$/, ''));

    let feedTitle = $derived(
        name ?
            `${name}${siteUrl ? ` (${siteUrl}/blog)` : ''} — RSS Feed`
        :   `${siteUrl ? siteUrl.replace(/^https?:\/\//, '') + '/blog' : 'Blog'} — RSS Feed`
    );

    const isBlogPost = $derived(page.route.id === '/blog/[slug]');
    const isLegalPage = $derived(isLegalSlug(page.route.id?.slice(1) ?? ''));
    const isArticleLikePage = $derived(!page.error && (isBlogPost || isLegalPage));
    const isPageWithFeedback = $derived(!page.error && page.url.pathname !== '/feedback');

    onMount(() => {
        platformStore.detect();
        const cleanupTheme = themeStore.init();
        const cleanupA11y = a11yStore.init();
        const cleanupCodeBlockPrefs = codeBlockPrefsStore.init(refreshCodeBlockPrefs);
        const cleanupScroll = scrollStore.init();
        const cleanupSubmitShortcut = installSubmitShortcut();
        const cleanupWebMcp = registerWebMcpTools(path =>
            apiUrl(path, publicEnv.PUBLIC_API_BASE_URL)
        );
        return () => {
            cleanupTheme?.();
            cleanupA11y?.();
            cleanupCodeBlockPrefs?.();
            cleanupScroll?.();
            cleanupSubmitShortcut();
            cleanupWebMcp();
        };
    });

    $effect(() => {
        if (typeof document !== 'undefined') {
            if (readingModeStore.active) {
                document.documentElement.dataset.readingMode = 'true';
                document.documentElement.classList.add('reading-mode');
            } else {
                delete document.documentElement.dataset.readingMode;
                document.documentElement.classList.remove('reading-mode');
            }
        }
    });

    const BLOG_POST_ROUTE_ID = '/blog/[slug]';

    beforeNavigate(navigation =>
        loadFullPageWithoutSanitizer(navigation, mdrsSanitizerFailed())
    );

    onNavigate(navigation => {
        if (navigation.shallow || !document.startViewTransition || a11yStore.current.reduceMotion)
            return;

        const isBlogPostTransition =
            navigation.to?.route.id === BLOG_POST_ROUTE_ID
            || navigation.from?.route.id === BLOG_POST_ROUTE_ID;
        if (!isBlogPostTransition) return;

        return new Promise(resolve => {
            const root = document.documentElement;
            root.dataset.transitionType = 'drill';
            const transition = document.startViewTransition(async () => {
                resolve();
                await navigation.complete;
            });
            void transition.finished.finally(() => {
                delete root.dataset.transitionType;
            });
        });
    });
</script>

<svelte:head>
    {#if data?.author?.avatarVersion}
        <link
            rel="manifest"
            href="/site.webmanifest" />
        <link
            rel="icon"
            type="image/x-icon"
            href={identityAssetUrl('favicon.ico', data.author.avatarVersion)} />
        <link
            rel="icon"
            type="image/png"
            sizes="16x16"
            href={identityAssetUrl('favicon-16x16.png', data.author.avatarVersion)} />
        <link
            rel="icon"
            type="image/png"
            sizes="32x32"
            href={identityAssetUrl('favicon-32x32.png', data.author.avatarVersion)} />
        <link
            rel="apple-touch-icon"
            sizes="180x180"
            href={identityAssetUrl('apple-touch-icon.png', data.author.avatarVersion)} />
    {/if}
    <link
        rel="alternate"
        type="application/atom+xml"
        title={feedTitle}
        href="/atom.xml" />
    <link
        rel="describedby"
        type="text/markdown"
        title="LLM & AI Agent Directory"
        href="/llms.txt" />
    <link
        rel="describedby"
        type="text/markdown"
        title="Public API documentation"
        href={apiUrl('', publicEnv.PUBLIC_API_BASE_URL)} />
</svelte:head>

<ThemeHead settings={data.theme} />

<SkipLink />

{#if !readingModeStore.active}
    <SiteNav
        projects={data.projects}
        readingMode={isArticleLikePage} />
{/if}

{@render children()}

<ScrollToTopButton
    show={scrollStore.pastThreshold && !readingModeStore.active}
    class={isArticleLikePage ? 'lg:hidden' : ''} />
<FeedbackButton
    show={isPageWithFeedback && !readingModeStore.active}
    class={isArticleLikePage ? 'lg:hidden' : ''} />

{#if !page.error && page.data.cookieConsent}
    <ConsentBanner />
{/if}
<Toast />
<ShortcutCatalogDialog
    hiddenCommands={[...hiddenLegalPaths(), ...(page.data.cookieConsent ? [] : ['/cookies'])]} />
<ShortcutModeIndicator />
