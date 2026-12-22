// SPDX-FileCopyrightText: 2026 Farhan Kurnia Pratama
//
// SPDX-License-Identifier: AGPL-3.0-only

const pad = (value: number) => String(value).padStart(2, '0');

export function localInputValue(iso: string | null, now?: number): string {
    const date = new Date(iso ?? now ?? Number.NaN);
    if (Number.isNaN(date.getTime())) return '';
    return `${date.getFullYear()}-${pad(date.getMonth() + 1)}-${pad(date.getDate())}T${pad(date.getHours())}:${pad(date.getMinutes())}`;
}

export function publishAtFromInput(value: string): string | null {
    if (!/^\d{4}-\d{2}-\d{2}T\d{2}:\d{2}$/.test(value)) return null;
    const date = new Date(value);
    return Number.isNaN(date.getTime()) ? null : date.toISOString();
}

export function publishAtError(value: string, now = Date.now()): string {
    if (!value) return '';
    const iso = publishAtFromInput(value);
    if (!iso) return 'Enter a valid date and time.';
    return Date.parse(iso) <= now ? 'Choose a time in the future.' : '';
}

export function localTimeZone(): string {
    return Intl.DateTimeFormat().resolvedOptions().timeZone;
}
