<!--
SPDX-FileCopyrightText: 2026 Farhan Kurnia Pratama

SPDX-License-Identifier: MIT OR Apache-2.0
-->

<script lang="ts">
    import type { Attachment } from 'svelte/attachments';
    import { portal } from '@idstead/ui/utils/attachments.ts';
    import EditorMenu from './EditorMenu.svelte';
    import type { EditorMenuGroup, EditorMenuItem } from './menu';

    interface Props {
        x: number;
        y: number;
        groups: EditorMenuGroup[];
        source: HTMLElement;
        onclose: () => void;
    }

    let { x, y, groups, source, onclose }: Props = $props();

    let anchor = $state<HTMLElement | null>(null);

    const followSource: Attachment<HTMLElement> = node => {
        if (!source) return;
        const origin = source.getBoundingClientRect();
        const dx = x - origin.left;
        const dy = y - origin.top;
        const place = () => {
            const rect = source.getBoundingClientRect();
            node.style.left = `${rect.left + dx}px`;
            node.style.top = `${rect.top + dy}px`;
        };
        place();
        window.addEventListener('scroll', place, { passive: true, capture: true });
        return () => window.removeEventListener('scroll', place, true);
    };

    function select(item: EditorMenuItem) {
        onclose();
        item.run?.();
    }
</script>

<span
    {@attach portal()}
    {@attach followSource}
    bind:this={anchor}
    class="pointer-events-none fixed size-0"
    aria-hidden="true"></span>
{#if anchor}
    <EditorMenu
        {anchor}
        themeSource={source}
        label="Editor actions"
        {groups}
        offset={2}
        onselect={select}
        ondismiss={onclose} />
{/if}
