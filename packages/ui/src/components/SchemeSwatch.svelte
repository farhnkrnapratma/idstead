<!--
SPDX-FileCopyrightText: 2026 Farhan Kurnia Pratama

SPDX-License-Identifier: AGPL-3.0-only
-->

<script lang="ts">
    import type { Base16Palette } from '@idstead/domain/colorSchemes.ts';
    import { cn } from '../utils/cn';
    import { themeStore } from '../stores/themeStore.svelte';

    interface Props {
        palette?: Base16Palette;
        class?: string;
    }

    let { palette = themeStore.scheme.palette, class: className = '' }: Props = $props();

    const dots = $derived([palette.base08, palette.base0B, palette.base0D, palette.base0E]);
</script>

<span
    aria-hidden="true"
    class={cn(
        'inline-flex h-5 w-10 shrink-0 flex-col justify-center gap-1 rounded-sm border border-line-subtle px-1',
        className
    )}
    style:background-color={palette.base00}>
    <span
        class="block h-0.5 w-6 rounded-full"
        style:background-color={palette.base05}></span>
    <span class="flex gap-0.5">
        {#each dots as color, index (index)}
            <span
                class="block size-1.5 rounded-full"
                style:background-color={color}></span>
        {/each}
    </span>
</span>
