// SPDX-FileCopyrightText: 2026 Farhan Kurnia Pratama
//
// SPDX-License-Identifier: AGPL-3.0-only

import { mkdtempSync, mkdirSync, rmSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { svelteSourceLines } from './svelteCompile.ts';

interface FileCoverage {
    lines: Map<number, number>;
    functions: number;
    functionsHit: number;
}

const root = new URL('../', import.meta.url).pathname;
const thresholds = (await Bun.file(join(root, 'coverage.json')).json()) as {
    lines: number;
    functions: number;
};

function parse(lcov: string, into: Map<string, FileCoverage>) {
    let file: FileCoverage | undefined;
    for (const row of lcov.split('\n')) {
        if (row.startsWith('SF:')) {
            const path = row.slice(3);
            file = into.get(path) ?? { lines: new Map(), functions: 0, functionsHit: 0 };
            into.set(path, file);
        } else if (file && row.startsWith('DA:')) {
            const [line, hits] = row.slice(3).split(',').map(Number);
            file.lines.set(line, (file.lines.get(line) ?? 0) + hits);
        } else if (file && row.startsWith('FNF:')) {
            file.functions = Math.max(file.functions, Number(row.slice(4)));
        } else if (file && row.startsWith('FNH:')) {
            file.functionsHit = Math.max(file.functionsHit, Number(row.slice(4)));
        }
    }
}

const work = mkdtempSync(join(tmpdir(), 'idstead-coverage-'));
const merged = new Map<string, FileCoverage>();
let failed = false;

for (const [name, target] of [
    ['suite', 'tests'],
    ['smoke', 'tooling/smoke.test.ts'],
    ['loader', 'tooling/loadAll.test.ts'],
    ['turnstile', 'tooling/turnstileKey.test.ts'],
    ['dynamicCommands', 'tooling/dynamicCommands.test.ts'],
    ['rateLimit', 'tooling/rateLimit.test.ts'],
    ['adminPage', 'tooling/adminPage.test.ts'],
    ['adminResumeKey', 'tooling/adminResumeKey.test.ts'],
    ['adminPostsComments', 'tooling/adminPostsComments.test.ts'],
    ['adminProfileData', 'tooling/adminProfileData.test.ts'],
    ['adminLegal', 'tooling/adminLegal.test.ts'],
    ['adminResumeLists', 'tooling/adminResumeLists.test.ts'],
    ['adminShell', 'tooling/adminShell.test.ts'],
    ['adminRequest', 'tooling/adminRequest.test.ts'],
    ['spotlightDefaultCommands', 'tooling/spotlightDefaultCommands.test.ts'],
    ['oidcEndpointDeps', 'tooling/oidcEndpointDeps.test.ts'],
    ['ardSearchMissingSite', 'tooling/ardSearchMissingSite.test.ts'],
    ['mdrsRoutes', 'tooling/mdrsRoutes.test.ts'],
    ['webManifestRoute', 'tooling/webManifestRoute.test.ts'],
    ['securityTxtRoute', 'tooling/securityTxtRoute.test.ts'],
    ['shortcutPlacement', 'tooling/shortcutPlacement.test.ts'],
    ['shortcutStoreDisable', 'tooling/shortcutStoreDisable.test.ts'],
    ['activityLogHelpers', 'tooling/activityLogHelpers.test.ts'],
    ['postEffects', 'tooling/postEffects.test.ts'],
    ['codeBlockPrefsEdges', 'tooling/codeBlockPrefsEdges.test.ts'],
    ['webErrorPage', 'tooling/webErrorPage.test.ts'],
    ['shortcutCatalogDialog', 'tooling/shortcutCatalogDialog.test.ts'],
    ['reportCommentDialog', 'tooling/reportCommentDialog.test.ts'],
    ['tableOfContents', 'tooling/tableOfContents.test.ts'],
    ['qrCodeDialog', 'tooling/qrCodeDialog.test.ts'],
    ['blogBannerStorage', 'tooling/blogBannerStorage.test.ts'],
    ['oauthRoute', 'tooling/oauthRoute.test.ts'],
    ['blogContentStorage', 'tooling/blogContentStorage.test.ts'],
    ['blogPostsLoad', 'tooling/blogPostsLoad.test.ts'],
    ['publishedPostsErrorPath', 'tooling/publishedPostsErrorPath.test.ts'],
    ['apiAuthorResume', 'tooling/apiAuthorResume.test.ts'],
    ['webProfileCard', 'tooling/webProfileCard.test.ts'],
    ['headingActions', 'tooling/headingActions.test.ts'],
    ['publicResumeDocument', 'tooling/publicResumeDocument.test.ts'],
    ['mdrsValidation', 'tooling/mdrsValidation.test.ts'],
    ['mdrsPreview', 'tooling/mdrsPreview.test.ts'],
    ['dataExportRoute', 'tooling/dataExportRoute.test.ts'],
    ['oidcAdmin', 'tooling/oidcAdmin.test.ts'],
    ['webHome', 'tooling/webHome.test.ts'],
    ['mdrsEnhance', 'tooling/mdrsEnhance.test.ts'],
    ['githubProjectsExtras', 'tooling/githubProjectsExtras.test.ts'],
    ['shortcutIndicatorText', 'tooling/shortcutIndicatorText.test.ts'],
    ['consentBanner', 'tooling/consentBanner.test.ts'],
    ['spotlightDialogOpen', 'tooling/spotlightDialogOpen.test.ts'],
    ['dataStores', 'tooling/dataStores.test.ts'],
    ['pageDataCache', 'tooling/pageDataCache.test.ts'],
    ['activityLogIp', 'tooling/activityLogIp.test.ts'],
    ['accessAuth', 'tooling/accessAuth.test.ts'],
    ['githubProjectsFailures', 'tooling/githubProjectsFailures.test.ts'],
    ['ipSalt', 'tooling/ipSalt.test.ts'],
    ['newsletterBroadcast', 'tooling/newsletterBroadcast.test.ts'],
    ['blogPostPage', 'tooling/blogPostPage.test.ts'],
    ['feedbackPage', 'tooling/feedbackPage.test.ts'],
    ['homePage', 'tooling/homePage.test.ts'],
    ['blogIndexPage', 'tooling/blogIndexPage.test.ts'],
    ['markdownChart', 'tooling/markdownChart.test.ts'],
    ['activityWorkspace', 'tooling/activityWorkspace.test.ts'],
    ['activityLogWorkspace', 'tooling/activityLogWorkspace.test.ts'],
    ['subscribersWorkspace', 'tooling/subscribersWorkspace.test.ts'],
    ['identityProviderSettings', 'tooling/identityProviderSettings.test.ts'],
    ['postEditor', 'tooling/postEditor.test.ts'],
    ['resumeDownloadMenuFull', 'tooling/resumeDownloadMenuFull.test.ts'],
    ['seedLocal', 'tooling/seedLocal.test.ts'],
    ['localResumeFixture', 'tooling/localResumeFixture.test.ts'],
    ['contactAndProjectsPages', 'tooling/contactAndProjectsPages.test.ts'],
    ['routes', 'tooling/routes']
] as const) {
    const dir = join(work, name);
    mkdirSync(dir);
    const run = Bun.spawnSync(
        ['bun', 'test', target, '--coverage', '--coverage-reporter=lcov', `--coverage-dir=${dir}`],
        { cwd: root, stdout: 'inherit', stderr: 'inherit' }
    );
    if (run.exitCode !== 0) {
        console.error(`coverage run failed: ${name}`);
        failed = true;
    }
    parse(await Bun.file(join(dir, 'lcov.info')).text(), merged);
}

for (const [path, file] of merged) {
    if (!path.endsWith('.svelte')) continue;
    const source = await Bun.file(join(root, path)).text();
    file.lines = svelteSourceLines(path, source, file.lines);
}

let lines = 0;
let linesHit = 0;
let functions = 0;
let functionsHit = 0;
const out: string[] = [];
for (const [path, file] of [...merged].sort(([a], [b]) => a.localeCompare(b))) {
    out.push(`SF:${path}`);
    for (const [line, hits] of file.lines) out.push(`DA:${line},${hits}`);
    out.push('end_of_record');
    lines += file.lines.size;
    linesHit += [...file.lines.values()].filter(hits => hits > 0).length;
    functions += file.functions;
    functionsHit += file.functionsHit;
}
mkdirSync(join(root, 'coverage'), { recursive: true });
writeFileSync(join(root, 'coverage/lcov.info'), `${out.join('\n')}\n`);
rmSync(work, { recursive: true, force: true });

const linePct = (100 * linesHit) / lines;
const functionPct = (100 * functionsHit) / functions;
console.log(
    `\n${merged.size} files, lines ${linesHit}/${lines} (${linePct.toFixed(3)}%), functions ${functionsHit}/${functions} (${functionPct.toFixed(3)}%)`
);
if (linePct < thresholds.lines || functionPct < thresholds.functions) {
    console.error(`below the gate: lines ${thresholds.lines}%, functions ${thresholds.functions}%`);
    failed = true;
}
process.exit(failed ? 1 : 0);
