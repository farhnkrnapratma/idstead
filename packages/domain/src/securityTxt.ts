// SPDX-FileCopyrightText: 2026 Farhan Kurnia Pratama
//
// SPDX-License-Identifier: AGPL-3.0-only

export const SECURITY_TXT_LIFETIME_DAYS = 180;

export interface SecurityTxtInput {
    siteUrl: string;
    email: string;
    encryption: boolean;
    policy: boolean;
    now: Date;
}

export function securityTxtExpires(now: Date): string {
    const day = Date.UTC(now.getUTCFullYear(), now.getUTCMonth(), now.getUTCDate());
    return new Date(day + SECURITY_TXT_LIFETIME_DAYS * 86_400_000).toISOString();
}

export function securityTxt({ siteUrl, email, encryption, policy, now }: SecurityTxtInput): string {
    return [
        `Contact: mailto:${email}`,
        `Expires: ${securityTxtExpires(now)}`,
        ...(encryption ? [`Encryption: ${siteUrl}/pgp.asc`] : []),
        ...(policy ? [`Policy: ${siteUrl}/security`] : []),
        'Preferred-Languages: en',
        `Canonical: ${siteUrl}/.well-known/security.txt`,
        ''
    ].join('\n');
}
