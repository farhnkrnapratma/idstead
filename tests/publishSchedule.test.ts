// SPDX-FileCopyrightText: 2026 Farhan Kurnia Pratama
//
// SPDX-License-Identifier: AGPL-3.0-only

import { describe, expect, test } from 'bun:test';
import {
    localInputValue,
    localTimeZone,
    publishAtError,
    publishAtFromInput
} from '../apps/admin/src/lib/publishSchedule.ts';

describe('publish schedule fields', () => {
    test('round-trips a stored instant through the local date and time input', () => {
        const iso = '2026-12-24T02:30:00.000Z';
        const local = localInputValue(iso);
        expect(local).toMatch(/^\d{4}-\d{2}-\d{2}T\d{2}:\d{2}$/);
        expect(publishAtFromInput(local)).toBe(iso);
        expect(localInputValue(null)).toBe('');
        expect(localInputValue(null, Date.parse(iso))).toBe(local);
        expect(localInputValue('nope')).toBe('');
    });

    test('rejects malformed and past times', () => {
        const now = Date.parse('2026-12-22T00:00:00.000Z');
        expect(publishAtFromInput('')).toBeNull();
        expect(publishAtFromInput('2026-13-45T99:99')).toBeNull();
        expect(publishAtError('', now)).toBe('');
        expect(publishAtError('soon', now)).toBe('Enter a valid date and time.');
        expect(publishAtError(localInputValue('2026-12-21T00:00:00.000Z'), now)).toBe(
            'Choose a time in the future.'
        );
        expect(publishAtError(localInputValue('2026-12-23T00:00:00.000Z'), now)).toBe('');
        expect(localTimeZone()).toBeTruthy();
    });
});
