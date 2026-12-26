# Star Partners 1.12.7 — Incomplete AI response fix

Cloudflare returned a finish_reason of length on review #3, meaning its output did not complete before the token budget was exhausted.

Changes:
- Disable the Gemma 4 reasoning mode using Cloudflare's documented chat_template_kwargs.enable_thinking=false setting; Qwen retains low reasoning effort.
- Ask for a compact JSON response without advertisement transcription or explanations.
- Start with a 2,048-token completion budget, and retry a truncated response once with 4,096 tokens. Retry runs through the existing queue and rechecks ticket eligibility. No more than three total attempts, including pre-existing rate-limit retries.
- Incomplete, refused, uncertain or invalid responses still cannot auto-approve a partnership.
- Free Cloudflare allowance, Premium checks, and existing settings are unchanged. Larger retries may use additional Cloudflare compute.

Deploy: replace the project files in GitHub, deploy the Star Partners Railway service, and re-upload the screenshot in the existing or a new ticket. Keep existing CLOUDFLARE_ACCOUNT_ID, CLOUDFLARE_API_TOKEN, CLOUDFLARE_MODEL, Discord and database variables. No new configuration or database migration is needed. Review #3 remains in history; use /autoreview logs for the fresh review.
Tests include mocked truncated responses and successful expanded-budget retries. Live provider verification remains necessary.
