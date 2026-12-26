# Star Partners 1.12.6 — Cloudflare Workers AI setup

Cloudflare Workers AI replaces Groq and OpenAI in Premium AutoReview. Existing PostgreSQL data, Premium subscriptions, configured modes, ticket settings, ping brackets, cooldowns and ad formatting are preserved. No database reset or separate Worker project is needed.

## Step 1: Create a Cloudflare Workers AI API token

1. Sign into https://dash.cloudflare.com/ and choose the account you want the bot to use.
2. Open **Workers AI** (search for Workers AI in the dashboard if needed). Select **Use REST API**. You do not need to create or deploy a Worker.
3. Select **Create a Workers AI API Token**, review the account and permissions, and create it. Copy the token to a secure location.
4. Copy the **Account ID** shown on the same REST API setup page, not a Zone ID.
5. If creating the token manually via https://dash.cloudflare.com/profile/api-tokens, use the Workers AI template or grant both Account / Workers AI / Read and Account / Workers AI / Edit, restricted to the intended account. Do not use a Global API Key.
6. Official walkthrough: https://developers.cloudflare.com/workers-ai/get-started/rest-api/

The bot uses the API from Railway. The default model is `@cf/google/gemma-4-26b-a4b-it`, a vision-capable model with lower per-token costs than Qwen 3.8. The optional alternative is `@cf/qwen/qwen3.8-27b`. Use one of these exact model IDs. No Gemini account or API key is required.

## Step 2: Update your GitHub repository

Extract the ZIP. Upload its contents into the existing Star Partners repository at the same path as the old package.json. Replace existing files, retain the new autoreview-queue.js, and commit. Never upload actual API tokens, your Discord token, or a populated .env to GitHub. The provided .env.example is just a template.

## Step 3: Configure Railway

Go to https://railway.com/dashboard. Open the existing project and select the Star Partners bot service, NOT the PostgreSQL service. In Variables, add:

```env
CLOUDFLARE_ACCOUNT_ID=your_cloudflare_account_id
CLOUDFLARE_API_TOKEN=your_cloudflare_workers_ai_token
CLOUDFLARE_MODEL=@cf/google/gemma-4-26b-a4b-it
```

The model variable is optional; Gemma 4 is the default. Remove old GROQ_API_KEY, GROQ_MODEL, OPENAI_API_KEY, OPENAI_MODEL and AI_PROVIDER variables if present. Do not remove DISCORD_TOKEN, APPLICATION_ID, DATABASE_URL or DEVELOPER_IDS. Keep AUTOREVIEW_MESSAGE_CONTENT as previously configured. Review and deploy staged changes. Check deployment logs for version 1.12.6 and bot login. No database migration is required.

## Step 4: Configure Discord

For an existing Premium server with working AutoReview, retain the current settings. In Discord:
- Run /autoreview settings to inspect the configured mode, model and ping rules.
- Run /autoreview setup if AutoReview isn't already enabled. This requires active Premium and valid configuration variables.
- Choose /mode mode:automatic, /mode mode:hybrid, or /mode mode:manual.
- Configure your member brackets using /autoreview pings. Example: /autoreview pings bracket:10-250 required:everyone outgoing:none.
- Use /settings → AI AutoReview if preferred.

If setting up a new server, use /quick setup to configure the ad, invite and advertisement channel, /ticket setup for ticket category and staff role, and /ticket panel for the partnership request panel.

## Step 5: Test

Open a new private partnership ticket as an applicant. The bot greets them and provides the receiving server's ad and ping requirement. Post the ad on the applicant server and submit a screenshot via /ticket proof, or upload it while mentioning the bot. For untagged uploads, enable Message Content Intent in the Discord Developer Portal and add AUTOREVIEW_MESSAGE_CONTENT=true in Railway, if eligible for that intent. Older tickets will be prompted to resubmit proof after the new Cloudflare disclosure.

Use /autoreview logs or Railway deployment logs to diagnose failures. Do not send API secrets when requesting help.

## Free usage and reliability

Cloudflare Workers AI currently includes 10,000 neurons per day; this is compute, not a fixed count of reviews. Stay on the Workers Free plan if you want requests to stop instead of being billed beyond the free allocation. A Workers Paid account can incur overage charges. See https://developers.cloudflare.com/workers-ai/platform/pricing/. Error 3036 indicates the daily free allocation is exhausted; this bot pauses new provider requests until the next 00:00 UTC reset (or process restart). Temporary rate limits honor Retry-After with up to two retries, and a bounded in-memory queue limits simultaneous work. A bot restart can interrupt queued jobs. No Star Partners daily review count limit is added.

AI errors or uncertain visual results never automatically publish ads. Hybrid needs staff approval; Manual does not invoke the AI. Screenshots demonstrate visible evidence only and cannot prove actual Discord notification delivery or authenticity. The bot informs users that screenshot proof and relevant ad details are sent to Cloudflare Workers AI. Update your privacy policy and remind users to crop unrelated private material.

All local checks use simulated responses; live Cloudflare account access, screenshot recognition quality and Discord publication need to be tested after deploying.
