<!--
SPDX-FileCopyrightText: 2026 Farhan Kurnia Pratama

SPDX-License-Identifier: AGPL-3.0-only
-->

<script lang="ts">
    import AuthorOgImage from '#app/components/AuthorOgImage.svelte';
    import { cn } from '@idstead/ui/utils/cn.ts';
    import { goto } from '$app/navigation';
    import { page } from '$app/state';
    import { Rss, Quote } from '@lucide/svelte';
    import Tag from '@idstead/ui/components/Tag.svelte';
    import ContentCard from '#app/components/ContentCard.svelte';
    import ArticleMeta from '#lib/article/ArticleMeta.svelte';
    import { postCard, postCardMeta } from '#app/contentCards.ts';
    import FooterSection from '#app/layout/FooterSection.svelte';
    import {
        Button,
        Dropdown,
        EmptyState,
        FilterChipGroup,
        FilterEmptyState,
        FilterToolbar,
        PageMain,
        Input,
        PageContainer,
        Pagination,
        SearchResultCount,
        SortControl,
        Tooltip,
        sortMenuGroups,
        staggerChildren,
        type FilterMenuGroup
    } from '@idstead/ui';
    import { Section } from '@idstead/ui';
    import { decodeHtmlEntities } from '@idstead/domain/entities.ts';
    import { buttonKey } from '@idstead/ui/shortcuts.ts';

    let { data } = $props();

    const pageAuthor = $derived((page?.data as any)?.author);
    const authorName = $derived(pageAuthor?.name || '');
    const siteUrl = $derived((pageAuthor?.siteUrl || '').replace(/\/$/, ''));
    const description = $derived(
        `Articles on the things ${authorName || 'I'} ${authorName ? 'is' : 'am'} building, learning, and thinking about.`
    );

    const SORT_OPTIONS = [
        { value: 'date', label: 'Date' },
        { value: 'views', label: 'Views' },
        { value: 'comments', label: 'Comments' },
        { value: 'readingTime', label: 'Reading time' },
        { value: 'title', label: 'Title' }
    ];

    interface ListState {
        q: string;
        tags: string[];
        sort: string;
        dir: 'asc' | 'desc';
        page: number;
    }

    const current = $derived<ListState>({
        q: data.query.search,
        tags: data.query.tags,
        sort: data.query.sort.field,
        dir: data.query.sort.direction,
        page: data.page
    });
    const hasFilters = $derived(
        Boolean(current.q || current.tags.length || current.sort !== 'date' || current.dir !== 'desc')
    );
    const tagOptions = $derived(
        (data.tags as string[]).map(tag => ({ value: tag, label: decodeHtmlEntities(tag) }))
    );

    function go(
        changes: Partial<ListState>,
        { replace = true, reset = false }: { replace?: boolean; reset?: boolean } = {}
    ) {
        const next = { ...current, ...changes };
        const url = new URL(page.url.href);
        url.search = '';
        if (next.q) url.searchParams.set('q', next.q);
        for (const tag of next.tags) url.searchParams.append('tag', tag);
        if (next.sort !== 'date') url.searchParams.set('sort', next.sort);
        if (next.dir !== 'desc') url.searchParams.set('dir', next.dir);
        if (next.page > 1) url.searchParams.set('page', String(next.page));
        void goto(`${url.pathname}${url.search}`, { replace, reset });
    }

    function toggleTag(tag: string) {
        const tags = current.tags.includes(tag)
            ? current.tags.filter(value => value !== tag)
            : [...current.tags, tag];
        go({ tags, page: 1 });
    }

    function setSort(field: string) {
        go({ sort: field, dir: 'desc', page: 1 });
    }

    function toggleDirection() {
        go({ dir: current.dir === 'asc' ? 'desc' : 'asc', page: 1 });
    }

    let searchDraft = $state('');
    let requestedSearch: string | null = null;
    let searchTimer: ReturnType<typeof setTimeout> | undefined;

    function onSearchInput(value: string) {
        searchDraft = value;
        clearTimeout(searchTimer);
        searchTimer = setTimeout(() => {
            requestedSearch = value.trim();
            go({ q: requestedSearch, page: 1 });
        }, 300);
    }

    function clearAll() {
        clearTimeout(searchTimer);
        searchDraft = '';
        requestedSearch = '';
        go({ q: '', tags: [], sort: 'date', dir: 'desc', page: 1 });
    }

    $effect(() => {
        const q = data.query.search;
        if (q !== requestedSearch) {
            searchDraft = q;
            requestedSearch = q;
        }
        return () => clearTimeout(searchTimer);
    });

    const activeChips = $derived(
        current.tags.map(tag => ({
            id: `tag:${tag}`,
            type: 'tag',
            value: tag,
            label: `tag: ${decodeHtmlEntities(tag)}`
        }))
    );

    const menuGroups = $derived<FilterMenuGroup[]>([
        {
            label: 'Tags',
            mode: 'multi',
            options: tagOptions,
            selected: current.tags,
            onSelect: toggleTag,
            searchable: true,
            searchPlaceholder: 'Search tags...'
        },
        ...sortMenuGroups({
            fields: SORT_OPTIONS,
            field: current.sort,
            direction: current.dir,
            onFieldChange: setSort,
            onDirectionToggle: toggleDirection
        })
    ]);
