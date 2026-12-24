# Apply a database migration

Every change to the D1 schema ships as a numbered SQL file in `packages/data/d1/migrations/`. Follow this guide when a new version of Idstead adds a migration, before you deploy the code that needs it.

## Prerequisites

- Wrangler signed in to the account that holds the database.
- The database name from `cloudflare.database.name` in `idstead.jsonc` (default `idstead`).

## Steps

1. **See which migrations are pending.** Run the commands from `apps/web`, whose `wrangler.jsonc` names the migrations folder:

    ```sh
    cd apps/web
    bunx wrangler d1 migrations list idstead --remote
    ```

    Wrangler lists the files that the database has not applied yet.

2. **Apply them.**

    ```sh
    bunx wrangler d1 migrations apply idstead --remote
    ```

    Wrangler asks you to confirm, then applies each pending file in order and records it, so running the command again applies nothing.

3. **Deploy the code.** Only now merge or deploy the version that reads the new schema. Code that ships before its migration fails on the missing column or table.

## Try a migration locally first

The dev servers share a local D1 database in `.wrangler/state/v3`. Apply pending migrations to it with:

```sh
bun run db:local
```

On a database that is already up to date, it ends with:

Output:

```text
Use --remote if you want to access the remote instance.

✅ No migrations to apply!
```

## Troubleshooting

| Problem | Fix |
| --- | --- |
| Wrangler says it cannot find the migrations folder | Run the command from `apps/web`. |
| A deployed Worker fails on a missing column | The migration was not applied. Run step 2. |
| A migration fails halfway | Read the error, fix the cause, and run `apply` again: applied files are skipped. |

## See also

- [Database schema](../03-reference/07-database-schema.md)
- [Deploy with Workers Builds](04-deploy-with-workers-builds.md)

---

[← Previous: Deploy with Workers Builds](04-deploy-with-workers-builds.md) · [Index](../README.md) · [Next: Fix newsletter delivery →](06-fix-newsletter-delivery.md)
