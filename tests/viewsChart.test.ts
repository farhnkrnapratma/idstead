// SPDX-FileCopyrightText: 2026 Farhan Kurnia Pratama
//
// SPDX-License-Identifier: AGPL-3.0-only

import { afterEach, expect, test } from 'bun:test';
import { flushSync, mount, unmount } from 'svelte';

const ViewsChart = (
    (await import('../apps/admin/src/lib/components/admin/ViewsChart.svelte')) as { default: never }
).default;

const mounted: object[] = [];

afterEach(() => {
    for (const instance of mounted.splice(0)) void unmount(instance);
    document.body.innerHTML = '';
});

test('keeps the range picker when the selected range has no views', () => {
    const picked: string[] = [];
    mounted.push(
        mount(ViewsChart, {
            target: document.body,
            props: {
                data: [{ bucket: '2026-01-01T00:00:00.000Z', views: 0 }],
                timeZone: 'UTC',
                range: '7d',
                onRangeChange: (range: string) => picked.push(range)
            } as never
        })
    );
    flushSync();
    expect(document.querySelector('[aria-label="Chart type"]')).toBeNull();
    const group = document.querySelector('[aria-label="Views range"]');
    const labels = [...(group?.querySelectorAll('button') ?? [])].map(button =>
        button.textContent?.trim()
    );
    expect(labels).toEqual(['24h', '7d', '30d', '90d', '1y']);
    [...(group?.querySelectorAll('button') ?? [])]
        .find(button => button.textContent?.trim() === '30d')
        ?.click();
    expect(picked).toEqual(['30d']);
});
