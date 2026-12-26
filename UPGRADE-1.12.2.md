# Star Partners 1.12.2 — Unlimited Premium AI AutoReview

AI AutoReview no longer has the former daily per-server, daily global, or three-attempt-per-ticket quotas. The old AUTOREVIEW_GLOBAL_DAILY_LIMIT variable is ignored and can be removed, and saved daily settings are ignored and removed on subsequent settings saves. The Daily Limit control and slash option have been removed. /autoreview settings and /settings → AI AutoReview show Unlimited.

Premium and eligible-mode checks, open/private ticket requirements, original applicant checks, one simultaneous review per ticket and the existing four simultaneous provider-call protection remain. If all workers are busy, proof is saved for staff review or the applicant can retry later. Provider billing, rate limits and API availability still apply. No new environment variables or database migration are required. The separate successful registered-partnership allowance (50 Premium / 10 Free per rolling 24h) and re-partnership cooldown are unchanged.

Upload the new project files and redeploy. Offline syntax and tests are included; live Discord, database and API testing remain necessary.
