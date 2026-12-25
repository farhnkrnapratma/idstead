// SPDX-FileCopyrightText: 2026 Farhan Kurnia Pratama
//
// SPDX-License-Identifier: AGPL-3.0-only

import { expect, test } from 'bun:test';
import { createHash } from 'node:crypto';
import { parseResumeVersion } from '../packages/lib/src/resumeVersion.ts';
import { localResumeDocument, localResumePdf, localResumePort } from './localResumeFixture.ts';

test('localResumePort defaults to 8790 and reads RESUME_FIXTURE_PORT', () => {
    expect(localResumePort({})).toBe(8790);
    expect(localResumePort({ RESUME_FIXTURE_PORT: '9123' })).toBe(9123);
    for (const value of ['', 'abc', '0', '65536', '80.5'])
        expect(() => localResumePort({ RESUME_FIXTURE_PORT: value })).toThrow(
            'RESUME_FIXTURE_PORT must be a port number'
        );
});

test('localResumePdf is a one-page PDF whose cross-reference offsets point at its objects', () => {
    const pdf = new TextDecoder().decode(localResumePdf());
    expect(pdf.startsWith('%PDF-1.4\n')).toBe(true);
    expect(pdf.endsWith('%%EOF\n')).toBe(true);
    const start = Number(pdf.match(/startxref\n(\d+)/)?.[1]);
    expect(pdf.slice(start, start + 4)).toBe('xref');
    const offsets = [...pdf.matchAll(/(\d{10}) 00000 n /g)].map(match => Number(match[1]));
    expect(offsets).toHaveLength(5);
    offsets.forEach((offset, index) => {
        expect(pdf.slice(offset).startsWith(`${index + 1} 0 obj`)).toBe(true);
    });
    const [, length, stream] =
        pdf.match(/<< \/Length (\d+) >>\nstream\n([\s\S]*?)\nendstream/) ?? [];
    expect(Number(length)).toBe(stream.length);
});

test('localResumeDocument names, hashes and locates the generated PDF', () => {
    const document = localResumeDocument({ RESUME_FIXTURE_PORT: '9123' });
    const sha256 = createHash('sha256').update(localResumePdf()).digest('hex');
    expect(document.sha256).toBe(sha256);
    expect(document.filename).toBe(`Resume-Seed-${sha256.slice(0, 8)}-v1.0.pdf`);
    expect(parseResumeVersion(document.filename)).toEqual({ major: 1, minor: 0 });
    expect(document.url).toBe(`http://127.0.0.1:9123/resume/${document.filename}`);
});
