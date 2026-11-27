# Contact form backend

The contact form on `index.html` posts to this Cloudflare Worker, which sends
the enquiry to `zemgeez.works.contact@gmail.com` through Resend. The Resend API
key stays inside Cloudflare, never in the website code.

## One-time setup (about 10 minutes)

1. **Resend:** sign up at https://resend.com **using `zemgeez.works.contact@gmail.com`**.
   Without a verified domain, Resend only delivers to the account's own email.
   Create an API key (API Keys → Create, permission "Sending access").
2. **Cloudflare:** create a free account at https://dash.cloudflare.com.
3. **Deploy** (needs Node.js):

   ```bash
   cd worker
   npx wrangler login
   npx wrangler secret put RESEND_API_KEY     # paste the key when asked
   npx wrangler deploy
   ```

   The deploy prints a URL like `https://zemgeez-contact.<you>.workers.dev`.
4. **Connect the form:** in `index.html`, set the form's `data-endpoint`
   to that URL, then commit and push.

## Test

Open the site, send the form, and check the Gmail inbox (and the spam folder the
first time; mark it "Not spam"). Replying to the email answers the visitor.

Logs: `npx wrangler tail` while submitting the form.

## Later: own domain

After verifying a domain in Resend, change `FROM_EMAIL` in `wrangler.toml`
(e.g. `Zemgeez <hello@yourdomain.com>`), add the domain to `ALLOWED_ORIGINS`
if the site moves there, and run `npx wrangler deploy` again.
