# Star Partners 1.12.5 — Groq-only Premium AutoReview

Groq replaces OpenAI for all new AI screenshot reviews. No new database schema or data reset is needed. Existing server configuration, Premium entitlements, ping rules, partnership history, cooldowns and ad formatting remain in place. The free Groq plan is subject to its own account and model rate limits; Star Partners adds no daily review-count quota.

## 1. Create a Groq key
1. Sign in at https://console.groq.com/.
2. Create an API key at https://console.groq.com/keys. Copy it into a secure location; never post it in Discord or GitHub.
3. Check your model limits at https://console.groq.com/settings/limits (or Settings → Limits in the console). The default model is `qwen/qwen3.8-27b`, which supports images and JSON mode. If your account does not have access, do not use a text-only model.
4. Consider enabling Zero Data Retention in Groq organization Data Controls (see https://console.groq.com/docs/your-data). Update your bot privacy policy to disclose Groq processing of screenshot proof and relevant review data. Users should crop unrelated private information and may ask staff for manual review.

## 2. Update GitHub and Railway
1. Extract this ZIP and upload its contents to your existing GitHub bot repository, replacing the old code files in the same directory. Include the new autoreview-queue.js. Keep your actual .env, Discord bot credentials and PostgreSQL service safe.
2. Open https://railway.com/dashboard, choose your project, then the Star Partners bot service (not the PostgreSQL service).
3. In Variables, add:
   - GROQ_API_KEY = your actual Groq API key
   - GROQ_MODEL = qwen/qwen3.8-27b (optional; also the default)
4. Remove OPENAI_API_KEY and OPENAI_MODEL from the bot service. AI_PROVIDER is not required, because Groq is the only supported provider. Do not change DISCORD_TOKEN, APPLICATION_ID, DATABASE_URL or DEVELOPER_IDS. Commit/deploy your staged changes.
5. Check the deployment logs for version 1.12.5 and successful bot startup. Do not create a new database.

## 3. Configure Discord
- Existing configured Premium servers can keep their current settings. New server: /quick setup, /ticket setup and /ticket panel if not already configured.
- /autoreview setup enables review for the Premium server; /autoreview settings displays the active model and rules.
- /autoreview pings bracket:10-250 required:here outgoing:none is an example; choose your actual required and outgoing ping for each applicable member bracket.
- /mode mode:automatic publishes only clear visual matches. /mode mode:hybrid requires staff approval. /mode mode:manual never calls the AI.
- You can also use /settings → AI AutoReview.
- Open a new ticket and use /ticket proof screenshot:<attachment>, or upload an image and mention the bot. Old tickets may require a fresh screenshot once the provider notice changes. If you already enabled Message Content Intent, you can keep AUTOREVIEW_MESSAGE_CONTENT=true to process untagged images. Otherwise keep it false or absent. See UPGRADE-1.12.3.md for the intent setup (old provider references in earlier upgrade notes are historical).

## Reliability
One review runs at a time per bot process, with up to eight waiting jobs. Temporary rate limits, provider errors and network failures retry up to twice (three total attempts); Retry-After is respected. Long cooldowns, full queues, expired jobs or denied access require a later retry or staff review. Waiting jobs time out after three minutes. Queue is in memory and is not persisted across restarts. Screenshots remain available in the ticket for manual review. A restart or deployment can interrupt a queued review; submit again if necessary. No automatic publish on failure or uncertain evidence. Screenshots cannot prove actual Discord notification delivery or authenticity.

Use /autoreview logs to find safe diagnostics (without API secrets), and check the deployment log for review IDs. Local tests use simulated provider responses; live Groq/Discord testing needs your key and deployed bot.
