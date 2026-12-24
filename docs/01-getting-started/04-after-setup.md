# After setup

Setup deploys the Workers, but a few steps happen in other dashboards, so the script cannot do them. Do these steps once, in this order, right after setup finishes.

## Prerequisites

- The setup finished without errors, by [script](01-setup-script.md), [agent](02-ai-agent.md) or [hand](03-manual-setup.md).
- You can sign in to the Cloudflare dashboard, the Turnstile widget and Resend.

## 1. Protect the admin with two-factor authentication

The admin portal sits behind Cloudflare Access. Require a second factor so a stolen email inbox is not enough to sign in.

1. Enroll a passkey, security key or authenticator app at `https://<team>.cloudflareaccess.com/AddMfaDevice`, where `<team>` is your Zero Trust team name. The admin's Account settings link there too.
2. In Cloudflare Zero Trust, require two-factor authentication for the admin application, or turn it on for the Cloudflare account you sign in with.

Enroll first, then require it. If you require it first, Access locks you out.

## 2. Allow your site on the Turnstile widget

In the Turnstile dashboard, add your site hostname (`example.com`) to the widget. Until you do, the contact form, comments and newsletter signup reject every submission.

## 3. Verify your sending domain in Resend

Verify the domain of `SUBSCRIBER_FROM_EMAIL` in Resend. Until it is verified, confirmation emails, contact messages and the newsletter are not delivered.

## 4. Sign in to the admin portal

Open `https://admin.example.com` and sign in through Cloudflare Access with the admin email you gave setup. You land on the admin dashboard.

## 5. Add your content

Idstead keeps every piece of personal content in the database, so the site starts empty. In the admin:

1. Fill in your profile: name, bio, avatar and links.
2. Write the four legal pages (`/privacy`, `/terms`, `/security` and `/ai-disclosure`) in the legal page editor. Posts and legal pages use [MDRS](../03-reference/09-mdrs.md), a Markdown superset.
3. Publish your first post.

## 6. Turn on continuous deployment (optional)

Setup deploys once. To redeploy on every push to `main`, connect each Worker to your repository: see [Deploy with Workers Builds](../02-guides/04-deploy-with-workers-builds.md).

## Troubleshooting

| Problem | Fix |
| --- | --- |
| Access says you are locked out after you required two-factor authentication | In Zero Trust, remove the requirement, enroll a device at `AddMfaDevice`, then require it again. |
| The admin answers `401` to everything | `ADMIN_EMAILS` is missing on the admin Worker, or it does not contain the email you signed in with. See [Set environment variables and secrets](../02-guides/02-set-environment-variables-and-secrets.md). |
| Forms fail with a Turnstile error | The site hostname is not on the widget yet (step 2). |
| No confirmation email arrives | The sending domain is not verified in Resend yet (step 3). |

## Next steps

- [Add a custom color scheme](../02-guides/03-add-a-custom-color-scheme.md)
- [Use the public API](../02-guides/08-use-the-public-api.md)

---

[← Previous: Set up by hand](03-manual-setup.md) · [Index](../README.md) · [Next: Change the instance configuration →](../02-guides/01-change-the-instance-configuration.md)
