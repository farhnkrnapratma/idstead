// SPDX-FileCopyrightText: 2026 Farhan Kurnia Pratama
//
// SPDX-License-Identifier: AGPL-3.0-only

import engine from '@mdrs/core/wasm';
import sanitizer from '@mdrs/core/sanitize/wasm';
import { load as loadEngine } from '@mdrs/core/lazy';
import { load as loadSanitizer } from '@mdrs/core/sanitize';

export async function loadMdrs(): Promise<void> {
    await Promise.all([loadEngine(engine), loadSanitizer(sanitizer)]);
}
