# Star Partners 1.11.0 — Premium AI AutoReview

Preserves existing Scout, partnership modes and database. Two new PostgreSQL tables are created automatically. Use one Railway replica as before.

## Deployment
Upload the updated project to GitHub and deploy. In Railway Variables add OPENAI_API_KEY (from https://platform.openai.com/api-keys). Optional OPENAI_MODEL defaults to gpt-4.1-mini (must support images and structured Chat Completions output). As of version 1.12.2, AutoReview has no daily review-count quota. An OpenAI API account with billing and model access is required; ChatGPT subscriptions do not cover API usage.

In a Premium registered server run /autoreview setup, then configure your existing /mode automatic, /mode hybrid or /mode manual and /autoreview pings for each member bracket. Default pings are none in both directions to avoid unexpected mentions. Enable/disable with /autoreview toggle; /autoreview settings displays review settings. No per-ticket or per-server review-count quota applies as of 1.12.2. /autoreview requirements adds optional screenshot-visible criteria. /autoreview logs shows recent outcomes. The bot needs Attach Files in ticket channels to save proof; no privileged Message Content intent is required.

## Applicant workflow
Use the usual partnership panel. The bot shares your ad and required ping in the ticket. Applicant uses /ticket proof screenshot:<upload> to submit one PNG/JPEG/WebP up to 8 MB. They may attach images normally for manual staff review; ordinary attachments alone do not trigger AI. The slash command explicitly discloses enabled AI processing; screenshots and relevant ads are sent to the OpenAI API, with store:false, but OpenAI's applicable API data handling still applies. Crop unrelated sensitive content. Staff can view the posted proof in the private ticket. No API call in manual mode or on free servers.

Automatic mode: high confidence visual matches can publish automatically with the configured outgoing ping; unclear/failed reviews go to staff. Hybrid: a matching review offers Approve & Publish, which requires a staff click. Staff can use the ordinary approval controls to override or handle uncertain proof. Manual: staff handle everything without an AI request. Existing registered-server automatic matching remains unchanged.

Screenshot-only proof can be edited or misleading. The AI compares visible ad, invite, target server and apparent ping, not actual notification delivery or authentic message identity. Automatic mode explicitly accepts this risk; choose Hybrid for review. Even high-confidence AI can be wrong. API failures or temporarily busy review workers fall back to staff. Premium, current mode, current review policy and invite are rechecked before AI-driven publication. Actual posting still uses existing ticket safeguards.

## Verification
JavaScript syntax and unit tests (including mocked image provider calls) included. No live Discord/OpenAI/PostgreSQL credentials were used. Test on a private server with no-ping rules before enabling real automatic publication.
