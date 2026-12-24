// SPDX-FileCopyrightText: 2026 Farhan Kurnia Pratama
//
// SPDX-License-Identifier: AGPL-3.0-only

import { describe, expect, test } from 'bun:test';
import { basename, dirname, join } from 'node:path';
import { mdrsWasmPlugin } from '../tooling/vite/mdrs-wasm-plugin.ts';

type Hooks = {
    configResolved(config: { command: string }): void;
    resolveId(id: string, importer: string | undefined, options?: { ssr?: boolean }): unknown;
    load(
        this: { emitFile(file: { fileName: string; source: Uint8Array }): void },
        id: string
    ): unknown;
    renderChunk(code: string, chunk: { fileName: string }): { code: string } | undefined;
};

const packageDir = dirname(Bun.resolveSync('@mdrs/core/package.json', import.meta.dir));
const sanitizerId = `\0mdrs-wasm:${join(packageDir, 'wasm/mdrs_sanitize_bg.wasm')}`;

function plugin(command: 'build' | 'serve') {
    const hooks = mdrsWasmPlugin() as unknown as Hooks;
    hooks.configResolved({ command });
    return hooks;
}

describe('mdrs WebAssembly plugin', () => {
    test('resolves the engine modules only for server code', () => {
        const hooks = plugin('build');
        const resolved = hooks.resolveId('@mdrs/core/wasm', undefined, { ssr: true });
        expect(resolved).toStartWith('\0mdrs-wasm:');
        expect(hooks.resolveId('@mdrs/core/wasm', undefined, { ssr: false })).toBeUndefined();
        expect(hooks.resolveId('@mdrs/core/wasm?url', undefined, {})).toBeUndefined();
        expect(hooks.resolveId('@mdrs/core/lazy', undefined, { ssr: true })).toBeUndefined();
    });

    test('gives server code an empty browser URL so no second engine copy is bundled', () => {
        const hooks = plugin('build');
        const id = hooks.resolveId('@mdrs/core/sanitize/wasm?url', undefined, { ssr: true });
        expect(hooks.load.call({ emitFile() {} }, String(id))).toBe("export default '';");
    });

    test('emits the module as an asset when building', () => {
        const hooks = plugin('build');
        const id = sanitizerId;
        const emitted: { fileName: string; source: Uint8Array }[] = [];
        const code = hooks.load.call({ emitFile: file => emitted.push(file) }, id);
        const name = basename(sanitizerId);
        expect(emitted.map(file => file.fileName)).toEqual([name]);
        expect(new WebAssembly.Module(emitted[0].source)).toBeInstanceOf(WebAssembly.Module);
        expect(code).toBe(`import module from '__mdrs_wasm__/${name}'; export default module;`);
        expect(hooks.resolveId(`__mdrs_wasm__/${name}`, undefined, { ssr: true })).toEqual({
            id: `__mdrs_wasm__/${name}`,
            external: true
        });
    });

    test('inlines a compiled module in dev', async () => {
        const hooks = plugin('serve');
        const code = String(hooks.load.call({ emitFile() {} }, sanitizerId));
        expect(code).not.toContain('node:fs');
        const module = await import(`data:text/javascript,${encodeURIComponent(code)}`);
        expect(module.default).toBeInstanceOf(WebAssembly.Module);
        expect(hooks.load.call({ emitFile() {} }, 'other.ts')).toBeUndefined();
    });

    test('rewrites asset references relative to each chunk', () => {
        const hooks = plugin('build');
        const code = "import a from '__mdrs_wasm__/mdrs_bg.wasm';";
        expect(hooks.renderChunk(code, { fileName: 'index.js' })?.code).toBe(
            "import a from './mdrs_bg.wasm';"
        );
        expect(hooks.renderChunk(code, { fileName: 'chunks/x.js' })?.code).toBe(
            "import a from '../mdrs_bg.wasm';"
        );
        expect(hooks.renderChunk('export {}', { fileName: 'index.js' })).toBeUndefined();
    });
});
