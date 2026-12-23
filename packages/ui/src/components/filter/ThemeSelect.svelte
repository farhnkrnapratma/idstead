<!--
SPDX-FileCopyrightText: 2026 Farhan Kurnia Pratama

SPDX-License-Identifier: AGPL-3.0-only
-->

<script lang="ts">
    import { untrack } from 'svelte';
    import { buttonKey } from '../../shortcuts.ts';
    import { Moon, Sun, SunMoon } from '@lucide/svelte';
    import type { SchemeMode } from '@idstead/domain/colorSchemes.ts';
    import { portal } from '../../utils/attachments';
    import { cn } from '../../utils/cn';
    import { popoverPosition } from '../../utils/popoverPosition';
    import Dropdown from '../Dropdown.svelte';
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
        { mode: 'light', label: 'Light theme' },
        { mode: 'dark', label: 'Dark theme' }
    ];

    let isOpen = $state(false);
    let openPickers = $state(0);
    let containerRef: HTMLDivElement | undefined = $state();
    let popoverRef: HTMLDivElement | undefined = $state();

    const currentTheme = $derived(themeStore.current || theme);
    const currentMode = $derived(MODES.find(mode => mode.value === currentTheme) ?? MODES[2]);
    const groups = $derived(
        GROUPS.map(group => ({
            ...group,
            selected: themeStore.schemeFor(group.mode),
            options: themeStore.catalog
                .filter(scheme => scheme.mode === group.mode)
                .map(scheme => ({ value: scheme.id, label: scheme.name }))
        }))
    );
    const tooltipText = $derived(`Theme: ${currentMode.label}, ${themeStore.scheme.name}`);

    const modalShortcutScope = () => {
        untrack(() => shortcutStore.pushScope(SHORTCUT_SCOPE, true));
        return () => untrack(() => shortcutStore.popScope(SHORTCUT_SCOPE));
    };

    function close() {
        isOpen = false;
        openPickers = 0;
    }

    function setMode(value: Theme) {
        if (onThemeChange) onThemeChange(value);
        else themeStore.apply(value);
    }

    function handleWindowPointerDown(event: PointerEvent) {
        const target = event.target as Node;
        if (
            isOpen &&
            !openPickers &&
            containerRef &&
            !containerRef.contains(target) &&
            !popoverRef?.contains(target)
        )
            close();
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
            onclick={() => (isOpen ? close() : (isOpen = true))}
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
                {@attach node => {
                    popoverRef = node;
                    return () => {
                        popoverRef = undefined;
                    };
                }}
                {@attach portal()}
                {@attach modalShortcutScope}
                {@attach popoverPosition({
                    placement: dropdownDirection === 'up' ? 'top-end' : 'bottom-end',
                    offset: 8,
                    padding: 8,
                    strategy: 'fixed',
                    anchor: containerRef
                })}
                class="fixed z-70 flex w-72 max-w-[calc(100vw-1.5rem)] flex-col popover-surface leading-normal">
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
                <div class="flex flex-col gap-4 p-3">
                    {#each groups as group (group.mode)}
                        <div class="flex flex-col gap-2">
                            <span
                                class="text-3xs font-semibold tracking-wide text-fg-muted uppercase">
                                {group.label}
                            </span>
                            <SchemeSwatch
                                palette={group.selected.palette}
                                size="lg" />
                            <Dropdown
                                id="theme-{group.mode}"
                                ariaLabel={group.label}
                                value={group.selected.id}
                                options={group.options}
                                searchable
                                fullWidth
                                size="sm"
                                onOpenChange={open => (openPickers += open ? 1 : -1)}
                                onChange={value => themeStore.setScheme(value)} />
                        </div>
                    {/each}
                </div>
            </div>
        {/if}
    </div>
</div>
