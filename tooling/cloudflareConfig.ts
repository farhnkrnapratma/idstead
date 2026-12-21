// SPDX-FileCopyrightText: 2026 Farhan Kurnia Pratama
//
// SPDX-License-Identifier: AGPL-3.0-only

import { readFileSync } from 'node:fs';
import { bindings, type WorkerConfig } from 'cf/config';

type Wrangler = {
    name: string;
    compatibility_date: string;
    compatibility_flags?: string[];
    assets?: { binding: string; directory?: string };
    routes?: { pattern: string; custom_domain?: boolean }[];
    observability?: {
        enabled?: boolean;
        head_sampling_rate?: number;
        redact_query_string?: boolean;
        logs?: {
            enabled?: boolean;
            head_sampling_rate?: number;
            invocation_logs?: boolean;
            persist?: boolean;
        };
        traces?: { enabled?: boolean; head_sampling_rate?: number; persist?: boolean };
    };
    version_metadata?: { binding: string };
    vars?: Record<string, string>;
    d1_databases?: {
        binding: string;
        database_name: string;
        database_id: string;
        migrations_dir?: string;
    }[];
    ai?: { binding: string; remote?: boolean };
    r2_buckets?: { binding: string; bucket_name: string; remote?: boolean }[];
    queues?: { producers?: { binding: string; queue: string }[] };
    ratelimits?: {
        name: string;
        namespace_id: string;
        simple: { limit: number; period: 10 | 60 };
    }[];
};

const KNOWN = new Set([
    'name',
    'compatibility_date',
    'compatibility_flags',
    'assets',
    'routes',
    'observability',
    'version_metadata',
    'vars',
    'd1_databases',
    'ai',
    'r2_buckets',
    'queues',
    'ratelimits'
]);

export function workerFromWrangler(file: URL): WorkerConfig {
    const w = JSON.parse(readFileSync(file, 'utf8')) as Wrangler;
    const unknown = Object.keys(w).filter(key => !KNOWN.has(key));
    if (unknown.length)
        throw new Error(`${file.pathname}: no Cloudflare config mapping for ${unknown.join(', ')}`);
    const routes = w.routes ?? [];
    if (routes.some(route => !route.custom_domain)) {
        throw new Error(`${file.pathname}: only custom domain routes are supported`);
    }
    const env: NonNullable<WorkerConfig['env']> = {};
    if (w.assets) env[w.assets.binding] = bindings.assets();
    if (w.version_metadata) env[w.version_metadata.binding] = bindings.versionMetadata();
    for (const [key, value] of Object.entries(w.vars ?? {})) env[key] = bindings.text(value);
    for (const db of w.d1_databases ?? [])
        env[db.binding] = bindings.d1({ id: db.database_id, name: db.database_name });
    if (w.ai) env[w.ai.binding] = bindings.ai({ dev: { remote: w.ai.remote ?? false } });
    for (const bucket of w.r2_buckets ?? []) {
        env[bucket.binding] = bindings.r2({
            name: bucket.bucket_name,
            dev: { remote: bucket.remote ?? false }
        });
    }
    for (const producer of w.queues?.producers ?? [])
        env[producer.binding] = bindings.queue({ name: producer.queue });
    for (const limit of w.ratelimits ?? []) {
        env[limit.name] = bindings.rateLimit({
            namespace: limit.namespace_id,
            simple: limit.simple
        });
    }
    const o = w.observability;
    return {
        name: w.name,
        compatibilityDate: w.compatibility_date,
        compatibilityFlags: w.compatibility_flags,
        domains: routes.map(route => route.pattern),
        workersDev: true,
        observability: o && {
            enabled: o.enabled,
            headSamplingRate: o.head_sampling_rate,
            redactQueryString: o.redact_query_string,
            logs: o.logs && {
                enabled: o.logs.enabled,
                headSamplingRate: o.logs.head_sampling_rate,
                invocationLogs: o.logs.invocation_logs,
                persist: o.logs.persist
            },
            traces: o.traces && {
                enabled: o.traces.enabled,
                headSamplingRate: o.traces.head_sampling_rate,
                persist: o.traces.persist
            }
        },
        env
    };
}
