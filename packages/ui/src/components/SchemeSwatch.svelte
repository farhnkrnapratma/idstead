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
        size?: 'sm' | 'lg';
        class?: string;
    }

    let {
        palette = themeStore.scheme.palette,
        size = 'sm',
        class: className = ''
    }: Props = $props();

    const dots = $derived([palette.base08, palette.base0B, palette.base0D, palette.base0E]);
</script>

<span
    aria-hidden="true"
    class={cn(
        'inline-flex shrink-0 flex-col justify-center border border-line-subtle',
        size === 'lg' ? 'h-16 w-full gap-2.5 rounded-md px-4' : 'h-5 w-10 gap-1 rounded-sm px-1',
        className
    )}
    style:background-color={palette.base00}>
    <span
        class={cn('block rounded-full', size === 'lg' ? 'h-1 w-20' : 'h-0.5 w-6')}
        style:background-color={palette.base05}></span>
    <span class={cn('flex', size === 'lg' ? 'gap-1.5' : 'gap-0.5')}>
        {#each dots as color, index (index)}
            <span
                class={cn('block rounded-full', size === 'lg' ? 'size-3.5' : 'size-1.5')}
                style:background-color={color}></span>
        {/each}
    </span>
</span>
