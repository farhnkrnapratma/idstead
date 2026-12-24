// SPDX-FileCopyrightText: 2026 Farhan Kurnia Pratama
//
// SPDX-License-Identifier: MIT OR Apache-2.0

import { load, sanitizeHtml } from '@mdrs/core/sanitize';
import url from '@mdrs/core/sanitize/wasm?url';

let failed = false;

export async function loadMdrsSanitizer(): Promise<void> {
    try {
        await load(url);
        failed = false;
    } catch (error) {
        failed = true;
        throw error;
    }
}

export const mdrsSanitizerFailed = (): boolean => failed;

export function sanitizeMdrsHtml(html: string): string {
    try {
        return sanitizeHtml(html);
    } catch {
        return '';
    }
}
