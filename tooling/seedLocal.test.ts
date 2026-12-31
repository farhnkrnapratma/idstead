// SPDX-FileCopyrightText: 2026 Farhan Kurnia Pratama
//
// SPDX-License-Identifier: AGPL-3.0-only

import { Database } from 'bun:sqlite';
import { expect, spyOn, test } from 'bun:test';
import {
    existsSync,
    mkdirSync,
    mkdtempSync,
    readdirSync,
    readFileSync,
    rmSync,
    writeFileSync
} from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import {
    contentTables,
    emptyDatabase,
    localBucketName,
    SEED_POST_MARKDOWN,
    SEED_POST_PATH,
    seedDatabase,
    storeSeedPost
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

function seedRoot() {
    const root = mkdtempSync(join(tmpdir(), 'seed-r2-'));
    mkdirSync(join(root, 'apps/web'), { recursive: true });
    writeFileSync(
        join(root, 'apps/web/wrangler.jsonc'),
        '{ "r2_buckets": [{ "binding": "ASSET_BUCKET", "bucket_name": "idstead-assets" }] }'
    );
    return root;
}

test('storeSeedPost skips local R2 when no post uses the seed body', () => {
    const root = seedRoot();
    const spawn = spyOn(Bun, 'spawnSync');
    try {
        expect(storeSeedPost(migratedDatabase(), root)).toBe(false);
        expect(spawn).not.toHaveBeenCalled();
    } finally {
        spawn.mockRestore();
        rmSync(root, { recursive: true, force: true });
    }
});

test('storeSeedPost writes the seed body to the local ASSET_BUCKET with wrangler', () => {
    const root = seedRoot();
    const db = migratedDatabase();
    seedDatabase(db, COUNTS);
    let file = '';
    let body = '';
    const spawn = spyOn(Bun, 'spawnSync').mockImplementation(((command: string[]) => {
        file = command[command.length - 1] as string;
        body = readFileSync(file, 'utf8');
        return { exitCode: 0, stderr: Buffer.from('') };
    }) as unknown as typeof Bun.spawnSync);
    try {
        expect(storeSeedPost(db, root)).toBe(true);
        expect(spawn).toHaveBeenCalledTimes(1);
        expect(spawn.mock.calls[0]).toEqual([
            [
                'bunx',
                'wrangler',
                'r2',
                'object',
                'put',
                `idstead-assets/content/${SEED_POST_PATH}`,
                '--local',
                '--persist-to',
                join(root, '.wrangler/state'),
                '--file',
                file
            ],
            { cwd: join(root, 'apps/web'), stdout: 'pipe', stderr: 'pipe' }
        ] as never);
        expect(body).toBe(SEED_POST_MARKDOWN);
        expect(existsSync(file)).toBe(false);
    } finally {
        spawn.mockRestore();
        rmSync(root, { recursive: true, force: true });
    }
});

test('storeSeedPost reports a failed wrangler upload and removes the temporary file', () => {
    const root = seedRoot();
    const db = migratedDatabase();
    seedDatabase(db, COUNTS);
    let file = '';
    const spawn = spyOn(Bun, 'spawnSync').mockImplementation(((command: string[]) => {
        file = command[command.length - 1] as string;
        return { exitCode: 1, stderr: Buffer.from('bucket missing') };
    }) as unknown as typeof Bun.spawnSync);
    try {
        expect(() => storeSeedPost(db, root)).toThrow(
            `Could not store content/${SEED_POST_PATH} in local R2: bucket missing`
        );
        expect(existsSync(file)).toBe(false);
    } finally {
        spawn.mockRestore();
        rmSync(root, { recursive: true, force: true });
    }
});
