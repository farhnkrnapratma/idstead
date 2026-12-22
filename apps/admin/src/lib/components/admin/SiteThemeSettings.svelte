<!--
SPDX-FileCopyrightText: 2026 Farhan Kurnia Pratama

SPDX-License-Identifier: AGPL-3.0-only
-->

<script lang="ts">
    import { onMount } from 'svelte';
    import { Pencil, Plus, Trash } from '@lucide/svelte';
    import {
        BASE16_SLOT_ROLES,
        BASE16_SLOTS,
        CUSTOM_SCHEME_LIMIT,
        customSchemeId,
        findScheme,
        normalizeHex,
        parseBase16Yaml,
        schemeCatalog,
        SCHEME_NAME_MAX,
        THEME_DEFAULT,
        type Base16Palette,
        type ColorScheme,
        type SchemeMode,
        type ThemeSettings
    } from '@idstead/domain/colorSchemes.ts';
    import Button from '@idstead/ui/components/Button.svelte';
    import Card from '@idstead/ui/components/Card.svelte';
    import Dropdown from '@idstead/ui/components/Dropdown.svelte';
    import ErrorState from '@idstead/ui/components/ErrorState.svelte';
    import FieldMessage from '@idstead/ui/components/FieldMessage.svelte';
    import FormActions from '@idstead/ui/components/FormActions.svelte';
    import IconButton from '@idstead/ui/components/IconButton.svelte';
    import Input from '@idstead/ui/components/Input.svelte';
    import LoadingState from '@idstead/ui/components/LoadingState.svelte';
    import SchemeSwatch from '@idstead/ui/components/SchemeSwatch.svelte';
    import Textarea from '@idstead/ui/components/Textarea.svelte';
    import FormSection from '@idstead/ui/layout/FormSection.svelte';
    import { themeStore } from '@idstead/ui/stores/themeStore.svelte.ts';
    import { toastStore } from '@idstead/ui/stores/toastStore.svelte.ts';
    import { adminFetch, adminRequest } from '#app/adminClient.ts';

    interface Draft {
        editing: string | null;
        name: string;
        mode: SchemeMode;
        palette: Base16Palette;
        yaml: string;
    }

    let loading = $state(true);
    let loadError = $state('');
    let saving = $state(false);
    let fieldError = $state('');
    let settings = $state<ThemeSettings>(THEME_DEFAULT);
    let draft = $state<Draft | null>(null);
    let draftError = $state('');

    const catalog = $derived(schemeCatalog(settings.custom));
    const options = (mode: SchemeMode) =>
        catalog
            .filter(scheme => scheme.mode === mode)
            .map(scheme => ({ value: scheme.id, label: scheme.name }));
    const startOptions = $derived(catalog.map(scheme => ({ value: scheme.id, label: scheme.name })));

    async function load() {
        loading = true;
        loadError = '';
        try {
            settings = (await adminRequest<{ theme: ThemeSettings }>('site-settings/theme')).theme;
        } catch (error) {
            loadError = error instanceof Error ? error.message : 'Could not load the settings.';
        } finally {
            loading = false;
        }
    }

    onMount(() => {
        void load();
    });

    function startDraft(scheme: ColorScheme, editing: string | null) {
        draft = {
            editing,
            name: editing ? scheme.name : '',
            mode: scheme.mode,
            palette: { ...scheme.palette },
            yaml: ''
        };
        draftError = '';
    }

    function copyFrom(id: string) {
        const scheme = findScheme(id, settings.custom);
        if (draft && scheme) {
            draft.palette = { ...scheme.palette };
            draft.mode = scheme.mode;
        }
    }

    function importYaml() {
        if (!draft) return;
        const parsed = parseBase16Yaml(draft.yaml);
        const found = Object.keys(parsed.palette).length;
        if (!found) {
            draftError = 'No base00–base0F colors were found.';
            return;
        }
        draft.palette = { ...draft.palette, ...parsed.palette };
        if (parsed.mode) draft.mode = parsed.mode;
        if (parsed.name && !draft.name) draft.name = parsed.name;
        draftError = found < BASE16_SLOTS.length ? `Imported ${found} of 16 colors.` : '';
    }

    function setColor(slot: keyof Base16Palette, value: string) {
        const hex = normalizeHex(value);
        if (draft && hex) draft.palette[slot] = hex;
    }

    function applyDraft() {
        if (!draft) return;
        const name = draft.name.trim();
        if (!name) {
            draftError = 'Enter a name.';
            return;
        }
        const id = draft.editing ?? customSchemeId(name);
        if (!draft.editing && findScheme(id, settings.custom)) {
            draftError = 'A theme with this name already exists.';
            return;
        }
        const scheme: ColorScheme = { id, name, mode: draft.mode, palette: { ...draft.palette } };
        const custom = draft.editing
            ? settings.custom.map(entry => (entry.id === id ? scheme : entry))
            : [...settings.custom, scheme];
        const keep = (mode: SchemeMode) =>
            findScheme(settings[mode], custom)?.mode === mode ? settings[mode] : THEME_DEFAULT[mode];
        settings = { light: keep('light'), dark: keep('dark'), custom };
        draft = null;
    }

    function remove(id: string) {
        const custom = settings.custom.filter(scheme => scheme.id !== id);
        settings = {
            light: settings.light === id ? THEME_DEFAULT.light : settings.light,
            dark: settings.dark === id ? THEME_DEFAULT.dark : settings.dark,
            custom
        };
        if (draft?.editing === id) draft = null;
    }

    async function save(event: SubmitEvent) {
        event.preventDefault();
        if (saving) return;
        saving = true;
        fieldError = '';
        try {
            const response = await adminFetch('/api/internal/admin/site-settings/theme', {
                method: 'POST',
                headers: { 'Content-Type': 'application/json' },
                body: JSON.stringify(settings)
            });
            const result = await response.json().catch(() => null);
            if (response.ok && result?.theme) {
                settings = result.theme;
                themeStore.configure(result.theme);
                toastStore.success('Theme settings saved.');
                return;
            }
            fieldError = result?.error?.message ?? 'The settings could not be saved.';
        } catch (error) {
            fieldError =
                error instanceof Error ? error.message : 'The settings could not be saved.';
        } finally {
            saving = false;
        }
    }
