// SPDX-FileCopyrightText: 2026 Farhan Kurnia Pratama
//
// SPDX-License-Identifier: AGPL-3.0-only

import type { BeforeNavigate } from '$app/navigation';

export function loadFullPageWithoutSanitizer(
    { to, willUnload, cancel }: Pick<BeforeNavigate, 'to' | 'willUnload' | 'cancel'>,
    sanitizerFailed: boolean,
    assign: (url: URL) => void = url => location.assign(url)
): void {
    if (!sanitizerFailed || willUnload || !to?.url) return;
    cancel();
    assign(to.url);
}
