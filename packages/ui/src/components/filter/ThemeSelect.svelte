<!--
SPDX-FileCopyrightText: 2026 Farhan Kurnia Pratama

SPDX-License-Identifier: AGPL-3.0-only
-->

<script lang="ts">
    import { untrack } from 'svelte';
    import { buttonKey } from '../../shortcuts.ts';
    import { Check, Moon, Sun, SunMoon } from '@lucide/svelte';
    import type { SchemeMode } from '@idstead/domain/colorSchemes.ts';
    import { cn } from '../../utils/cn';
    import { popoverPosition } from '../../utils/popoverPosition';
    import IconButton from '../IconButton.svelte';
    import SchemeSwatch from '../SchemeSwatch.svelte';
    import { themeStore } from '../../stores/themeStore.svelte';
    import { shortcutStore } from '../../stores/shortcutStore.svelte';
    import type { Theme } from '../../types';

    interface Props {
        variant?: 'default' | 'ghost';
        size?: '2xs' | 'xs' | 'sm' | 'md' | 'lg';
        label?: string;
        theme?: Theme;
        onThemeChange?: (newTheme: Theme) => void;
        class?: string;
        dropdownDirection?: 'up' | 'down';
    }

    let {
        label,
        variant = 'default',
        size = 'sm',
        theme = 'auto',
        onThemeChange,
        class: className = '',
        dropdownDirection = 'down'
    }: Props = $props();

    const SHORTCUT_SCOPE = 'theme-menu';
    const MODES: { value: Theme; label: string; icon: typeof Sun }[] = [
        { value: 'light', label: 'Light', icon: Sun },
        { value: 'dark', label: 'Dark', icon: Moon },
        { value: 'auto', label: 'System', icon: SunMoon }
    ];
    const GROUPS: { mode: SchemeMode; label: string }[] = [
        { mode: 'light', label: 'Light themes' },
        { mode: 'dark', label: 'Dark themes' }
    ];

    let isOpen = $state(false);
    let containerRef: HTMLDivElement | undefined = $state();

    const currentTheme = $derived(themeStore.current || theme);
    const currentMode = $derived(MODES.find(mode => mode.value === currentTheme) ?? MODES[2]);
    const groups = $derived(
        GROUPS.map(group => ({
            ...group,
            selected: themeStore.schemeFor(group.mode).id,
            schemes: themeStore.catalog.filter(scheme => scheme.mode === group.mode)
        }))
    );
    const tooltipText = $derived(`Theme: ${currentMode.label}, ${themeStore.scheme.name}`);

    const modalShortcutScope = () => {
        untrack(() => shortcutStore.pushScope(SHORTCUT_SCOPE, true));
        return () => untrack(() => shortcutStore.popScope(SHORTCUT_SCOPE));
    };

    function close() {
        isOpen = false;
    }

    function setMode(value: Theme) {
        if (onThemeChange) onThemeChange(value);
        else themeStore.apply(value);
    }

    function handleWindowPointerDown(event: PointerEvent) {
        if (isOpen && containerRef && !containerRef.contains(event.target as Node)) close();
    }

    function handleKeydown(event: KeyboardEvent) {
        if (isOpen && event.key === 'Escape') {
            event.preventDefault();
            close();
        }
    }
</script>

<svelte:window
    onpointerdown={handleWindowPointerDown}
    onkeydown={handleKeydown} />

