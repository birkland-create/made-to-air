# Made to Air

The ad builder for local businesses. Guests pick a route (Premiere or Prime Time), work through Pre-production and Production, and pay only when they hit **Create**.

## What's in v1

- Route page with all prices up front.
- Pre-production: the goal (or Dream it up for Premiere) → story and cast → storyboard.
- Production: logo and colors → on camera → your place (with the signed release) → your voice.
- Create: summary, what happens in post-production, pay in full or 4 payments.
- Post-production status page.
- Choices are saved in the guest's browser, so a refresh doesn't lose work.

Not in v1 yet: real payments (Stripe), uploads to storage, accounts, emails. `config.js` has `testMode: true`, so Create skips payment.

## Files

| File | What it is |
| --- | --- |
| `index.html` | The page |
| `styles.css` | The look |
| `app.js` | The screens and logic |
| `config.js` | Settings: test mode and Stripe Payment Links (public links only, never secret keys) |

No build step. These files are the whole site.

## Deploying on Hostinger (Business Web Hosting)

1. In hPanel, go to **Websites → Add website** and choose an empty PHP/HTML site. Use the free temporary domain for testing.
2. Open the new site, then **Advanced → GIT**.
3. Because this repository is private, generate the SSH key on that page and add it on GitHub under the repository's **Settings → Deploy keys** (read access only).
4. Back in hPanel, enter the repository address `git@github.com:birkland-create/made-to-air.git`, branch `main`, and leave the install folder blank. Click **Create**.
5. Click **Deploy**. Then turn on **Auto deployment**, copy the webhook URL it shows, and add it on GitHub under **Settings → Webhooks**. From then on, every push goes live.

## Testing checklist

- iPhone Safari, Android Chrome, desktop Chrome, Firefox and Edge.
- Run both routes start to finish.
- On a phone: record a shot, add photos, sign the release, hit Create.
- Refresh mid-way and check that choices are still there.

## Concept exclusivity (live version)

Every concept is exclusive in its market. When a guest generates a spot, the concept title is recorded against their market and never offered there again, in any industry.

In this version, claims are kept in the guest's own browser plus a demo list in `config.js` (`claimed`). Before launch, they move to a shared database table (for example Supabase: `concept`, `market`, `order_id`, `claimed_at`). The app reads that table before showing ideas and writes to it when a spot is generated, so exclusivity holds across every customer.

## AI writer (Claude)

Ideas and scripts come from Claude through `api/write.php`, which runs on Hostinger. If the AI isn't set up or doesn't answer, the app quietly falls back to its built-in templates.

The API key never goes in GitHub. To turn the AI on:

1. Get a key at console.anthropic.com (API Keys), and add billing.
2. In hPanel → Files → File Manager, open the folder that contains `public_html` (one level up).
3. Create a file there named `mta-secret.php` containing:

   ```php
   <?php define('ANTHROPIC_API_KEY', 'paste-your-key-here');
   ```

That's it. `api/write.php` finds the key there, builds the prompts on the server (so it can't be used as a general chatbot), and limits each visitor to 40 requests an hour. The model is set near the bottom of `api/write.php`.

## Saved progress and emails (api/save.php)

- While scripts are being written, guests can enter their email. Their progress is then saved on the server
  in `mta-saves/` (one folder above `public_html`, not downloadable) and kept up to date as they work.
- They get an email with a private link (`/?resume=<code>`) that brings their progress back on any device,
  then their scripts by email when they're written, and their storyboard when it's sketched.
- The email address is also added to `mta-leads.csv`.
- Optional: set the sender in `mta-secret.php`: `define('MTA_MAIL_FROM', 'Made to Air <hello@yourdomain.com>');`
  Use a mailbox on your own domain, or mail may land in spam. For launch, a mail service (Postmark, Resend) is more reliable.
- Filmed clips and the logo image are not uploaded yet; they stay on the guest's device for now.

## Footage stays on the guest's device
- Shots, on-camera lines, logo and jingle are stored only in the guest's browser (IndexedDB), so they
  survive a refresh but are never uploaded. Saved progress on the server holds answers and scripts only.
- `admin.php`: private orders page (view only). Set `define('MTA_ADMIN_PASS', 'a long password');`
  in `mta-secret.php`, then open `/admin.php`.

## Rough cut (before checkout)
- New last step of post-production: guests watch their whole spot before paying: their clips in script order,
  AI scenes as key frames (stills with slow movement), the end card with logo and call to action, their music
  (or jingle) and a rough phone read of the script. They tick "This is my spot" to continue.
- `api/keyframe.php` makes each AI scene's key frame with Gemini (same GEMINI_API_KEY), 16:9 or 9:16.
  After checkout that frame becomes the starting frame of the AI video clip.
- Scene changes before checkout: `keyframeRedos` in config.js (default 3). Without the Gemini key the
  AI scenes show as placeholders.
