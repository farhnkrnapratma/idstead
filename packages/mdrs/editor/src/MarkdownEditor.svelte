<!--
SPDX-FileCopyrightText: 2026 Farhan Kurnia Pratama

SPDX-License-Identifier: MIT OR Apache-2.0
-->

<script lang="ts">
    import { onMount } from 'svelte';
    import type { Attachment } from 'svelte/attachments';
    import { renderMarkdown, injectHeadingIds, prefixHashLinks } from '@mdrs/core/lazy';
    import { loadMdrsEngine } from '@mdrs/dom/engine.ts';
    import 'katex/dist/katex.min.css';
    import './editor.css';
    import { applyCodeThemeVariables } from '@mdrs/dom/codeBlocks.ts';
    import { cn } from '@idstead/ui/utils/cn.ts';
    import { themeStore } from '@idstead/ui/stores/themeStore.svelte.ts';
    import { assetAltText } from '@idstead/domain/assetNaming.ts';
    import EditorToolbar from './EditorToolbar.svelte';
    import EditorCodeArea from './EditorCodeArea.svelte';
    import EditorPreview from './EditorPreview.svelte';
    import EditorStatusBar from './EditorStatusBar.svelte';
    import { EditHistory } from './history.svelte';
    import { EditorPreferences } from './preferences.svelte';
    import { editorProblems, problemLines, type EditorProblem } from './problems';
    import {
        contextMenu,
        findShortcut,
        menuBar,
        type EditorCommands,
        type EditorMenuContext,
        type EditorMode
    } from './menu';
    import { assetMarkdown } from './textEdits';

    interface Props {
        value?: string;
        autosaveKey?: string;
        placeholder?: string;
        minHeight?: string;
        stickyTopClass?: string;
        stickyBottomClass?: string;
        class?: string;
        render?: (markdown: string) => Promise<string>;
        onblur?: () => void;
        onImageUpload?: (file: File) => Promise<string | null>;
        onVideoUpload?: (file: File) => Promise<string | null>;
        onImport?: (file: File) => void;
        importAccept?: string;
    }

    let {
        value = $bindable(''),
        autosaveKey = '',
        placeholder = 'Write your markdown content here...',
        minHeight = '400px',
        stickyTopClass = 'top-0',
        stickyBottomClass = 'bottom-0',
        class: className = '',
        render = async markdown => renderMarkdown(markdown),
        onblur,
        onImageUpload,
        onVideoUpload,
        onImport,
        importAccept = '.md,.mdrs,.markdown,text/markdown'
    }: Props = $props();

    const preferences = new EditorPreferences();
    const history = new EditHistory();
    onMount(() => preferences.load());

    let activeTab = $state<EditorMode>('editor');
    let previewHtml = $state('');
    let previewError = $state('');
    let cursor = $state({ line: 1, column: 1 });
    let codeArea = $state<ReturnType<typeof EditorCodeArea> | null>(null);

    const editorTheme = $derived<'light' | 'dark'>(themeStore.isDark ? 'dark' : 'light');
    const lineEnding = $derived<'LF' | 'CRLF'>((value || '').includes('\r\n') ? 'CRLF' : 'LF');
    let problems = $state<EditorProblem[]>([]);
    const linesWithProblems = $derived(problemLines(problems));

    $effect(() => {
        const content = value || '';
        const timer = setTimeout(() => {
            problems = editorProblems(content);
        }, 300);
        return () => clearTimeout(timer);
    });

    $effect(() => {
        if (!preferences.ready || !preferences.autosaveEnabled || !autosaveKey || !value) return;
        const content = value;
        const timer = setTimeout(() => {
            localStorage.setItem(autosaveKey, JSON.stringify({ content, timestamp: Date.now() }));
        }, 500);
        return () => clearTimeout(timer);
    });

    $effect(() => {
        if (activeTab !== 'preview') return;
        let active = true;
        const markdown = value || '';
        const draw = render;
        loadMdrsEngine()
            .then(() => draw(markdown))
            .then(html => {
                if (!active) return;
                previewHtml = prefixHashLinks(injectHeadingIds(html));
                previewError = '';
            })
            .catch(error => {
                if (!active) return;
                previewHtml = '';
                previewError =
                    error instanceof Error ? error.message : 'Preview could not be rendered.';
            });
        return () => {
            active = false;
        };
    });

    const editorScheme = $derived(themeStore.schemeFor(editorTheme).id);

    const codeTheme: Attachment<HTMLSpanElement> = probe => {
        void editorScheme;
        if (probe.parentElement) applyCodeThemeVariables(probe.parentElement, probe);
    };

    export function insertMarkdown(prefix: string, suffix = '') {
        codeArea?.insert(prefix, suffix);
    }

    let importInput = $state<HTMLInputElement | null>(null);
    let imageInput = $state<HTMLInputElement | null>(null);
    let videoInput = $state<HTMLInputElement | null>(null);

    const commands: EditorCommands = {
        insert: (prefix, suffix) => codeArea?.insert(prefix, suffix),
        prefixLines: prefix => codeArea?.prefixLines(prefix),
        insertBlock: (opening, closing) => codeArea?.insertBlock(opening, closing),
        insertDefine: () => codeArea?.insertDefine(),
        insertLiteral: () => codeArea?.insertLiteral(),
        undo: () => codeArea?.undo(),
        redo: () => codeArea?.redo(),
        cut: () => codeArea?.cut(),
        copy: () => codeArea?.copy(),
        paste: () => void codeArea?.paste(),
        selectAll: () => codeArea?.selectAll(),
        hasSelection: () => codeArea?.hasSelection() ?? false
    };

    function menuContext(): EditorMenuContext {
        return {
            commands,
            canUndo: history.canUndo,
            canRedo: history.canRedo,
            preferences,
            mode: activeTab,
            setMode: mode => (activeTab = mode),
            importFile: onImport ? () => importInput?.click() : undefined,
            showAutosave: Boolean(autosaveKey),
            image: () => {
                if (onImageUpload) imageInput?.click();
                else commands.insert('![', '](url)');
            },
            video: () => {
                if (onVideoUpload) videoInput?.click();
                else commands.insert('![Video](', ')');
            }
        };
    }

    function handleShortcut(event: KeyboardEvent) {
        if (event.isComposing || event.defaultPrevented) return;
        if (!(event.ctrlKey || event.metaKey || event.altKey)) return;
        const item = findShortcut(
            event,
            menuBar(menuContext()).flatMap(menu => menu.groups)
        );
        if (!item) return;
        event.preventDefault();
        if (!item.disabled) item.run?.();
    }

    const shortcuts: Attachment<HTMLDivElement> = shell => {
        shell.addEventListener('keydown', handleShortcut);
        return () => shell.removeEventListener('keydown', handleShortcut);
    };

    function handleImport(event: Event) {
        const input = event.currentTarget as HTMLInputElement;
        const file = input.files?.[0];
        input.value = '';
        if (file) onImport?.(file);
    }

    async function uploadAsset(
        event: Event,
        upload: ((file: File) => Promise<string | null>) | undefined,
        fallbackAlt: string,
        suffix: string
    ) {
        const input = event.target as HTMLInputElement;
        const file = input.files?.[0];
        if (!file || !upload) return;
        try {
            const url = await upload(file);
            if (url)
                commands.insert(
                    `${assetMarkdown(url, assetAltText(file.name, fallbackAlt))}${suffix}`
                );
        } catch {
        } finally {
            input.value = '';
        }
    }

