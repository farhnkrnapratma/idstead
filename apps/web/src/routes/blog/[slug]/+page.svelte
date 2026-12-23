<!--
SPDX-FileCopyrightText: 2026 Farhan Kurnia Pratama

SPDX-License-Identifier: AGPL-3.0-only
-->

<script lang="ts">
    import { scrollStore } from '@idstead/ui/stores/scrollStore.svelte.ts';
    import Avatar from '@idstead/ui/components/Avatar.svelte';
    import { COMMENTS_PAGE_SIZE, commentAuthorName } from '#lib/commentAuthor.ts';
    import { createFeedbackClient } from '#app/feedbackClient.svelte.ts';
    import { shortcut } from '@idstead/ui/utils/shortcut.svelte.ts';
    import { buttonKey } from '@idstead/ui/shortcuts.ts';
    import { focusScope } from '@idstead/ui/utils/focusScope.ts';
    import { FieldValidation, requiredText } from '@idstead/domain/fieldValidation.ts';
    import { onMount, onDestroy, tick, untrack } from 'svelte';
    import type { Attachment } from 'svelte/attachments';
    import { fade } from 'svelte/transition';
    import { MessageCircle } from '@lucide/svelte';
    import type { PageProps } from './$types';
    import type { BlogComment } from './+page.server';
    import hljs from 'highlight.js';
    import { isNameReserved, extractAuthorNameTokens } from '@idstead/domain/nameValidator.ts';
    import { enhanceMarkdownContent } from '@mdrs/dom/enhance.ts';
    import { enhanceHeadingAnchors, resolveMdrsHash } from '@mdrs/dom/headingAnchors.ts';
    import {
        clearArticleHash,
        normalizeArticleHashOnEnter,
        showArticleFragment
    } from '#app/article/articleHash.ts';
    import { mountHeadingActions } from '#app/article/headingActions.ts';
    import { refreshCodeBlockPrefs } from '@mdrs/dom/codeBlocks.ts';
    import MdrsHtml from '@mdrs/dom/MdrsHtml.svelte';
    import { elementRef } from '@idstead/ui/utils/elementRef.ts';
    import { themeStore } from '@idstead/ui/stores/themeStore.svelte.ts';
    import { highlightAfterScroll } from '@idstead/ui/utils/scroll.ts';
    import 'katex/dist/katex.min.css';
    import {
        turnstileWidget,
        executeTurnstile,
        resetTurnstile,
        turnstileSiteKey
    } from '#lib/utils/turnstile.ts';
    import {
        Button,
        EmptyState,
        StatusBanner,
        FormField,
        Input,
        Textarea,
        PageMain,
        RelativeTime,
        toastStore,
        Dialog,
        readingModeStore,
        ScrollToTopButton,
        ReadingModeExitButton
    } from '@idstead/ui';
    import { CommentThread, ArticleMeta } from '#lib/index.ts';
    import JsonLd from '#app/components/JsonLd.svelte';
    import ContentCard from '#app/components/ContentCard.svelte';
    import { postCard, postCardMeta } from '#app/contentCards.ts';
    import FooterSection from '#app/layout/FooterSection.svelte';
    import TableOfContents from '#app/components/TableOfContents.svelte';
    import PageActions from '#app/components/PageActions.svelte';
    import ReportCommentDialog from '#app/components/ReportCommentDialog.svelte';
    import ArticleHeader from '#app/article/ArticleHeader.svelte';
    import ShareDialog from '#app/components/ShareDialog.svelte';
    import QrCodeDialog from '#app/components/QrCodeDialog.svelte';
    import HelpfulBlock from '#app/article/HelpfulBlock.svelte';
    import ArticleLicense from '#app/article/ArticleLicense.svelte';
    import SubscribeForm from '#app/components/SubscribeForm.svelte';
    import { newsletterSignupVisible } from '@idstead/domain/newsletter.ts';
    import ConsentNotice from '#app/components/ConsentNotice.svelte';
    import FeedbackButton from '#app/components/FeedbackButton.svelte';
    import { formatReadTime } from '@idstead/domain';
    import { afterNavigate } from '$app/navigation';
    import { page, navigating } from '$app/state';
    import { codeBlockPrefsStore } from '@mdrs/dom/codeBlockPrefsStore.svelte.ts';

    let { data }: PageProps = $props();
    const post = $derived(data.post);
    const isNavigatingToBlogPost = $derived(navigating.to?.route.id === '/blog/[slug]');
    const html = $derived(data.html);
    const author = $derived(data.author);
    const authorTokens = $derived(extractAuthorNameTokens(author));

    function triggerToast(message: string) {
        toastStore.show(message);
    }

    let added = $state<{ postId: string; comments: BlogComment[] }>({ postId: '', comments: [] });
    const addedComments = $derived(added.postId === post.id ? added.comments : []);
    const comments = $derived([...data.comments, ...addedComments]);

    afterNavigate(({ from, to }) => {
        if (from?.params?.slug !== to?.params?.slug) readingModeStore.disable();
    });
    const relatedPosts = $derived(data.relatedPosts);

    const isDark = $derived(themeStore.isDark);

    const bannerPublicUrl = $derived(data.bannerPublicUrl || '');
    const bannerSocialUrl = $derived(
        bannerPublicUrl && author?.siteUrl ? new URL(bannerPublicUrl, author.siteUrl).href : ''
    );

    const headings = $derived(data.headings || []);

    let showYesFeedbackDialog = $state(false);
    let showNoFeedbackDialog = $state(false);
    let showQrDialog = $state(false);
    let viewCount = $state<number | null>(untrack(() => data.initialViewsCount ?? null));

    const mainAuthorUsername = $derived(author?.username || '');
    const collaboratorsList = $derived(
        Array.isArray(post.collaborators) ? post.collaborators.filter(Boolean) : []
    );
    const allAuthors = $derived([mainAuthorUsername, ...collaboratorsList].filter(Boolean));
    const visibleAvatarAuthors = $derived(allAuthors.slice(0, 3));
    const hiddenCollaborators = $derived(allAuthors.slice(3));
    let isCollaboratorsPopoverOpen = $state(false);
    let collaboratorsContainerRef: HTMLDivElement | undefined = $state();

    const feedback = createFeedbackClient(() => ({ type: 'article', id: post.id }));

    let articleScrollTop = $state(0);
    let articleScrollHeight = $state(0);
    let articleClientHeight = $state(0);

    const articleScrollProgress = $derived(
        articleScrollHeight - articleClientHeight > 0 ?
            (articleScrollTop / (articleScrollHeight - articleClientHeight)) * 100
        :   0
    );
    const isArticleScrolledPast = $derived(articleScrollTop > 300);

    $effect(() => {
        scrollStore.setContainerProgress(articleScrollProgress);
        return () => scrollStore.setContainerProgress(0);
    });

    function handleArticleScroll(e: Event) {
        const target = e.currentTarget as HTMLElement;
        articleScrollTop = target.scrollTop;
        articleScrollHeight = target.scrollHeight;
        articleClientHeight = target.clientHeight;
    }

    function showArticleTitle() {
        scrollArticleToTop();
        clearArticleHash();
    }

    function scrollArticleToTop() {
        if (articleBodyEl) {
            const container = articleBodyEl.closest(
                '.article-scroll-container'
            ) as HTMLElement | null;
            if (container) {
                container.scrollTo({ top: 0, behavior: 'smooth' });
                return;
            }
        }
        window.scrollTo({ top: 0, behavior: 'smooth' });
    }

    let articleEl = $state<HTMLElement | null>(null);
    let articleBodyEl: HTMLElement | undefined = $state();
    let cancelHighlight: (() => void) | undefined;

    normalizeArticleHashOnEnter(() => articleBodyEl);

    function scrollToTarget(targetId: string, smooth = true) {
        const targetEl = resolveMdrsHash(targetId, articleBodyEl);
        if (!targetEl) return;

        const isDesktop =
            typeof window !== 'undefined'
            && window.matchMedia('(min-width: 1024px)').matches
            && !readingModeStore.active;

        if (isDesktop && articleEl) {
            const containerRect = articleEl.getBoundingClientRect();
            const targetRect = targetEl.getBoundingClientRect();
            const currentScrollTop = articleEl.scrollTop;
            const targetScrollTop = currentScrollTop + (targetRect.top - containerRect.top) - 32;

            articleEl.scrollTo({
                top: Math.max(0, targetScrollTop),
                behavior: smooth ? 'smooth' : 'auto'
            });

            if (window.scrollY !== 0) {
                window.scrollTo({ top: 0, behavior: 'instant' });
            }
            const mainEl = document.getElementById('main');
            if (mainEl && mainEl.scrollTop !== 0) {
                mainEl.scrollTop = 0;
            }
        } else {
            const topNavHeight = 56;
            const targetRect = targetEl.getBoundingClientRect();
            const targetWindowTop = window.scrollY + targetRect.top - topNavHeight - 20;

            window.scrollTo({
                top: Math.max(0, targetWindowTop),
                behavior: smooth ? 'smooth' : 'auto'
            });
        }

        cancelHighlight?.();
        cancelHighlight = highlightAfterScroll(
            targetEl,
            isDesktop && articleEl ? articleEl : window
        );
    }

    function handleArticleLinkClick(e: MouseEvent) {
        if (
            e.defaultPrevented
            || e.button !== 0
            || e.ctrlKey
            || e.metaKey
            || e.shiftKey
            || e.altKey
            || !(e.target instanceof Element)
        )
            return;

        const link = e.target.closest<HTMLAnchorElement>('a[href^="#"]');
        if (
            !link
            || !articleEl?.contains(link)
            || link.hasAttribute('download')
            || (link.target && link.target !== '_self')
        )
            return;
        const href = link.getAttribute('href');
        if (!href || href === '#' || !href.startsWith('#')) return;

        const targetId = href.slice(1);
        const targetEl = resolveMdrsHash(targetId, articleBodyEl);
        if (!targetEl) return;

        e.preventDefault();
        showArticleFragment(targetEl.id);
        scrollToTarget(targetId, true);
    }

    const enhanceArticle: Attachment<HTMLElement> = container => {
        void html;
        const dark = isDark;
        const pageSlug = post.slug;
        let detached = false;
        let removeHeadingActions: (() => void) | undefined;
        tick().then(() => {
            if (detached) return;
            container.querySelectorAll('pre code').forEach(block => {
                hljs.highlightElement(block as HTMLElement);
            });
            enhanceMarkdownContent({ container, isDark: dark, onCodeCopy: triggerToast });
            removeHeadingActions = enhanceHeadingAnchors(container, {
                bareFragments: true,
                mountActions: mountHeadingActions(pageSlug, container)
            });
        });
        return () => {
            detached = true;
            removeHeadingActions?.();
        };
    };

    const syncCodeBlockPrefs: Attachment<HTMLElement> = () => {
        void codeBlockPrefsStore.current;
        void readingModeStore.active;
        refreshCodeBlockPrefs();
    };

    onDestroy(() => {
        readingModeStore.disable();
        cancelHighlight?.();
    });

    onMount(() => {
        (async () => {
            try {
                const res = await fetch('/api/internal/blog/views', {
                    method: 'POST',
                    headers: { 'Content-Type': 'application/json' },
                    body: JSON.stringify({ postId: post.id })
                });
                const data = await res.json();
                viewCount = typeof data.views === 'number' ? data.views : null;
            } catch {
                viewCount = null;
            }
        })();

        if (typeof window !== 'undefined' && window.location.hash) {
            const hashId = window.location.hash.slice(1);
            tick().then(() => {
                scrollToTarget(hashId, false);
            });
        }

        function handlePopState() {
            if (typeof window !== 'undefined' && window.location.hash) {
                const hashId = window.location.hash.slice(1);
                scrollToTarget(hashId, true);
            }
        }
        window.addEventListener('popstate', handlePopState);

        return () => {
            window.removeEventListener('popstate', handlePopState);
        };
    });

    let authorName = $state('');
    let commentContent = $state('');
    let replyTo = $state<BlogComment | null>(null);
    let isSubmitting = $state(false);
    let turnstileEl = $state<HTMLDivElement | null>(null);
    let feedbackMessage = $state<{ type: 'success' | 'error'; text: string } | null>(null);

    let showReportDialog = $state(false);
    let reportingComment = $state<BlogComment | null>(null);

    function getCommentAuthor(comment: BlogComment) {
        return commentAuthorName(comment, author?.name || '');
    }

    function cancelReply() {
        replyTo = null;
        commentContent = '';
        feedbackMessage = null;
        validation.reset();
        errors = { authorName: '', commentContent: '' };
        valid = { authorName: false, commentContent: false };
    }

    const canClearComment = $derived(Boolean(authorName.trim() || commentContent.trim()));

    function clearCommentForm() {
        authorName = '';
        commentContent = '';
        feedbackMessage = null;
        validation.reset();
        errors = { authorName: '', commentContent: '' };
        valid = { authorName: false, commentContent: false };
    }

    let errors = $state({ authorName: '', commentContent: '' });
    let valid = $state({ authorName: false, commentContent: false });

    const validation = new FieldValidation();
    onDestroy(() => validation.destroy());
    validation.register('authorName', {
        value: () => authorName,
        baseline: () => '',
        validate: value =>
            requiredText('Name', 50)(value)
            || (value.trim().length < 2 ? 'Name must be at least 2 characters.'
            : isNameReserved(value, authorTokens) ?
                'This name cannot be used. Please use another name.'
            :   ''),
        report: result => {
            errors.authorName = result.error;
            valid.authorName = result.valid;
        }
    });
    validation.register('commentContent', {
        value: () => commentContent,
        baseline: () => '',
        validate: value =>
            requiredText('Message', 2000)(value)
            || (/(https?:\/\/|www\.[a-z0-9]|ftp:\/\/)/i.test(value) ?
                'Links and URLs are not permitted in guest comments.'
            :   ''),
        report: result => {
            errors.commentContent = result.error;
            valid.commentContent = result.valid;
        }
    });
    function sanitizeInput(text: string): string {
        return text
            .replace(/&/g, '&amp;')
            .replace(/</g, '&lt;')
            .replace(/>/g, '&gt;')
            .replace(/"/g, '&quot;')
            .replace(/'/g, '&#x27;')
            .replace(/\//g, '&#x2F;');
    }

    function validate() {
        return validation.submit(undefined, true);
    }

    async function handleSubmit(e: SubmitEvent, parentId: string | null = null) {
        e.preventDefault();
        if (!(await validate())) return;

        const turnstileToken = await executeTurnstile(turnstileEl);
        if (!turnstileToken) {
            feedbackMessage = {
                type: 'error',
                text: 'Please complete the verification challenge before submitting.'
            };
            return;
        }

        isSubmitting = true;
        feedbackMessage = null;

        try {
            const res = await fetch('/api/internal/blog/comments', {
                method: 'POST',
                headers: { 'Content-Type': 'application/json' },
                body: JSON.stringify({
                    postId: post.id,
                    parentId,
                    authorName: sanitizeInput(authorName.trim()),
                    content: sanitizeInput(commentContent.trim()),
                    turnstileToken
                })
            });

            const result = await res.json();

            if (!res.ok) {
                const apiMessage =
                    typeof result?.error?.message === 'string' ? result.error.message
                    : typeof result?.message === 'string' ? result.message
                    : 'Failed to submit comment';
                throw new Error(apiMessage);
            }

            if (result.is_approved) {
                added = { postId: post.id, comments: [...addedComments, result.comment] };
                feedbackMessage = {
                    type: 'success',
                    text: parentId ? 'Your reply has been posted.' : 'Your comment has been posted.'
                };
                commentContent = '';
                authorName = '';
                valid = { authorName: false, commentContent: false };
                validation.reset();
                errors = { authorName: '', commentContent: '' };
                replyTo = null;
            } else {
                feedbackMessage = {
                    type: 'error',
                    text: 'Your comment was blocked by AI content moderation (flagged as inappropriate).'
                };
            }
        } catch (err) {
            const error = err as Error;
            feedbackMessage = {
                type: 'error',
                text: error.message || 'An error occurred while posting your comment.'
            };
        } finally {
            isSubmitting = false;
            resetTurnstile(turnstileEl);
        }
    }

    let siteUrl = $derived((author?.siteUrl || page.url.origin).replace(/\/$/, ''));

    const jsonLd = $derived({
        '@context': 'https://schema.org',
        '@type': 'BlogPosting',
        headline: post.title,
        description: post.excerpt || post.title,
        url: siteUrl + '/blog/' + post.slug,
        datePublished: post.created_at,
        author: { '@type': 'Person', name: author?.name || '', url: siteUrl },
        ...(data.license.url ? { license: data.license.url } : {})
    });

    function handleCollaboratorsWindowPointerDown(event: PointerEvent) {
        if (
            isCollaboratorsPopoverOpen
            && collaboratorsContainerRef
            && !collaboratorsContainerRef.contains(event.target as Node)
        ) {
            isCollaboratorsPopoverOpen = false;
        }
    }

    function handleCollaboratorsKeydown(event: KeyboardEvent) {
        if (event.key === 'Escape' && isCollaboratorsPopoverOpen) {
            event.preventDefault();
            isCollaboratorsPopoverOpen = false;
        }
    }
</script>

<svelte:window
    onpointerdown={handleCollaboratorsWindowPointerDown}
    onkeydown={handleCollaboratorsKeydown} />

<svelte:body onclick={handleArticleLinkClick} />

<svelte:head>
    <title>{post.title}{author?.name ? ` | ${author.name}` : ''}</title>
    <script
        src="https://challenges.cloudflare.com/turnstile/v0/api.js?render=explicit"
        async
        defer></script>
    {#if post.excerpt}
        <meta
            name="description"
            content={post.excerpt} />
    {/if}
    <link
        rel="canonical"
        href={siteUrl + '/blog/' + post.slug} />

    <meta
        property="og:type"
        content="article" />
    <meta
        property="og:locale"
        content="en_US" />
    <meta
        property="og:url"
        content={siteUrl + '/blog/' + post.slug} />
    <meta
        property="og:title"
        content={post.title} />
    {#if post.excerpt}
        <meta
            property="og:description"
            content={post.excerpt} />
    {/if}
    {#if bannerSocialUrl}
        <meta
            property="og:image"
            content={bannerSocialUrl} />
        <meta
            property="og:image:secure_url"
            content={bannerSocialUrl} />
    {/if}
    <meta
        property="og:image:alt"
        content={post.title} />

    <meta
        name="twitter:card"
        content="summary_large_image" />
    <meta
        property="twitter:card"
        content="summary_large_image" />
    <meta
        property="twitter:url"
        content={siteUrl + '/blog/' + post.slug} />
    <meta
        property="twitter:title"
        content={post.title} />
    {#if post.excerpt}
        <meta
            property="twitter:description"
            content={post.excerpt} />
    {/if}
    {#if bannerSocialUrl}
        <meta
            name="twitter:image"
            content={bannerSocialUrl} />
        <meta
            property="twitter:image"
            content={bannerSocialUrl} />
    {/if}
</svelte:head>

<JsonLd data={jsonLd} />

<PageMain
    variant="article"
    reading={readingModeStore.active}>
    <div
        class={readingModeStore.active ?
            'relative mx-auto w-full px-3 pt-3 pb-16 sm:px-6 sm:pt-4 md:w-[80%] lg:w-[50%]'
        :   'relative mx-auto w-full px-3 pt-5 pb-16 sm:px-6 sm:pt-6 md:w-[80%] md:pt-8 lg:mx-0 lg:grid lg:h-full lg:w-full lg:max-w-none lg:grid-cols-[minmax(0,1fr)_22rem] lg:grid-rows-[minmax(0,1fr)] lg:items-start lg:gap-0 lg:px-0 lg:pt-0 lg:pb-0'}>
        <article
            {@attach elementRef<HTMLElement>(node => (articleEl = node))}
            onscroll={handleArticleScroll}
            class="article-scroll-container flex w-full min-w-0 scrollbar-none flex-col [-ms-overflow-style:none] lg:h-full lg:max-h-full lg:overflow-y-auto lg:px-[max(2rem,calc((100%-48rem)/2))] lg:pt-8 lg:pb-0 [&::-webkit-scrollbar]:hidden">
            <ArticleHeader
                onPermalink={showArticleTitle}
                slug={post.slug}
                title={post.title}
                titleClass="text-fg"
                titleViewTransitionName="post-title-{post.slug}">
                {#snippet meta()}
                    <div class="relative flex items-center gap-2.5 select-none">
                        <div
                            class="flex shrink-0 flex-row items-center -space-x-3 overflow-visible">
                            {#each visibleAvatarAuthors as user, idx (user)}
                                <a
                                    href="https://github.com/{user}"
                                    target="_blank"
                                    rel="noopener noreferrer"
                                    class="relative inline-block transition-transform hover:z-40 hover:scale-110 focus-visible:outline-none"
                                    style="z-index: {30 - idx * 10};"
                                    aria-label="{user}'s GitHub profile">
                                    <Avatar
                                        name={user}
                                        src={`https://github.com/${user}.png?size=128`}
                                        class="size-5" />
                                </a>
                            {/each}
                        </div>

                        <div
                            class="flex min-w-0 flex-1 flex-wrap items-center gap-x-1 gap-y-0.5 text-xs text-fg-secondary">
                            <span>Authored by</span>
                            {#if allAuthors.length === 1}
                                <a
                                    href="https://github.com/{allAuthors[0]}"
                                    target="_blank"
                                    rel="noopener noreferrer"
                                    class="font-semibold text-fg underline-offset-4 transition-colors hover:text-fg-accent hover:underline">
                                    {allAuthors[0]}
                                </a>
                            {:else if allAuthors.length === 2}
                                <a
                                    href="https://github.com/{allAuthors[0]}"
                                    target="_blank"
                                    rel="noopener noreferrer"
                                    class="font-semibold text-fg underline-offset-4 transition-colors hover:text-fg-accent hover:underline">
                                    {allAuthors[0]}
                                </a>
                                <span>and</span>
                                <a
                                    href="https://github.com/{allAuthors[1]}"
                                    target="_blank"
                                    rel="noopener noreferrer"
                                    class="font-semibold text-fg underline-offset-4 transition-colors hover:text-fg-accent hover:underline">
                                    {allAuthors[1]}
                                </a>
                            {:else if allAuthors.length === 3}
                                <span class="inline-flex items-center">
                                    <a
                                        href="https://github.com/{allAuthors[0]}"
                                        target="_blank"
                                        rel="noopener noreferrer"
                                        class="font-semibold text-fg underline-offset-4 transition-colors hover:text-fg-accent hover:underline">
                                        {allAuthors[0]}
                                    </a>,
                                </span>
                                <span class="inline-flex items-center">
                                    <a
                                        href="https://github.com/{allAuthors[1]}"
                                        target="_blank"
                                        rel="noopener noreferrer"
                                        class="font-semibold text-fg underline-offset-4 transition-colors hover:text-fg-accent hover:underline">
                                        {allAuthors[1]}
                                    </a>,
                                </span>
                                <span>and</span>
                                <a
                                    href="https://github.com/{allAuthors[2]}"
                                    target="_blank"
                                    rel="noopener noreferrer"
                                    class="font-semibold text-fg underline-offset-4 transition-colors hover:text-fg-accent hover:underline">
                                    {allAuthors[2]}
                                </a>
                            {:else}
                                <span class="inline-flex items-center">
                                    <a
                                        href="https://github.com/{allAuthors[0]}"
                                        target="_blank"
                                        rel="noopener noreferrer"
                                        class="font-semibold text-fg underline-offset-4 transition-colors hover:text-fg-accent hover:underline">
                                        {allAuthors[0]}
                                    </a>,
                                </span>
                                <span class="inline-flex items-center">
                                    <a
                                        href="https://github.com/{allAuthors[1]}"
                                        target="_blank"
                                        rel="noopener noreferrer"
                                        class="font-semibold text-fg underline-offset-4 transition-colors hover:text-fg-accent hover:underline">
                                        {allAuthors[1]}
                                    </a>,
                                </span>
                                <span class="inline-flex items-center">
                                    <a
                                        href="https://github.com/{allAuthors[2]}"
                                        target="_blank"
                                        rel="noopener noreferrer"
                                        class="font-semibold text-fg underline-offset-4 transition-colors hover:text-fg-accent hover:underline">
                                        {allAuthors[2]}
                                    </a>,
                                </span>
                                <span>and</span>
                                <div
                                    {@attach elementRef<HTMLDivElement>(
                                        node => (collaboratorsContainerRef = node ?? undefined)
                                    )}
                                    class="relative inline-block">
                                    <button
                                        type="button"
                                        aria-expanded={isCollaboratorsPopoverOpen}
                                        aria-haspopup="dialog"
                                        class="cursor-pointer font-semibold text-fg underline-offset-4 transition-colors hover:text-fg-accent hover:underline"
                                        onclick={() => {
                                            isCollaboratorsPopoverOpen =
                                                !isCollaboratorsPopoverOpen;
                                        }}>
                                        {hiddenCollaborators.length} other{(
                                            hiddenCollaborators.length > 1
                                        ) ?
                                            's'
                                        :   ''}
                                    </button>

                                    {#if isCollaboratorsPopoverOpen}
                                        <div
                                            role="dialog"
                                            aria-label="Other collaborators"
                                            class="absolute top-full right-0 z-50 mt-2 flex w-max max-w-[calc(100vw-2.5rem)] min-w-36 flex-col gap-0.5 rounded-md border border-line-subtle bg-surface p-1.5 shadow-lg sm:right-auto sm:left-0">
                                            <span
                                                class="px-1.5 py-0.5 text-2xs font-semibold tracking-wider text-fg-muted uppercase">
                                                {hiddenCollaborators.length > 1 ?
                                                    'Other collaborators'
                                                :   'Other collaborator'}
                                            </span>
                                            {#each hiddenCollaborators as collab, index (index)}
                                                <a
                                                    href="https://github.com/{collab}"
                                                    target="_blank"
                                                    rel="noopener noreferrer"
                                                    onclick={() =>
                                                        (isCollaboratorsPopoverOpen = false)}
                                                    class="flex items-center gap-2 rounded-md px-1.5 py-1 text-xs transition-colors hover:bg-surface-hover hover:text-fg-accent">
                                                    <Avatar
                                                        name={collab}
                                                        src={`https://github.com/${collab}.png?size=128`}
                                                        class="size-5" />
                                                    <span
                                                        class="font-semibold text-fg hover:underline">
                                                        {collab}
                                                    </span>
                                                </a>
                                            {/each}
                                        </div>
                                    {/if}
                                </div>
                            {/if}
                        </div>
                    </div>

                    <div class="mt-3 flex flex-wrap items-center justify-between gap-x-4 gap-y-2">
                        <ArticleMeta
                            loading={isNavigatingToBlogPost}
                            layout="single"
                            date={post.created_at}
                            updatedAt={post.updated_at}
                            readingTime={formatReadTime(post.read_time)}
                            commentsCount={comments.length}
                            views={viewCount !== null ? viewCount : undefined}
                            class="min-w-0" />

                        {#if !readingModeStore.active}
                            <PageActions
                                slug={post.slug}
                                pageId={post.id}
                                title={post.title}
                                viewMarkdownUrl="/blog/{post.slug}.md"
                                viewTextUrl="/blog/{post.slug}.txt" />
                        {/if}
                    </div>
                {/snippet}
            </ArticleHeader>

            {#if !readingModeStore.active}
                <div
                    transition:fade={{ duration: 150 }}
                    class="mt-3 flex flex-col lg:hidden">
                    <TableOfContents
                        title="In this article"
                        {headings}
                        collapsible={true}
                        defaultCollapsed={true} />
                </div>
            {/if}

            <MdrsHtml
                {html}
                class="mdrs mt-3 w-full"
                {@attach elementRef<HTMLElement>(node => (articleBodyEl = node ?? undefined))}
                {@attach enhanceArticle}
                {@attach syncCodeBlockPrefs} />

            <ArticleLicense
                license={data.license}
                bannerCredit={data.bannerCredit}
                hasBanner={Boolean(bannerPublicUrl)}
                class="mt-6 sm:mt-8" />

            {#if !readingModeStore.active}
                <HelpfulBlock
                    class="mt-6 sm:mt-8 lg:hidden"
                    voted={feedback.voted}
                    pending={feedback.pending}
                    error={feedback.error}
                    onVote={helpful => feedback.vote(helpful ? 'yes' : 'no')}
                    onFeedbackClick={() => (showNoFeedbackDialog = true)} />

                {#if newsletterSignupVisible( { configured: Boolean(data.newsletterEnabled), hasAuthor: Boolean(author), hasPublishedPosts: true } )}
                    <SubscribeForm class="mt-6 sm:mt-8" />
                {/if}

                {#if relatedPosts.length > 0}
                    <section
                        class="mt-6 border-t border-line-subtle pt-4 sm:mt-8 sm:pt-6"
                        aria-label="Related posts">
                        <h3 class="mb-3 text-sm font-bold tracking-tight text-fg">
                            Continue reading
                        </h3>
                        <div class="relative z-0 grid grid-cols-1 gap-3 sm:auto-rows-fr sm:gap-4">
                            {#each relatedPosts as related (related.id)}
                                {const relatedScope = $derived(`related-${related.id}`)}
                                <div {@attach focusScope(relatedScope)}>
                                    <ContentCard
                                        {...postCard({
                                            ...related,
                                            created_at: related.created_at || ''
                                        })}
                                        headingTag="h4">
                                        {#snippet meta()}
                                            <ArticleMeta
                                                {...postCardMeta({
                                                    ...related,
                                                    created_at: related.created_at || ''
                                                })} />
                                        {/snippet}
                                    </ContentCard>
                                </div>
                            {/each}
                        </div>
                    </section>
                {/if}

                <section
                    class="mt-8 border-t border-line-subtle pt-6 sm:mt-10 sm:pt-8"
                    aria-label="Comments">
                    <h2 class="mb-5 type-section-title sm:mb-6">
                        Comments ({comments.length})
                    </h2>

                    {#if feedbackMessage}
                        <StatusBanner
                            variant={feedbackMessage.type === 'success' ? 'success' : 'error'}
                            message={feedbackMessage.text}
                            class="mb-6" />
                    {/if}

                    {#if !replyTo}
                        <div
                            class="mb-6 rounded-md border border-line-subtle bg-surface p-3.5 text-left shadow-2xs sm:p-4">
                            <form
                                novalidate
                                onsubmit={e => handleSubmit(e)}
                                class="flex flex-col gap-3">
                                <FormField
                                    id="comment-author"
                                    label="Name"
                                    variant="floating"
                                    required
                                    hideAsterisk
                                    maxlength={50}
                                    currentLength={authorName.length}
                                    error={errors.authorName}
                                    valid={valid.authorName}>
                                    <Input
                                        type="text"
                                        id="comment-author"
                                        autocomplete="name"
                                        aria-invalid={!!errors.authorName}
                                        maxlength={50}
                                        bind:value={authorName}
                                        error={!!errors.authorName}
                                        valid={valid.authorName}
                                        oninput={() => {
                                            errors.authorName = '';
                                            valid.authorName = false;
                                            queueMicrotask(() => validation.input('authorName'));
                                        }}
                                        onblur={() => {
                                            void validation.check('authorName');
                                        }} />
                                </FormField>

                                <FormField
                                    id="comment-msg"
                                    label="Message"
                                    variant="floating"
                                    required
                                    hideAsterisk
                                    maxlength={2000}
                                    currentLength={commentContent.length}
                                    counter={`${commentContent.length}/2000`}
                                    error={errors.commentContent}
                                    valid={valid.commentContent}>
                                    <Textarea
                                        id="comment-msg"
                                        rows={4}
                                        maxlength={2000}
                                        bind:value={commentContent}
                                        error={!!errors.commentContent}
                                        valid={valid.commentContent}
                                        oninput={() => {
                                            errors.commentContent = '';
                                            valid.commentContent = false;
                                            queueMicrotask(() =>
                                                validation.input('commentContent')
                                            );
                                        }}
                                        aria-required="true"
                                        onblur={() => {
                                            void validation.check('commentContent');
                                        }} />
                                </FormField>

                                <div
                                    {@attach elementRef<HTMLDivElement>(
                                        node => (turnstileEl = node)
                                    )}
                                    class="turnstile-widget select-none"
                                    {@attach turnstileWidget(() => ({
                                        sitekey: turnstileSiteKey,
                                        size: 'flexible',
                                        action: 'blog-comment',
                                        theme: 'auto',
                                        appearance: 'interaction-only',
                                        execution: 'execute'
                                    }))}>
                                </div>

                                <ConsentNotice action="posting a comment" />

                                <div
                                    class="mt-1 flex items-center justify-between gap-2 select-none">
                                    <Button
                                        htmlType="button"
                                        type="outline"
                                        tone="critical"
                                        size="md"
                                        class="flex-1 sm:flex-initial"
                                        disabled={!canClearComment || isSubmitting}
                                        keyboardShortcut={buttonKey('formClear')}
                                        shortcutLabel="Clear comment"
                                        onclick={clearCommentForm}>
                                        <span>
                                            Clear<span class="hidden sm:inline">&nbsp;comment</span>
                                        </span>
                                    </Button>
                                    <Button
                                        htmlType="submit"
                                        type="primary"
                                        size="md"
                                        class="flex-1 sm:flex-initial"
                                        aria-keyshortcuts="Control+Enter Meta+Enter"
                                        disabled={isSubmitting}
                                        isLoading={isSubmitting}
                                        keyboardShortcut={buttonKey('formSubmit')}
                                        shortcutLabel="Post comment">
                                        {isSubmitting ? 'Posting…' : 'Post comment'}
                                    </Button>
                                </div>
                            </form>
                        </div>
                    {/if}

                    {#if comments.length === 0}
                        <EmptyState
                            icon={MessageCircle}
                            title="No comments yet"
                            description="Be the first to share your thoughts on this article." />
                    {:else}
                        <CommentThread
                            {comments}
                            {replyTo}
                            pageSize={COMMENTS_PAGE_SIZE}
                            controls
                            authorName={author?.name || ''}
                            onReport={comment => {
                                reportingComment = comment;
                                showReportDialog = true;
                            }}>
                            {#snippet actions(comment)}
                                <RelativeTime
                                    date={comment.created_at}
                                    tag="time" />
                                <button
                                    type="button"
                                    onclick={() => {
                                        replyTo = comment;
                                        feedbackMessage = null;
                                        commentContent = '';
                                    }}
                                    {@attach shortcut({
                                        combo: 'R',
                                        scope: `comment-${comment.id}`,
                                        label: 'Reply'
                                    })}
                                    class="relative cursor-pointer font-bold text-fg-muted transition-colors hover:text-fg-accent focus-visible:outline-none">
                                    Reply
                                </button>
                            {/snippet}

                            {#snippet replyForm(comment)}
                                <form
                                    novalidate
                                    onsubmit={e => handleSubmit(e, comment.id)}
                                    class="mb-3 rounded-md border border-line-subtle bg-canvas p-3.5 text-left shadow-2xs sm:p-4">
                                    <div
                                        class="mb-3 flex items-center justify-between gap-3 border-b border-line-subtle pb-2.5">
                                        <p class="text-xs font-semibold text-fg-secondary">
                                            Replying to {getCommentAuthor(comment)}
                                        </p>
                                    </div>

                                    <div class="flex flex-col gap-3">
                                        <FormField
                                            id="reply-author-{comment.id}"
                                            label="Name"
                                            variant="floating"
                                            required
                                            hideAsterisk
                                            maxlength={50}
                                            currentLength={authorName.length}
                                            error={errors.authorName}
                                            valid={valid.authorName}>
                                            <Input
                                                type="text"
                                                id="reply-author-{comment.id}"
                                                autocomplete="name"
                                                aria-invalid={!!errors.authorName}
                                                maxlength={50}
                                                bind:value={authorName}
                                                error={!!errors.authorName}
                                                valid={valid.authorName}
                                                oninput={() => {
                                                    errors.authorName = '';
                                                    valid.authorName = false;
                                                    queueMicrotask(() =>
                                                        validation.input('authorName')
                                                    );
                                                }}
                                                onblur={() => {
                                                    void validation.check('authorName');
                                                }} />
                                        </FormField>

                                        <FormField
                                            id="reply-msg-{comment.id}"
                                            label="Message"
                                            variant="floating"
                                            required
                                            hideAsterisk
                                            maxlength={2000}
                                            currentLength={commentContent.length}
                                            counter={`${commentContent.length}/2000`}
                                            error={errors.commentContent}
                                            valid={valid.commentContent}>
                                            <Textarea
                                                id="reply-msg-{comment.id}"
                                                rows={3}
                                                maxlength={2000}
                                                bind:value={commentContent}
                                                error={!!errors.commentContent}
                                                valid={valid.commentContent}
                                                oninput={() => {
                                                    errors.commentContent = '';
                                                    valid.commentContent = false;
                                                    queueMicrotask(() =>
                                                        validation.input('commentContent')
                                                    );
                                                }}
                                                aria-required="true"
                                                onblur={() => {
                                                    void validation.check('commentContent');
                                                }} />
                                        </FormField>

                                        <div
                                            {@attach elementRef<HTMLDivElement>(
                                                node => (turnstileEl = node)
                                            )}
                                            class="turnstile-widget select-none"
                                            {@attach turnstileWidget(() => ({
                                                sitekey: turnstileSiteKey,
                                                size: 'flexible',
                                                action: 'blog-comment-reply',
                                                theme: 'auto',
                                                appearance: 'interaction-only',
                                                execution: 'execute'
                                            }))}>
                                        </div>

                                        <ConsentNotice action="posting a reply" />

                                        <div
                                            class="mt-1 flex items-center justify-between gap-2 select-none">
                                            <Button
                                                htmlType="button"
                                                type="outline"
                                                tone="critical"
                                                size="sm"
                                                disabled={!canClearComment || isSubmitting}
                                                keyboardShortcut={buttonKey('formClear')}
                                                shortcutLabel="Clear reply"
                                                onclick={clearCommentForm}>
                                                Clear<span class="hidden sm:inline">
                                                    &nbsp;reply
                                                </span>
                                            </Button>
                                            <div class="flex items-center gap-2">
                                                <Button
                                                    htmlType="button"
                                                    type="ghost"
                                                    size="sm"
                                                    shortcutLabel="Cancel reply"
                                                    onclick={cancelReply}>
                                                    Cancel
                                                </Button>
                                                <Button
                                                    htmlType="submit"
                                                    type="primary"
                                                    size="sm"
                                                    aria-keyshortcuts="Control+Enter Meta+Enter"
                                                    disabled={isSubmitting}
                                                    isLoading={isSubmitting}
                                                    keyboardShortcut={buttonKey('formSubmit')}
                                                    shortcutLabel="Post reply">
                                                    {isSubmitting ? 'Posting…' : 'Post reply'}
                                                </Button>
                                            </div>
                                        </div>
                                    </div>
                                </form>
                            {/snippet}
                        </CommentThread>
                    {/if}
                </section>

                {#if !readingModeStore.active}
                    <div class="mt-8 w-full">
                        <FooterSection
                            width="full"
                            readingMode={readingModeStore.active}
                            onToggleReadingMode={readingModeStore.toggle}
                            class="w-full lg:pb-20" />
                    </div>
                {/if}
            {/if}
        </article>

        {#if !readingModeStore.active}
            <aside
                transition:fade={{ duration: 150 }}
                class="hidden select-none lg:sticky lg:top-0 lg:z-20 lg:flex lg:max-h-full lg:w-full lg:flex-col lg:overflow-hidden lg:py-8 lg:pr-6 lg:pl-2"
                aria-label="Table of contents and feedback">
                <TableOfContents
                    title="In this article"
                    {headings}
                    scrollLinkedEl={articleEl}
                    class="min-h-0 w-full flex-1 scrollbar-none overflow-hidden [-ms-overflow-style:none] [&::-webkit-scrollbar]:hidden" />
                <HelpfulBlock
                    variant="sidebar"
                    class="mt-6 shrink-0 border-t border-line-subtle pt-6"
                    voted={feedback.voted}
                    pending={feedback.pending}
                    error={feedback.error}
                    onVote={helpful => feedback.vote(helpful ? 'yes' : 'no')}
                    onFeedbackClick={() => (showNoFeedbackDialog = true)} />
            </aside>
        {/if}
    </div>
</PageMain>

<FeedbackButton
    show={!readingModeStore.active}
    class="hidden lg:fixed lg:bottom-6 lg:left-6 lg:z-40 lg:block" />

<ScrollToTopButton
    show={isArticleScrolledPast && !readingModeStore.active}
    onClick={scrollArticleToTop}
    class="hidden lg:fixed lg:right-[calc(22rem+1.5rem)] lg:bottom-6 lg:z-40 lg:block" />

<ReadingModeExitButton />

<ReportCommentDialog
    bind:isOpen={showReportDialog}
    comment={reportingComment}
    onClose={() => {
        reportingComment = null;
    }} />

<ShareDialog
    bind:isOpen={showYesFeedbackDialog}
    title="Thanks for your feedback!"
    description="We're glad you found this article helpful! Feel free to share it with your network or colleagues."
    url={page.url.href}
    articleTitle={post.title}
    showEmail
    onOpenQr={() => {
        showQrDialog = true;
    }}
    onClose={() => {
        showYesFeedbackDialog = false;
    }} />

<QrCodeDialog
    bind:isOpen={showQrDialog}
    url={page.url.href}
    slug={post.slug}
    avatarUrl={author?.avatar ?? ''}
    onClose={() => (showQrDialog = false)} />

<Dialog
    bind:isOpen={showNoFeedbackDialog}
    title="Share your feedback?"
    description="Tell us what we can improve. Your report helps make this article better for everyone."
    onClose={() => {
        showNoFeedbackDialog = false;
    }}>
    {#snippet footer()}
        <div class="grid w-full grid-cols-2 gap-2.5">
            <Button
                type="secondary"
                size="md"
                fullWidth
                keyboardShortcut="C"
                shortcutLabel="Cancel"
                onclick={() => {
                    showNoFeedbackDialog = false;
                }}>
                Cancel
            </Button>
            <Button
                type="primary"
                size="md"
                fullWidth
                keyboardShortcut={buttonKey('formSubmit')}
                shortcutLabel="Send feedback"
                onclick={() => {
                    showNoFeedbackDialog = false;
                    window.location.href = '/feedback';
                }}>
                Send feedback
            </Button>
        </div>
    {/snippet}
</Dialog>
