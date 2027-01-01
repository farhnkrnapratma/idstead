# Publishing and the newsletter

`POST /api/internal/admin/posts` on idstead-admin saves a post idempotently. Saving a published post triggers the subscriber broadcast through the `idstead-newsletter` queue.

```mermaid
sequenceDiagram
    autonumber
    participant B as Admin browser (PostEditor)
    participant P as POST /api/internal/admin/posts
    participant DB as D1 (DB binding)
    participant R2 as R2 (ASSET_BUCKET)
    participant ST as R2 (ASSET_BUCKET, content/)
    participant Q as Queue idstead-newsletter
    participant J as idstead-jobs (queue consumer)
    participant RS as Resend

    B->>B: processBanner() in a Web Worker: WebP + AVIF, 1280×640
    B->>P: multipart: post fields, markdown, banner files, operationId
    P->>P: blogAdmin(): same-origin + verifyAdminRequest (Access token)
    P->>P: parsePostInput() (banner WASM validation), validateDefineForSave()
    P->>P: buildPostRender(): render MDRS once (failure is logged, the save continues)
    P->>DB: prepare the post operation (keyed by operationId)
    opt new banner
        P->>R2: putBanner webp, then avif<br/>blog/banners/{postId}/{version}.{ext} (staging), read-back SHA-256 check
    end
    P->>ST: upload markdown (read back if it already exists)
    P->>ST: upload {operationId}.render.json (upsert; a failure is logged, not fatal)
    P->>DB: mark the operation ready
    P->>DB: commit the operation in one batch
    alt revision conflict
        P-->>B: 409 BLOG_REVISION_CONFLICT
    else rejected (for example a duplicate slug)
        P-->>B: 422 BLOG_SAVE_REJECTED
    end
    opt result.published
        P->>Q: enqueueNewsletter({postId})
        alt binding missing or send failed
            P-)P: runInBackground(notifyNewPost(...))
        end
    end
    opt result.published or previously published
        P->>Q: enqueueRenderRefresh() → {kind: 'refresh-renders'}
    end
    P->>DB: cleanupBlogAssets()
    P->>DB: logActivity blog.publish, blog.update or blog.delete
    P-->>B: saved post

    Q->>J: batch (max 10)
    opt any {kind: 'refresh-renders'} in the batch
        J->>ST: refreshPostRenders() once, then ack those messages
    end
    J->>J: isNewsletterMessage? else ack (drop)
    J->>DB: notifyNewPost(service.writers.newsletter, env, postId, force)
    DB-->>J: post row: published? subscribers_notified_at?
    alt not published, or already notified and not force
        J->>J: ack
    else
        J->>DB: CLAIM: UPDATE db_posts SET subscribers_notified_at = now()<br/>WHERE id AND subscribers_notified_at IS NULL (skipped by force)
        alt no row claimed
            J->>J: ack (already-sent)
        else claimed
            J->>DB: newsletter.recipients() ordered by email
            J->>RS: POST /emails/batch in chunks of 100<br/>(per-recipient unsubscribe link, Idempotency-Key per chunk)
            alt every chunk sent
                J->>J: ack
            else a chunk failed, or subscribers could not be loaded
                J->>DB: RELEASE: restore subscribers_notified_at<br/>WHERE id AND subscribers_notified_at = claim time
                J->>J: retry({delaySeconds: 300})
            end
        end
    end
    Note over J: reason 'unavailable' or 'send-failed', or a thrown error,<br/>leads to retry({delaySeconds: 300}). After 5 retries the message goes to idstead-newsletter-dlq.
    Q->>J: DLQ batch from idstead-newsletter-dlq
    J->>J: Sentry.captureMessage('Newsletter message dead-lettered'), ack
```

## Notes