</script>

<div
    data-code-theme={editorTheme}
    data-scheme={editorScheme}
    style:--editor-min-height={minHeight}
    {@attach shortcuts}
    class={cn(
        'editor-shell relative flex min-h-0 flex-col rounded-md border text-left shadow-xl',
        className
    )}>
    <span
        {@attach codeTheme}
        class="editor-theme-probe hljs"
        aria-hidden="true"></span>
    <div class="editor-header sticky {stickyTopClass} z-30 flex flex-col rounded-t-md shadow-md">
        <EditorToolbar
            bind:mode={activeTab}
            menus={() => menuBar(menuContext())} />
        <input
            bind:this={importInput}
            type="file"
            name="markdown-import"
            accept={importAccept}
            class="hidden"
            aria-label="Import a Markdown or MDRS file"
            onchange={handleImport} />
        <input
            bind:this={imageInput}
            type="file"
            name="image-upload"
            accept="image/png, image/webp, image/avif, image/jpeg, image/jpg"
            class="hidden"
            aria-label="Upload image file"
            onchange={event => uploadAsset(event, onImageUpload, 'Image', '')} />
        <input
            bind:this={videoInput}
            type="file"
            name="video-upload"
            accept="video/webm,.webm"
            class="hidden"
            aria-label="Upload video file"
            onchange={event => uploadAsset(event, onVideoUpload, 'Video', '\n')} />
    </div>

    <div
        class="editor-surface flex-1 font-mono"
        style:min-height={minHeight || undefined}>
        {#if activeTab === 'editor'}
            <EditorCodeArea
                bind:this={codeArea}
                bind:value
                bind:cursor
                problemLines={linesWithProblems}
                {history}
                contextMenu={() => contextMenu(menuContext())}
                {preferences}
                theme={editorTheme}
                {placeholder}
                {minHeight}
                {onblur} />
        {:else}
            <EditorPreview
                html={previewHtml}
                error={previewError}
                {minHeight}
                isDark={editorTheme === 'dark'} />
        {/if}
    </div>

    {#if activeTab === 'editor'}
        <EditorStatusBar
            {preferences}
            line={cursor.line}
            column={cursor.column}
            {lineEnding}
            {problems}
            stickyClass={stickyBottomClass}
            showAutosave={Boolean(autosaveKey)}
            onFocusEditor={() => codeArea?.focus()}
            onGoTo={problem => codeArea?.goTo(problem)} />
    {/if}
</div>
