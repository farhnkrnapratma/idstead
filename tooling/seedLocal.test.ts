// SPDX-FileCopyrightText: 2026 Farhan Kurnia Pratama
//
// SPDX-License-Identifier: AGPL-3.0-only

import { Database } from 'bun:sqlite';
import { expect, test } from 'bun:test';
import { mkdirSync, mkdtempSync, readdirSync, readFileSync, rmSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import {
    contentTables,
    emptyDatabase,
    localBucketName,
    SEED_POST_PATH,
    seedDatabase
} from './seedLocal.ts';
import { localResumeDocument } from './localResumeFixture.ts';

function migratedDatabase() {
    const db = new Database(':memory:');
    const dir = join(import.meta.dir, '../packages/data/d1/migrations');
    for (const file of readdirSync(dir)
        .filter(name => name.endsWith('.sql'))
        .sort()) {
        db.run(readFileSync(join(dir, file), 'utf8'));
    }
    return db;
}

const COUNTS = {
    posts: 4,
    comments: 40,
    reports: 10,
    feedback: 30,
    views: 200,
    activity: 50,
    subscribers: 25
};

const count = (db: Database, table: string) =>
    (db.query(`SELECT count(*) AS n FROM ${table}`).get() as { n: number }).n;

test('seedDatabase fills every activity table with consistent rows', () => {
    const db = migratedDatabase();
    seedDatabase(db, COUNTS, 7, Date.UTC(2026, 10, 22));
    expect(count(db, 'db_posts')).toBe(4);
    expect(count(db, 'db_comments')).toBe(40);
    expect(count(db, 'db_comment_reports')).toBe(10);
    expect(count(db, 'db_feedback_events')).toBe(30);
    expect(count(db, 'db_views')).toBe(200);
    expect(count(db, 'db_activity_log')).toBe(50);
    const expected = (
        db
            .query(
                `SELECT (SELECT count(*) FROM db_comments WHERE is_admin = 0)
                      + (SELECT count(*) FROM db_comment_reports)
                      + (SELECT count(*) FROM db_feedback_events) AS n`
            )
            .get() as { n: number }
    ).n;
    expect(count(db, 'db_admin_notifications')).toBe(expected);
    expect(count(db, 'db_subscribers')).toBe(25);
    expect(db.query('PRAGMA foreign_key_check').all()).toEqual([]);
    const stats = db.query('SELECT sum(view_count) AS views FROM db_post_stats').get() as {
        views: number;
    };
    expect(stats.views).toBe(200);
});

test('emptyDatabase clears every content table', () => {
    const db = migratedDatabase();
    seedDatabase(db, COUNTS);
    emptyDatabase(db);
    for (const table of contentTables(db)) expect(count(db, table)).toBe(0);
});

test('seedDatabase adds one public profile and points new posts at the stored seed body', () => {
    const db = migratedDatabase();
    seedDatabase(db, COUNTS);
    seedDatabase(db, COUNTS, 8);
    expect(count(db, 'db_profiles')).toBe(1);
    const profile = db
        .query(
            `SELECT p.email, p.avatar_version, p.banner_version, v.kind, v.profile_id = p.id AS owned
             FROM db_profiles p JOIN db_identity_versions v ON v.id = p.avatar_version`
        )
        .get() as Record<string, unknown>;
    expect(profile).toMatchObject({ email: 'author@example.com', kind: 'identity', owned: 1 });
    expect(profile.banner_version).toBe(profile.avatar_version);
    expect(
        db
            .query('SELECT filename, file_url, hash, version FROM db_documents WHERE is_active = 1')
            .all()
    ).toEqual([
        {
            filename: localResumeDocument().filename,
            file_url: localResumeDocument().url,
            hash: localResumeDocument().sha256,
            version: '1.0'
        }
    ]);
    expect(
        db.query('SELECT DISTINCT storage_path FROM db_posts').all() as { storage_path: string }[]
    ).toEqual([{ storage_path: SEED_POST_PATH }]);
    expect(db.query('PRAGMA foreign_key_check').all()).toEqual([]);
});

test('seedDatabase keeps an existing profile', () => {
    const db = migratedDatabase();
    seedDatabase(db, COUNTS);
    db.run("UPDATE db_profiles SET email = 'owner@example.com'");
    seedDatabase(db, COUNTS, 8);
    expect(db.query('SELECT email FROM db_profiles').all()).toEqual([
        { email: 'owner@example.com' }
    ]);
});

test('localBucketName reads the ASSET_BUCKET binding from the rendered web config', () => {
    const root = mkdtempSync(join(tmpdir(), 'seed-bucket-'));
    try {
        mkdirSync(join(root, 'apps/web'), { recursive: true });
        const config = join(root, 'apps/web/wrangler.jsonc');
        writeFileSync(
            config,
            '{ "r2_buckets": [{ "binding": "OTHER", "bucket_name": "x" }, { "binding": "ASSET_BUCKET", "bucket_name": "idstead-assets" }] }'
        );
        expect(localBucketName(root)).toBe('idstead-assets');
        writeFileSync(config, '{ "r2_buckets": [] }');
        expect(() => localBucketName(root)).toThrow('has no ASSET_BUCKET binding');
    } finally {
        rmSync(root, { recursive: true, force: true });
    }
});