</script>

<svelte:head>
    <title>Blog{authorName ? ` — ${authorName}` : ''}</title>
    <meta
        name="description"
        content={description} />
    <link
        rel="canonical"
        href="{siteUrl}/blog" />
    <link
        rel="alternate"
        type="application/atom+xml"
        title="Atom feed"
        href="/atom.xml" />
    <meta
        property="og:title"
        content="Blog{authorName ? ` — ${authorName}` : ''}" />
    <meta
        property="og:description"
        content={description} />
    <meta
        property="og:type"
        content="website" />
    <meta
        property="og:url"
        content="{siteUrl}/blog" />
    <meta
        name="twitter:card"
        content="summary_large_image" />
</svelte:head>
<AuthorOgImage author={pageAuthor} />

{#snippet filterableTag(tag: string)}
    <Tag
        variant={current.tags.includes(tag) ? 'accent-active' : 'accent'}
        onclick={() => toggleTag(tag)}
        aria-pressed={current.tags.includes(tag)}
        class={current.tags.includes(tag) ? 'font-mono' : 'font-mono hover:bg-accent/15'}>
        {decodeHtmlEntities(tag)}
    </Tag>
{/snippet}

<PageMain variant="site">
    <Section
        spacing="none"
        class={cn(
            'relative z-10 pt-6 pb-6 sm:pt-8 md:pb-8',
            data.total === 0 && !hasFilters && 'flex flex-1 flex-col justify-center'
        )}>
        <PageContainer width="standard">
            {#if data.total === 0 && !hasFilters}
                <EmptyState
                    icon={Quote}
                    headingLevel={1}
                    title="No posts yet"
                    description="Articles will appear here once published." />
            {:else}
                <div class="mb-6 flex items-end justify-between gap-4">
                    <h1 class="type-page-title">Blog</h1>
                    <Tooltip
                        content="RSS Feed"
                        placement="bottom"
                        align="right">
                        <Button
                            type="ghost"
                            size="md"
                            href="/atom.xml"
                            target="_blank"
                            rel="noopener noreferrer"
                            aria-label="Subscribe via Atom/RSS feed"
                            keyboardShortcut={buttonKey('feed')}
                            shortcutLabel="RSS feed"
                            class="mb-0.5 shrink-0 border border-line-subtle bg-surface text-fg-muted hover:bg-surface-hover hover:text-brand-rss">
                            {#snippet leading()}
                                <Rss class="size-3.5 select-none" />
                            {/snippet}
                            <span class="hidden items-center sm:inline">Feed</span>
                        </Button>
                    </Tooltip>
                </div>

                <div class="mb-6">
                    <FilterToolbar
                        title="Blog posts filter"
                        mobileGroups={menuGroups}
                        onClearFilters={clearAll}>
                        {#snippet searchSlot()}
                            <Input
                                type="search"
                                placeholder="Search articles..."
                                value={searchDraft}
                                oninput={e =>
                                    onSearchInput((e.target as HTMLInputElement).value)}
                                keyboardShortcut={buttonKey('filterSearch')}
                                shortcutLabel="Search articles"
                                aria-label="Search articles" />
                        {/snippet}

                        {#snippet filterControlsSlot()}
                            {#if tagOptions.length > 0}
                                <Dropdown
                                    multiple
                                    searchable
                                    label="Tags"
                                    options={tagOptions}
                                    value={current.tags}
                                    onChange={toggleTag} />
                            {/if}
                        {/snippet}

                        {#snippet countSlot()}
                            <SearchResultCount
                                count={data.posts.length}
                                total={data.total}
                                itemLabel="articles" />
                        {/snippet}

                        {#snippet sortSlot()}
                            <SortControl
                                fields={SORT_OPTIONS}
                                currentField={current.sort}
                                currentDirection={current.dir}
                                onFieldChange={setSort}
                                onDirectionToggle={toggleDirection} />
                        {/snippet}

                        {#snippet chipsSlot()}
                            <FilterChipGroup
                                chips={activeChips}
                                onRemove={(type, value) => type === 'tag' && toggleTag(value)}
                                onClearAll={clearAll} />
                        {/snippet}
                    </FilterToolbar>
                </div>

                {#if data.total === 0}
                    <FilterEmptyState
                        title="No articles match these filters"
                        description="Try adjusting your tag filters or search keyword."
                        onClearFilters={clearAll} />
                {:else}
                    <div
                        {@attach staggerChildren}
                        class="stagger-children relative z-0 mt-2 grid grid-cols-1 gap-4 sm:auto-rows-fr">
                        {#each data.posts as post (post.id)}
                            <ContentCard
                                {...postCard(post, { banner: true })}
                                headingTag="h2"
                                tagItem={filterableTag}>
                                {#snippet meta()}
                                    <ArticleMeta {...postCardMeta(post)} />
                                {/snippet}
                            </ContentCard>
                        {/each}
                    </div>
                    {#if data.totalPages > 1}
                        <div class="mt-6">
                            <Pagination
                                page={data.page}
                                totalPages={data.totalPages}
                                onPageChange={p => go({ page: p }, { replace: false, reset: true })} />
                        </div>
                    {/if}
                {/if}
            {/if}
        </PageContainer>
    </Section>

    <FooterSection />
</PageMain>
