<!--
SPDX-FileCopyrightText: 2026 Farhan Kurnia Pratama

SPDX-License-Identifier: MIT OR Apache-2.0
-->

<script lang="ts">
    import { onMount, tick } from 'svelte';
    import type { Attachment } from 'svelte/attachments';
    import { Check, ChevronRight } from '@lucide/svelte';
    import { portal } from '@idstead/ui/utils/attachments.ts';
    import { popoverPosition } from '@idstead/ui/utils/popoverPosition.ts';
    import { platformStore } from '@idstead/ui/stores/platformStore.svelte.ts';
    import Self from './EditorMenu.svelte';
    import { ariaKeys, comboText, type EditorMenuGroup, type EditorMenuItem } from './menu';

    interface Props {
        anchor: HTMLElement;
        themeSource?: HTMLElement;
        label: string;
        groups: EditorMenuGroup[];
        offset?: number;
        nested?: boolean;
        takeFocus?: boolean;
        onselect: (item: EditorMenuItem) => void;
        ondismiss: () => void;
        onstep?: (direction: -1 | 1) => void;
    }

    let {
        anchor,
        themeSource = anchor,
        label,
        groups,
        offset = 4,
        nested = false,
        takeFocus = true,
        onselect,
        ondismiss,
        onstep
    }: Props = $props();

    let openSub = $state<string | null>(null);
    let focusSub = $state(false);
    const subAnchors: Record<string, HTMLButtonElement> = $state({});
    const checkable = $derived(
        groups.some(group => group.items.some(item => item.checked !== undefined))
    );

    onMount(() => platformStore.detect());

    function enabledItems(surface: HTMLElement) {
        return [
            ...surface.querySelectorAll<HTMLElement>(
                ':scope > [role^="menuitem"]:not(:disabled)'
            )
        ];
    }

    const focusFirst: Attachment<HTMLElement> = surface => {
        if (!takeFocus) return;
        tick().then(() => (enabledItems(surface)[0] ?? surface).focus({ preventScroll: true }));
    };

    const THEME_VARIABLES = [
        '--code-theme-bg',
        '--code-theme-fg',
        '--code-theme-muted',
        '--code-theme-border'
    ];

    const codeTheme: Attachment<HTMLElement> = surface => {
        const source = themeSource?.closest<HTMLElement>('.editor-shell, [data-editor-menu]');
        if (!source) return;
        const style = getComputedStyle(source);
        for (const name of THEME_VARIABLES)
            surface.style.setProperty(name, style.getPropertyValue(name));
    };

    const dismissOutside: Attachment<HTMLElement> = () => {
        if (nested) return;
        const handle = (event: PointerEvent) => {
            const target = event.target as Element | null;
            if (target?.closest?.('[data-editor-menu]') || anchor.contains(target)) return;
            if (target?.closest?.('[role="menubar"]') && anchor.closest('[role="menubar"]')) return;
            ondismiss();
        };
        window.addEventListener('pointerdown', handle, true);
        window.addEventListener('resize', ondismiss);
        return () => {
            window.removeEventListener('pointerdown', handle, true);
            window.removeEventListener('resize', ondismiss);
        };
    };

    const sidePosition: Attachment<HTMLElement> = node => {
        const place = () => {
            const rect = anchor.getBoundingClientRect();
            const width = node.offsetWidth;
            const height = node.offsetHeight;
            const viewportWidth = document.documentElement.clientWidth || window.innerWidth;
            const viewportHeight = document.documentElement.clientHeight || window.innerHeight;
            const right = rect.right + 2;
            const left = right + width > viewportWidth - 8 ? rect.left - width - 2 : right;
            node.style.left = `${Math.max(8, left)}px`;
            node.style.top = `${Math.max(8, Math.min(rect.top - 4, viewportHeight - height - 8))}px`;
            node.style.maxHeight = `${viewportHeight - 16}px`;
        };
        place();
        window.addEventListener('scroll', place, true);
        return () => window.removeEventListener('scroll', place, true);
    };

    function itemRole(item: EditorMenuItem) {
        if (item.checked === undefined) return { role: 'menuitem' };
        return {
            role: item.radio ? 'menuitemradio' : 'menuitemcheckbox',
            'aria-checked': item.checked
        };
    }

    function activate(item: EditorMenuItem) {
        if (item.submenu) {
            focusSub = true;
            openSub = null;
            tick().then(() => (openSub = item.label));
            return;
        }
        onselect(item);
    }

    function closeSub() {
        const name = openSub;
        openSub = null;
        if (name) subAnchors[name]?.focus({ preventScroll: true });
    }

    function handleKeydown(event: KeyboardEvent) {
        const surface = event.currentTarget as HTMLElement;
        const focused = document.activeElement as HTMLElement | null;
        if (event.key === 'Escape' || event.key === 'Tab') {
            event.preventDefault();
            event.stopPropagation();
            ondismiss();
            return;
        }
        if (event.key === 'ArrowRight') {
            const item = focused?.dataset.submenu;
            event.preventDefault();
            if (item) {
                focusSub = true;
                openSub = null;
                tick().then(() => (openSub = item));
            } else onstep?.(1);
            return;
        }
        if (event.key === 'ArrowLeft') {
            event.preventDefault();
            if (nested) ondismiss();
            else onstep?.(-1);
            return;
        }
        const list = enabledItems(surface);
        const index = list.indexOf(focused as HTMLElement);
        let next = -1;
        if (event.key === 'ArrowDown') next = (index + 1) % list.length;
        else if (event.key === 'ArrowUp') next = index <= 0 ? list.length - 1 : index - 1;
        else if (event.key === 'Home') next = 0;
        else if (event.key === 'End') next = list.length - 1;
        if (next < 0 || !list.length) return;
        event.preventDefault();
        list[next].focus({ preventScroll: true });
    }
