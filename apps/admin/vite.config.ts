// SPDX-FileCopyrightText: 2026 Farhan Kurnia Pratama
//
// SPDX-License-Identifier: AGPL-3.0-only

import { fileURLToPath } from 'node:url';
import { defineConfig } from 'vite';
import tailwindcss from '@tailwindcss/vite';
import adapter from '@sveltejs/adapter-cloudflare';
import { sveltekit } from '@sveltejs/kit/vite';
import { sentrySvelteKit } from '@sentry/sveltekit/vite';
import { bundledOpenTelemetryApiPlugin } from '../../tooling/vite/opentelemetry-api-plugin.ts';
import { mdrsWasmPlugin } from '../../tooling/vite/mdrs-wasm-plugin.ts';
import { webpWasmPlugin } from '../../tooling/vite/webp-wasm-plugin.ts';

const ENV_DIR = '../..';
const LOCAL_STATE = '../../.wrangler/state';

export default defineConfig({
    envDir: ENV_DIR,
    plugins: [
        mdrsWasmPlugin(),
        webpWasmPlugin(),
        bundledOpenTelemetryApiPlugin(),
        sentrySvelteKit({
            adapter: 'other',
            authToken: process.env.SENTRY_AUTH_TOKEN,
            telemetry: false,
            sourcemaps: { delete: true }
        }),
        tailwindcss(),
        sveltekit({
            compilerOptions: {
                runes: ({ filename }) =>
                    filename.split(/[/\\]/).includes('node_modules') ? undefined : true
            },
            adapter: adapter({ persistState: { path: LOCAL_STATE } }),
            env: { dir: ENV_DIR },
            csp: { mode: 'hash', directives: { 'script-src': ['self'] } },
            tracing: { server: true }
        })
    ],
    resolve: {
        alias: [
            {
                find: /^openpgp$/,
                replacement: fileURLToPath(
                    new URL('../../node_modules/openpgp/dist/openpgp.min.mjs', import.meta.url)
                )
            }
        ]
    },
    server: { fs: { allow: ['../../packages/ui/src/fonts'] } },
    ssr: { noExternal: ['@lucide/svelte', '@mdrs/core', '@idstead/domain', '@idstead/data'] }
});