- **MDRS validation before the save:** while the author types, and again before submitting, `PostEditor` (and the legal page editors) call `POST /api/internal/blog/validate-define` through `validateMdrsRemote` (`apps/admin/src/lib/mdrsValidation.ts`). The save route repeats `validateDefineForSave` and answers `422 BLOG_DEFINE_VALIDATION_FAILED` when the document has errors.
- **Pre-render:** the save route renders the post with `buildPostRender()` (`packages/lib/src/server/postRender.ts`) and stores `posts/{postId}/{operationId}.render.json` next to the markdown file: the sanitized HTML, headings, read time, `RENDER_VERSION` and a `live` flag. `live` is true when the post calls `get()` (`usesLiveData()`), because that output depends on data that changes after the save. The queued storage cleanup removes the render file together with its markdown file.
- **Every save of a published post enqueues a message**, and so does publishing from the post list (`POST /api/internal/admin/posts/flags`). Duplicates are harmless because of the atomic claim on `subscribers_notified_at`.
- **Manual re-send:**
    - `POST /api/internal/admin/posts/notify` with `{postId, force}` calls `notifyNewPost` synchronously, without going through the queue.
    - `force: true` skips the `IS NULL` guard on the claim and re-sends to everyone.
    - A failed chunk returns `502 BLOG_NOTIFY_SEND_FAILED` after the claim is restored.
- **Error mapping:** the post route also returns `503 BLOG_SAVE_UNCONFIRMED` when the commit cannot be confirmed. `GET /api/internal/admin/posts?operationId=…` reads `db_post_operations` to check a save's outcome.
- **Scheduled publishing:** a draft can carry a publish time (`db_posts.publish_at`, an ISO 8601 UTC instant). The editor's **Publish at** field takes a date and time in the admin's browser time zone and sends the UTC instant; `parsePublishAt()` accepts only a future time within a year, on a draft with an excerpt. A scheduled post stays unpublished, so every public read (blog, feeds, sitemap, search, `llms.txt`, the API) keeps hiding it. The jobs cron `jobs.publishCron` (`* * * * *`) runs `publishDue()`, which publishes every post whose time has passed, sets its `created_at` to the scheduled time, and returns the IDs; the Worker then enqueues each post's newsletter on `idstead-newsletter`, so a failed send is retried like any other, and refreshes renders. Publishing now, or publishing or unpublishing from the post list, clears the schedule. A database `CHECK` allows `publish_at` only on unpublished posts.
- **Daily jobs cron** (`17 3 * * *`) runs `cleanupBlogAssets`, `cleanupAssets` and `refreshPostRenders`. It never sends newsletters.
- **Render refresh:** after saving a published post, or publishing or unpublishing one (from the editor or the post list), the route sends `{ kind: 'refresh-renders' }` to `idstead-newsletter`, because `get()` calls against the public API's blog endpoints may now return different values. The consumer runs `refreshPostRenders()` (`packages/lib/src/server/postRender.ts`) re-renders published posts whose stored render is `live`, missing or from another `RENDER_VERSION`, checking the 20 newest posts and rendering at most 5 per run to stay inside the free plan's 50 external subrequests per invocation. Several refresh messages in one batch run the job once.
- **Retries do not duplicate mail:** each chunk's `Idempotency-Key` is `newsletter/{postId}/{previous subscribers_notified_at, or auto}/{sha256 of the chunk}`, and Resend dedups identical keys for 24 hours, so a retry, including a retried forced re-send, only delivers the chunks that failed.
- **DLQ:** `idstead-jobs` consumes `idstead-newsletter-dlq` (`max_retries: 0`), reports each message to Sentry with its `postId`, and acks it.

## Subscription lifecycle (`db_subscribers`)

1. **Subscribe:**
    - `POST /api/internal/subscribe` (same-origin + Turnstile) creates or refreshes a `pending` row with `confirm_token_hash`, then emails a link to `/subscribe/confirm?token=…`.
    - Active addresses, and pending addresses inside the 5-minute resend cooldown, get the same "check your inbox" response, so the endpoint does not reveal who has subscribed.
2. **Confirm:** `/subscribe/confirm` (through `serviceData()`) sets the row to `active`.
3. **Unsubscribe:**
    - Every email links to `/unsubscribe?token={unsubscribe_token}`. Opening the link does not unsubscribe: `GET` stores the token in a short-lived httpOnly cookie and shows a confirm button, and the page's form action (`POST /unsubscribe`) sets `unsubscribed`. Link scanners that prefetch the URL therefore cannot unsubscribe anyone.
    - `POST /api/internal/subscribe/unsubscribe-request` emails a fresh link.
    - Mails carry `List-Unsubscribe: <…/unsubscribe?token=…>` without `List-Unsubscribe-Post`. SvelteKit's CSRF check rejects cross-site form POSTs that carry no matching `Origin`, so a one-click (RFC 8058) POST from a mail provider would fail; mail clients open the confirm page instead.
