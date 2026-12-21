// SPDX-FileCopyrightText: 2026 Farhan Kurnia Pratama
//
// SPDX-License-Identifier: AGPL-3.0-only

import { defineConfig } from 'cf/config';
import { workerFromWrangler } from '../../tooling/cloudflareConfig.ts';

export default defineConfig(() => ({
    worker: workerFromWrangler(new URL('./wrangler.jsonc', import.meta.url))
}));
