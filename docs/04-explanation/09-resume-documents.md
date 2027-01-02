# Resume documents

The admin generates the resume PDF on idstead-admin (`POST /api/internal/admin/resume/generate`). The server picks the version number itself, stores the PDF with its checksums and a verification bundle in R2 under `resume/`, and the admin attaches a detached OpenPGP signature that the server verifies against the published public key.

```mermaid
sequenceDiagram
    autonumber
    participant B as Admin browser (Resume tab)
    participant G as POST /api/internal/admin/resume/generate
    participant DB as D1 (DB binding)
    participant R2 as R2 resume/

    B->>G: { force?: boolean }
    G->>DB: profile, experiences, education, skills, links, GitHub projects
    G->>G: resumeSnapshot(): normalized content
    G->>DB: active db_documents row + its db_document_snapshots content
    G->>G: resumeVersionBump(previous, next)
    alt nothing changed and not forced
        G-->>B: { upToDate: true, version }
    else major or minor change
        G->>G: generateResumePdfBuffer(), checksums
        G->>R2: resume/{file}.pdf + .sha256 .sha512 .md5 .b2
        G->>R2: delete the previous version's files (including .asc, .sig, -verify.zip)
        G->>DB: insert db_documents (version, hash, checksums, file_url) + snapshot
        G->>R2: resume/{file}-verify.zip (unsigned)
        G-->>B: { filename, version, level, reasons, checksums }
    end
    B->>B: gpg --local-user {FPR} --detach-sign [--armor] {file}.pdf (locally)
    B->>R2: POST /api/internal/admin/resume/signature (raw .sig/.gpg/.asc bytes)
    Note over R2: verified against db_openpgp_keys, then resume/{file}.pdf.asc + .sig, signed_at, signer_fingerprint, bundle rebuilt
```

## Versioning

File name: `Resume-{Name}-{sha256[0..7]}-v{major}.{minor}.pdf`. The first resume is `v1.0`. There is no patch number: `parseResumeVersion()` (`packages/lib/src/resumeVersion.ts`) reads only `-v{major}.{minor}.pdf`.

The bump is decided by `resumeVersionBump()` (`packages/lib/src/resumeVersion.ts`), which compares the new content snapshot with the snapshot of the active version.

**Major** (`v1.3` → `v2.0`): who you are or what you have done.

| Change | Example |
| --- | --- |
| Name or job title | `Software Engineer` → `Senior Software Engineer` |
| Work experience added or removed | a new job |
| Company, role, employment type or dates of an experience | the "currently here" job ends |
| Education added or removed, or its institution, degree, field or dates | a master's degree is added |

**Minor** (`v1.3` → `v1.4`): refinements.

| Change | Example |
| --- | --- |
| Descriptions of experience or education, bio, grade | rewording a bullet point |
| Skills | adding Go, reordering categories |
| Projects | a GitHub repository is pinned, excluded, or its stars change the order |
| Contact details and links | email, website, location, GitHub or LinkedIn |
| Profile photo | a new avatar |
| PDF template | `RESUME_TEMPLATE_VERSION` is raised |

- When both kinds of change are present, the bump is major. The response lists every reason, e.g. `Experience added, Bio changed`.
- When nothing changed, no new file is made and the admin shows "The resume is already up to date". **Regenerate** forces a new build, which counts as minor (useful after a font change).
- A resume without a stored snapshot (made before this scheme) gets a minor bump on its next generation.
- Saving the profile or the resume entries in the admin calls generate without `force`, so unchanged content never creates a version.

## Files in `resume/`

| File | Content |
| --- | --- |
| `{file}.pdf` | the resume |
| `{file}.pdf.sha256`, `.sha512`, `.md5`, `.b2` | coreutils format: `{hex}  {file}.pdf` (BLAKE2b-512 for `.b2`) |
| `{file}.pdf.asc` | ASCII-armored detached OpenPGP signature (when signed) |
| `{file}.pdf.sig` | the same signature in binary form (when signed) |
| `{file}-verify.zip` | the PDF, its checksum files, `.asc` and `.sig` when signed, `publickey.asc`, and a generated `VERIFY.txt` |

The public API serves each of these as an attachment: `GET /v1/resume?output=pdf|sha256|sha512|md5|b2|asc|sig|zip` (see the API README). The homepage "Download resume" button opens a menu with "Download PDF", "Download all" (the zip), and "Verify integrity", a dialog that shows the signer, the fingerprint, the key sources and the commands.