</script>

<FormSection
    title="Theme"
    titleClass="type-card-title"
    description="Choose the color schemes visitors see by default. Visitors can still pick another scheme in the theme menu. Code blocks, diagrams and the editor use the same colors."
    onsubmit={save}
    bare>
    {#if loading}
        <LoadingState
            variant="spinner"
            label="Loading theme settings..." />
    {:else if loadError}
        <ErrorState
            title="Couldn't load the theme settings"
            description={loadError}
            onRetry={load} />
    {:else}
        <div class="flex max-w-2xl flex-col gap-4">
            <div class="grid gap-4 sm:grid-cols-2">
                <Dropdown
                    id="theme-default-light"
                    label="Light theme"
                    value={settings.light}
                    options={options('light')}
                    fullWidth
                    onChange={value => (settings = { ...settings, light: value })} />
                <Dropdown
                    id="theme-default-dark"
                    label="Dark theme"
                    value={settings.dark}
                    options={options('dark')}
                    fullWidth
                    onChange={value => (settings = { ...settings, dark: value })} />
            </div>

            <div class="flex flex-col gap-2">
                <div class="flex items-center justify-between gap-2">
                    <span class="text-sm font-semibold text-fg">Custom themes</span>
                    <Button
                        type="outline"
                        size="sm"
                        disabled={settings.custom.length >= CUSTOM_SCHEME_LIMIT || !!draft}
                        onclick={() => startDraft(themeStore.scheme, null)}>
                        {#snippet leading()}<Plus class="size-3.5" />{/snippet}
                        Add theme
                    </Button>
                </div>
                {#if settings.custom.length === 0 && !draft}
                    <p class="text-xs text-fg-muted">
                        Add up to {CUSTOM_SCHEME_LIMIT} themes from a base16 palette.
                    </p>
                {/if}
                <ul class="flex flex-col gap-1">
                    {#each settings.custom as scheme (scheme.id)}
                        <li
                            class="flex items-center gap-3 rounded-md border border-line-subtle px-3 py-2">
                            <SchemeSwatch palette={scheme.palette} />
                            <span class="min-w-0 flex-1 truncate text-sm text-fg">{scheme.name}</span>
                            <span class="text-xs text-fg-muted capitalize">{scheme.mode}</span>
                            <IconButton
                                ariaLabel="Edit {scheme.name}"
                                tooltip="Edit"
                                size="xs"
                                variant="ghost"
                                disabled={!!draft}
                                onclick={() => startDraft(scheme, scheme.id)}>
                                <Pencil class="size-3.5" />
                            </IconButton>
                            <IconButton
                                ariaLabel="Delete {scheme.name}"
                                tooltip="Delete"
                                size="xs"
                                variant="ghost"
                                onclick={() => remove(scheme.id)}>
                                <Trash class="size-3.5" />
                            </IconButton>
                        </li>
                    {/each}
                </ul>
            </div>

            {#if draft}
                <Card
                    variant="bordered"
                    density="compact"
                    class="border-line-subtle! bg-surface!">
                    <div class="flex flex-col gap-4">
                        <div class="grid gap-4 sm:grid-cols-2">
                            <Input
                                id="theme-draft-name"
                                label="Name"
                                maxlength={SCHEME_NAME_MAX}
                                bind:value={draft.name}
                                fullWidth />
                            <Dropdown
                                id="theme-draft-mode"
                                label="Mode"
                                value={draft.mode}
                                options={[
                                    { value: 'light', label: 'Light' },
                                    { value: 'dark', label: 'Dark' }
                                ]}
                                fullWidth
                                onChange={value => draft && (draft.mode = value)} />
                        </div>
                        <Dropdown
                            id="theme-draft-start"
                            label="Copy colors from"
                            placeholder="Choose a theme"
                            searchable
                            options={startOptions}
                            fullWidth
                            onChange={copyFrom} />
                        <div class="flex flex-col gap-2">
                            <Textarea
                                id="theme-draft-yaml"
                                label="Base16 YAML"
                                rows={4}
                                placeholder={'palette:\n  base00: "#1f2430"\n  …'}
                                bind:value={draft.yaml} />
                            <div>
                                <Button
                                    type="outline"
                                    size="sm"
                                    disabled={!draft.yaml.trim()}
                                    onclick={importYaml}>
                                    Import colors
                                </Button>
                            </div>
                        </div>
                        <div class="grid gap-2 sm:grid-cols-2">
                            {#each BASE16_SLOTS as slot (slot)}
                                <label class="flex items-center gap-2 text-xs text-fg-secondary">
                                    <input
                                        type="color"
                                        value={draft.palette[slot]}
                                        oninput={event => setColor(slot, event.currentTarget.value)}
                                        class="size-7 shrink-0 cursor-pointer rounded-sm border border-line-subtle bg-transparent" />
                                    <span class="font-mono text-fg">{slot}</span>
                                    <span class="truncate">{BASE16_SLOT_ROLES[slot]}</span>
                                </label>
                            {/each}
                        </div>
                        <div class="flex items-center gap-3 text-xs text-fg-secondary">
                            <SchemeSwatch palette={draft.palette} />
                            Preview
                        </div>
                        {#if draftError}<FieldMessage message={draftError} />{/if}
                        <div class="flex gap-2">
                            <Button
                                size="sm"
                                onclick={applyDraft}>
                                {draft.editing ? 'Update theme' : 'Add to list'}
                            </Button>
                            <Button
                                type="ghost"
                                size="sm"
                                onclick={() => (draft = null)}>
                                Cancel
                            </Button>
                        </div>
                    </div>
                </Card>
            {/if}
            {#if fieldError}<FieldMessage message={fieldError} />{/if}
        </div>
    {/if}
    {#snippet actions()}
        <FormActions class="mt-0">
            <Button
                htmlType="submit"
                size="md"
                isLoading={saving}
                disabled={saving || loading || !!loadError || !!draft}>
                Save
            </Button>
        </FormActions>
    {/snippet}
</FormSection>