4. **Pruning:** the jobs Worker's daily cron (`jobs.cron`, `17 3 * * *`) deletes pending subscriptions older than 7 days.

## Newsletter delivery

1. **Enqueue:** saving a **published** post in the admin, or the jobs cron publishing a scheduled post, enqueues `{postId}` on `idstead-newsletter`. If the `NEWSLETTER_QUEUE` binding is missing or the send fails, the admin runs `notifyNewPost` in the background and jobs runs it directly instead.
2. **Consume:** `idstead-jobs` consumes the queue (batch ≤ 10) and calls `notifyNewPost()`:
    - It **claims** the post: `subscribers_notified_at = now()` where it is still `NULL`. A post is therefore emailed at most once, even though every save enqueues a message.
    - It loads the active subscribers, ordered by email so a retry rebuilds the same chunks.
    - It sends through Resend `POST /emails/batch` in chunks of 100. Each email carries its own unsubscribe link, and each chunk carries an `Idempotency-Key` (`newsletter/{postId}/{previous subscribers_notified_at, or auto}/{sha256 of the chunk}`). Resend keeps keys for 24 hours, so a retry does not re-send chunks that already went out. That holds for a forced re-send too: after a failure the previous timestamp is restored, so retrying gives the same keys. If the subscriber list or the post changes between attempts, the chunks shift and some recipients can get a second copy.
    - If any chunk fails, or the subscriber list cannot be loaded, it **releases** the claim (restores the previous `subscribers_notified_at`) so the next attempt can claim it again.
3. **Outcome handling:**

| Outcome | What jobs does |
| --- | --- |
| sent, `unpublished`, `already-sent`, `no-subscribers` | ack |
| `unavailable` (no `RESEND_API_KEY`/`SUBSCRIBER_FROM_EMAIL`, post lookup, claim or subscriber lookup failed) | `retry` after 300 s |
| `send-failed` (at least one Resend chunk failed; claim released) | report to Sentry (warning), `retry` after 300 s |
| thrown error | report to Sentry, `retry` after 300 s |
| malformed message (not `{postId: uuid, force?: boolean}`) | log, ack (dropped) |
| more than 5 retries | moved to `idstead-newsletter-dlq` |

`idstead-jobs` also consumes `idstead-newsletter-dlq` (`max_retries: 0`): each dead-lettered message is reported to Sentry as `Newsletter message dead-lettered` (level `error`, with `postId`, `force`, `messageId`, `attempts`) and acked.

The manual re-send route (`POST /api/internal/admin/posts/notify`) answers `502 BLOG_NOTIFY_SEND_FAILED` when a chunk fails, after releasing the claim.

## Source

- `apps/admin/src/routes/api/internal/admin/posts/+server.ts`, `posts/notify/+server.ts`, `posts/flags/+server.ts`, `api/internal/blog/validate-define/+server.ts`
- `packages/lib/src/server/blogPostSave.ts`, `blogPostInput.ts`, `blogBannerStorage.ts`, `postEffects.ts`
- `packages/data/src/adminPosts.ts`, `packages/data/src/d1/adminPosts.ts`
- `packages/lib/src/server/newsletterQueue.ts`, `subscriberBroadcast.ts`, `subscribers.ts`
- `apps/jobs/src/index.ts`, `apps/jobs/wrangler.jsonc`
- `packages/lib/src/server/newsletterQueue.ts`, `subscriberBroadcast.ts`, `subscribers.ts`, `unsubscribeRequest.ts`
- `packages/data/src/subscribers.ts` (`SubscriberRepository`, `NewsletterStore`) and its adapter `packages/data/src/d1/subscribers.ts`, the only code that queries `db_subscribers`; `tests/contracts/subscriberRepository.contract.ts` pins their behaviour
- `apps/web/src/routes/api/internal/subscribe/**`, `subscribe/confirm`, `unsubscribe`
- `apps/admin/src/routes/api/internal/admin/posts/{+server.ts,notify/+server.ts}`

---

[← Previous: Admin sign-in](06-admin-sign-in.md) · [Index](../README.md) · [Next: Asset pipeline →](08-asset-pipeline.md)