<div
    class={cn(
        'items-center gap-2 select-none',
        isOpen ? 'z-60' : 'z-20',
        className.includes('hidden') ? className : `inline-flex ${className}`
    )}>
    {#if label}
        <span class="text-xs font-medium whitespace-nowrap text-fg-secondary">
            {label}
        </span>
    {/if}
    <div
        {@attach node => {
            containerRef = node;
            return () => {
                containerRef = undefined;
            };
        }}
        class="relative inline-block">
        <IconButton
            ariaLabel={tooltipText}
            shortcutLabel="Theme options"
            keyboardShortcut={buttonKey('themeToggle')}
            tooltip={tooltipText}
            tooltipPlacement={dropdownDirection === 'up' ? 'top' : 'bottom'}
            {size}
            {variant}
            aria-haspopup="dialog"
            aria-expanded={isOpen}
            onclick={() => (isOpen = !isOpen)}
            class={variant === 'ghost' ? 'hover:bg-surface-hover' : (
                cn(
                    'border-line-subtle bg-surface hover:border-accent hover:bg-surface-hover hover:text-fg-accent',
                    size !== '2xs' && 'sm:size-9',
                    isOpen && 'border-accent text-fg-accent'
                )
            )}>
            <currentMode.icon class={size === 'xs' ? 'size-3.5' : 'size-4'} />
        </IconButton>

        {#if isOpen}
            <div
                role="dialog"
                aria-labelledby="theme-settings-heading"
                data-shortcut-scope={SHORTCUT_SCOPE}
                {@attach modalShortcutScope}
                {@attach popoverPosition({
                    placement: dropdownDirection === 'up' ? 'top-end' : 'bottom-end',
                    offset: 8,
                    padding: 8
                })}
                class="absolute z-70 flex max-h-[min(36rem,80vh)] w-72 max-w-[calc(100vw-1.5rem)] flex-col popover-surface leading-normal">
                <div class="flex flex-col gap-3 border-b border-line-subtle p-3">
                    <div class="flex items-center justify-between">
                        <span
                            id="theme-settings-heading"
                            class="text-xs font-bold tracking-tight text-fg">
                            Theme
                        </span>
                        <button
                            type="button"
                            onclick={themeStore.resetSchemes}
                            disabled={!themeStore.isPicked('light') && !themeStore.isPicked('dark')}
                            class="cursor-pointer text-2xs font-medium text-fg-secondary transition-colors hover:text-fg-accent disabled:cursor-default disabled:opacity-50 disabled:hover:text-fg-secondary">
                            Reset to default
                        </button>
                    </div>
                    <div
                        role="radiogroup"
                        aria-label="Appearance"
                        class="grid grid-cols-3 gap-1 rounded-md border border-line-subtle bg-surface-subtle p-0.5">
                        {#each MODES as mode (mode.value)}
                            <button
                                type="button"
                                role="radio"
                                aria-checked={currentTheme === mode.value}
                                onclick={() => setMode(mode.value)}
                                class={cn(
                                    'inline-flex cursor-pointer items-center justify-center gap-1.5 rounded-sm px-2 py-1 text-xs font-medium text-fg-secondary transition-colors hover:text-fg focus-visible:outline-2 focus-visible:outline-focus-ring',
                                    currentTheme === mode.value && 'bg-surface text-fg ring-1 ring-line'
                                )}>
                                <mode.icon class="size-3.5" />
                                {mode.label}
                            </button>
                        {/each}
                    </div>
                </div>
                <div class="flex min-h-0 flex-col gap-3 overflow-y-auto p-3">
                    {#each groups as group (group.mode)}
                        <div
                            role="radiogroup"
                            aria-label={group.label}
                            class="flex flex-col gap-0.5">
                            <span class="px-1 pb-1 text-3xs font-semibold tracking-wide text-fg-muted uppercase">
                                {group.label}
                            </span>
                            {#each group.schemes as scheme (scheme.id)}
                                <button
                                    type="button"
                                    role="radio"
                                    aria-checked={group.selected === scheme.id}
                                    onclick={() => themeStore.setScheme(scheme.id)}
                                    class={cn(
                                        'flex cursor-pointer items-center gap-2 rounded-sm px-1.5 py-1 text-left text-xs text-fg-secondary transition-colors hover:bg-surface-hover hover:text-fg focus-visible:outline-2 focus-visible:outline-focus-ring',
                                        group.selected === scheme.id && 'text-fg'
                                    )}>
                                    <SchemeSwatch palette={scheme.palette} />
                                    <span class="min-w-0 flex-1 truncate">{scheme.name}</span>
                                    {#if group.selected === scheme.id}
                                        <Check class="size-3.5 shrink-0 text-fg-accent" />
                                    {/if}
                                </button>
                            {/each}
                        </div>
                    {/each}
                </div>
            </div>
        {/if}
    </div>
</div>
