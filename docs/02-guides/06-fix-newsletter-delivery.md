# Fix newsletter delivery

When you publish a post, the jobs Worker emails it to every active subscriber through Resend. Follow this guide when a post went out but subscribers got no email, or when Sentry reports a newsletter failure. How delivery works is explained in [Publishing and the newsletter](../04-explanation/07-publish-and-newsletter.md#newsletter-delivery).

## Prerequisites

- Access to Sentry and to Workers observability for `idstead-jobs`.
- Wrangler signed in, to query D1 and list queues.
- The post's slug.

## 1. Look for the error

Check Sentry and the `idstead-jobs` logs in Workers observability for these messages:

| Message | Meaning |
| --- | --- |
| `Newsletter send failed` | At least one Resend batch failed. The job released its claim and retries in 5 minutes. |
| `Newsletter message dead-lettered` | The message failed more than 5 times and moved to `idstead-newsletter-dlq`. |
| `Resend batch failed` | Resend rejected a batch. The log line carries Resend's reason. |
| `Failed to claim post notification` | The database could not record that the post is being sent. |

## 2. Check whether the post was claimed

A post is emailed at most once. The jobs Worker claims it by setting `subscribers_notified_at`. Look at that column:

```sh
bunx wrangler d1 execute idstead --remote --command "select slug, published, subscribers_notified_at from db_posts where slug = 'my-post'"
```

- **`subscribers_notified_at` is empty:** the message has not run yet, is still retrying, or was dead-lettered. Go to step 3.
- **`subscribers_notified_at` is set:** the job claimed the post but the send failed or reached nobody. Go to step 4.

## 3. Check the queue

```sh
bunx wrangler queues list
```

Find `idstead-newsletter` and `idstead-newsletter-dlq`. Messages waiting on the first queue are still being retried. A message on the dead-letter queue has already been reported to Sentry and acknowledged, so nothing piles up there. Fix the cause (step 5), then re-send (step 4).

## 4. Re-send the post

Open the post in the admin's post editor and use its re-send action. It calls `POST /api/internal/admin/posts/notify` with `force: true`.

`force` sends to **every** active subscriber, including any who already received the post. Retries inside Resend's 24-hour idempotency window skip batches that already went out, but a changed subscriber list shifts the batches, so some people can get a second copy.

## 5. Check the Resend settings

`RESEND_API_KEY` and `SUBSCRIBER_FROM_EMAIL` must be set on `idstead-jobs`, and on `idstead-web` and `idstead-admin` for confirmation, contact and alert emails. List the keys a Worker has:

```sh
bunx wrangler secret list --name idstead-jobs
```

Also check in Resend that the sending domain is verified.

## Troubleshooting

| Problem | Fix |
| --- | --- |
| Every attempt ends in `unavailable` | `RESEND_API_KEY` or `SUBSCRIBER_FROM_EMAIL` is missing on `idstead-jobs`, or the database is failing. |
| The re-send answers `502 BLOG_NOTIFY_SEND_FAILED` | A Resend batch failed. The claim was released, so you can re-send again once Resend works. |
| Subscribers say the unsubscribe link did nothing | Opening the link only shows a confirm button. They must press it: link scanners that prefetch URLs cannot unsubscribe anyone. |

## See also

- [Publishing and the newsletter](../04-explanation/07-publish-and-newsletter.md)
- [Set environment variables and secrets](02-set-environment-variables-and-secrets.md)

---

[← Previous: Apply a database migration](05-apply-a-database-migration.md) · [Index](../README.md) · [Next: Enable Sign in with Idstead →](07-enable-sign-in-with-idstead.md)