Verify a download:

```sh
sha256sum -c Resume-Name-1234567-v1.0.pdf.sha256
b2sum -c Resume-Name-1234567-v1.0.pdf.b2
gpg --locate-keys you@example.com
gpg --verify Resume-Name-1234567-v1.0.pdf.sig
```

## Signing key

A detached signature carries only the issuer's key ID. The signer's name and email and the place to fetch the key come from the published public key:

- The admin uploads the public key (armored or binary) in the **OpenPGP key** card. `POST /api/internal/admin/openpgp-key` parses it with OpenPGP.js (`server/openpgp.ts`). It rejects private, revoked or expired keys and keys without a signing key or a valid user ID, and stores the fingerprint, user IDs, algorithm and expiry it reads from the key. Name and email are never typed by hand, so they cannot drift from the signature.
- One key is active (`db_openpgp_keys`, public read for the active row). Replacing it with a different fingerprint removes the current resume signature; `DELETE` removes the key and the signature.
- The key is published at `/pgp.asc` and through WKD (direct method): `/.well-known/openpgpkey/hu/{zbase32(sha1(local-part))}` serves the binary key for every user ID whose email is on the site's domain, and `/.well-known/openpgpkey/policy` is empty. `gpg --locate-keys` therefore finds it without a keyserver.
- Keyserver links (keys.openpgp.org, keyserver.ubuntu.com, or a custom https URL) are optional. Each is fetched on save and must return the same fingerprint (`verifyKeyserver()`).
- `publickey.asc` in the bundle is a convenience copy. `VERIFY.txt` tells readers to compare its fingerprint with the website or a keyserver.

## Signature

- The private key never reaches the server. Sign the exact PDF locally with `gpg --local-user {FPR} --detach-sign {file}.pdf` (add `--armor` for `.asc`) and upload the file in the resume Document card.
- `POST /api/internal/admin/resume/signature` takes the raw file (at most 16 KiB): an armored `PGP SIGNATURE` block or a binary detached signature (`.sig`/`.gpg`). A full `gpg --sign` message is rejected. The server checks that the signature comes from the active key and verifies it against the stored PDF before publishing it as both `.asc` and `.sig`. A mismatch returns 422 and names the problem (another file, or another key). `DELETE` removes both files. Both are admin-only and same-origin.
- A new resume version deletes the old signature, because a signature covers one file. The card shows "Unsigned" until the new PDF is signed.

## Data

- `db_documents` (public read): `filename`, `file_url`, `hash` (SHA-256), `checksums` (`sha256`, `sha512`, `md5`, `b2`), `version`, `signed_at`, `signer_fingerprint`, `is_active`.
- `db_openpgp_keys` (public read of the active row; writes through the `service` stores): `fingerprint`, `armored`, `user_ids`, `algorithm`, `key_created_at`, `expires_at`, `keyservers`, `is_active`.
- `db_document_snapshots` (`service` stores only): the content snapshot per document. It holds contact details, so it is not on the public table.

## Source

- `packages/lib/src/server/adminResume.ts` (`processResumeGenerate`, `processResumeSignature`, `processOpenPgpKey`, `deleteResumeFile`)
- `packages/lib/src/server/openpgp.ts`, `packages/lib/src/openpgpKey.ts`, `packages/lib/src/resumeVerification.ts`, `packages/lib/src/server/resumeBundle.ts`
- `packages/lib/src/resumeVersion.ts`, `packages/lib/src/server/resumeChecksums.ts`
- `packages/lib/src/server/api/author.ts` (`/v1/resume` file outputs and `resume.document`)
- `apps/admin/src/routes/api/internal/admin/{resume/{generate,signature,delete},openpgp-key}/+server.ts`
- `apps/admin/src/routes/(admin)/+page.svelte` (Resume Document and OpenPGP key cards)
- `apps/web/src/routes/pgp.asc/+server.ts`, `apps/web/src/routes/.well-known/openpgpkey/**`
- `apps/web/src/lib/components/ResumeDownloadMenu.svelte`
- `packages/data/d1/migrations/0001_init.sql`, `packages/data/src/d1/resumeDocuments.ts`

---

[← Previous: Asset pipeline](08-asset-pipeline.md) · [Index](../README.md) · [Next: Identity provider →](10-identity-provider.md)
