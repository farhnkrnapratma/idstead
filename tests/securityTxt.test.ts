// SPDX-FileCopyrightText: 2026 Farhan Kurnia Pratama
//
// SPDX-License-Identifier: AGPL-3.0-only

import { describe, expect, test } from 'bun:test';
import {
    SECURITY_TXT_LIFETIME_DAYS,
    securityTxt,
    securityTxtExpires
} from '../packages/domain/src/securityTxt.ts';

const fields = (body: string) =>
    body
        .trim()
        .split('\n')
        .map(line => line.split(': ', 2) as [string, string]);

describe('security.txt', () => {
    test('lists every field in RFC 9116 form', () => {
        const body = securityTxt({
            siteUrl: 'https://example.com',
            email: 'security@example.com',
            encryption: true,
            policy: true,
            now: new Date('2026-12-25T13:45:00Z')
        });
        expect(body.endsWith('\n')).toBe(true);
        expect(fields(body)).toEqual([
            ['Contact', 'mailto:security@example.com'],
            ['Expires', '2027-06-23T00:00:00.000Z'],
            ['Encryption', 'https://example.com/pgp.asc'],
            ['Policy', 'https://example.com/security'],
            ['Preferred-Languages', 'en'],
            ['Canonical', 'https://example.com/.well-known/security.txt']
        ]);
    });

    test('leaves out the key and policy when the site publishes neither', () => {
        const names = fields(
            securityTxt({
                siteUrl: 'https://example.com',
                email: 'a@example.com',
                encryption: false,
                policy: false,
                now: new Date()
            })
        ).map(([name]) => name);
        expect(names).toEqual(['Contact', 'Expires', 'Preferred-Languages', 'Canonical']);
    });

    test('expires in the future, within a year, and stays the same all day', () => {
        const now = new Date();
        const expires = new Date(securityTxtExpires(now)).getTime();
        expect(expires).toBeGreaterThan(now.getTime());
        expect(expires - now.getTime()).toBeLessThan(365 * 86_400_000);
        expect(SECURITY_TXT_LIFETIME_DAYS).toBeLessThan(365);
        expect(securityTxtExpires(new Date('2026-12-25T00:00:00Z'))).toBe(
            securityTxtExpires(new Date('2026-12-25T23:59:59Z'))
        );
    });
});
