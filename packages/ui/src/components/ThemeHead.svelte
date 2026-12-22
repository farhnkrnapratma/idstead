<!--
SPDX-FileCopyrightText: 2026 Farhan Kurnia Pratama

SPDX-License-Identifier: AGPL-3.0-only
-->

<script lang="ts">
    import {
        customSchemeCss,
        THEME_DEFAULT,
        type ThemeSettings
    } from '@idstead/domain/colorSchemes.ts';
    import { untrack } from 'svelte';
    import { themeStore } from '../stores/themeStore.svelte';
    import { themeColors } from '../themeColors';

    interface Props {
        settings?: ThemeSettings;
    }

    let { settings = THEME_DEFAULT }: Props = $props();

    const customCss = $derived(customSchemeCss(settings.custom));

    $effect.pre(() => {
        const next = settings;
        untrack(() => themeStore.configure(next));
    });
</script>

<svelte:head>
    <meta
        name="idstead-schemes"
        content="{settings.light} {settings.dark}" />
    <meta
        name="idstead-appearance"
        content={settings.appearance} />
    <meta
        name="theme-color"
        content={themeColors(themeStore.scheme).theme_color} />
    {#if customCss}
        {@html `<style>${customCss}</style>`}
    {/if}
</svelte:head>