</script>

<div
    {@attach portal()}
    {@attach nested ?
        sidePosition
    :   popoverPosition({
            placement: 'bottom-start',
            offset,
            padding: 8,
            strategy: 'fixed',
            anchor
        })}
    {@attach codeTheme}
    {@attach focusFirst}
    {@attach dismissOutside}
    data-editor-menu
    role="menu"
    tabindex="-1"
    aria-label={label}
    onkeydown={handleKeydown}
    class="editor-menu fixed z-110 flex min-w-56 flex-col overflow-y-auto rounded-md border py-1 font-sans text-xs shadow-lg outline-none">
    {#each groups as group, index (index)}
        {#if index > 0}
            <hr class="editor-menu-separator my-1" />
        {/if}
        {#if group.title}
            <span class="editor-menu-muted px-3 pt-1 pb-0.5 text-2xs font-medium">{group.title}</span>
        {/if}
        {#each group.items as item (item.label)}
            <button
                bind:this={subAnchors[item.label]}
                type="button"
                {...itemRole(item)}
                aria-haspopup={item.submenu ? 'menu' : undefined}
                aria-expanded={item.submenu ? openSub === item.label : undefined}
                data-submenu={item.submenu ? item.label : undefined}
                disabled={item.disabled}
                aria-keyshortcuts={item.combo ? ariaKeys(item.combo, platformStore.current) : undefined}
                onclick={() => activate(item)}
                onpointermove={event => {
                    if (item.disabled) return;
                    (event.currentTarget as HTMLElement).focus({ preventScroll: true });
                    if (openSub === item.label) return;
                    focusSub = false;
                    openSub = item.submenu ? item.label : null;
                }}
                class="editor-menu-item flex w-full cursor-pointer items-center gap-2 px-3 py-1.5 text-left font-medium whitespace-nowrap transition-colors focus-visible:outline-none disabled:cursor-not-allowed disabled:opacity-50">
                {#if checkable}
                    <span class="flex size-3.5 shrink-0 items-center justify-center">
                        {#if item.checked}
                            <Check class="size-3.5" />
                        {/if}
                    </span>
                {/if}
                <span class="flex-1 pr-6">{item.label}</span>
                {#if item.submenu}
                    <ChevronRight class="editor-menu-muted size-3.5 shrink-0" />
                {:else if item.combo}
                    <span class="editor-menu-muted font-mono text-2xs">
                        {comboText(item.combo, platformStore.current)}
                    </span>
                {/if}
            </button>
        {/each}
    {/each}
</div>

{#if openSub && subAnchors[openSub]}
    {#each groups.flatMap(group => group.items).filter(item => item.label === openSub && item.submenu) as item (item.label)}
        <Self
            anchor={subAnchors[item.label]}
            label={item.label}
            groups={item.submenu ?? []}
            nested
            takeFocus={focusSub}
            {onselect}
            ondismiss={closeSub} />
    {/each}
{/if}
