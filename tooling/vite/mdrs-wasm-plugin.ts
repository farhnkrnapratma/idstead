// SPDX-FileCopyrightText: 2026 Farhan Kurnia Pratama
//
// SPDX-License-Identifier: AGPL-3.0-only

import { readFileSync } from 'node:fs';
import { createRequire } from 'node:module';
import { basename, posix } from 'node:path';
import type { Plugin } from 'vite';

const SPECIFIERS = ['@mdrs/core/wasm', '@mdrs/core/sanitize/wasm'];
const PREFIX = '\0mdrs-wasm:';
const EXTERNAL = '__mdrs_wasm__/';
const SERVER_URL = '\0mdrs-wasm-url';

export function mdrsWasmPlugin(): Plugin {
    const require = createRequire(import.meta.url);
    let building = false;
    return {
        name: 'mdrs-wasm',
        enforce: 'pre',
        configResolved(config) {
            building = config.command === 'build';
        },
        resolveId(id, _importer, options) {
            if (id.startsWith(EXTERNAL)) return { id, external: true };
            if (!options?.ssr) return;
            if (SPECIFIERS.includes(id)) return `${PREFIX}${require.resolve(id)}`;
            if (SPECIFIERS.some(specifier => id === `${specifier}?url`)) return SERVER_URL;
        },
        load(id) {
            if (id === SERVER_URL) return "export default '';";
            if (!id.startsWith(PREFIX)) return;
            const file = id.slice(PREFIX.length);
            if (!building)
                return `export default new WebAssembly.Module(Uint8Array.from(atob(${JSON.stringify(readFileSync(file).toString('base64'))}), c => c.charCodeAt(0)));`;
            this.emitFile({ type: 'asset', fileName: basename(file), source: readFileSync(file) });
            return `import module from '${EXTERNAL}${basename(file)}'; export default module;`;
        },
        renderChunk(code, chunk) {
            if (!code.includes(EXTERNAL)) return;
            const dir = posix.dirname(chunk.fileName);
            return {
                code: code.replace(/__mdrs_wasm__\/([\w.-]+\.wasm)/g, (_match, name: string) => {
                    const path = posix.relative(dir, name);
                    return path.startsWith('.') ? path : `./${path}`;
                }),
                map: null
            };
        }
    };
}
