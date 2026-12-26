# Star Partners 1.12.0 — Interactive setup and settings

Replace your existing GitHub files, redeploy on Railway and retain the same DATABASE_URL. The bot migrates the existing database automatically, retaining Premium, Scout, AI AutoReview and existing partnerships. Global slash commands may take time to refresh.

## Interactive commands
- /setup and /quick setup open a private interactive wizard. Enter advertisement, permanent invite, member minimum, select mode and default ping, and optionally select existing channels and dedicated staff role. Confirm & Apply creates/reuses resources via existing setup logic. Cancel before applying makes no changes. Existing configuration is pre-filled, and unrelated roles/channels are not deleted or reordered. Setup draft expires after 30 minutes or restart.
- /settings opens the category menu: Setup Settings, Partnerships, Star Scout, AI AutoReview, Re-partnership Cooldown, Premium & Subscription. The actual controls edit settings, navigate to the wizard, configure Scout channels/interval/pause, AI limits/pings/requirements, etc. Premium is checked before premium configuration. More advanced Scout commands remain available.
- Discord does not support a directly executable root command and subcommands under that same name; older direct /setup custom, /setup repair, /setup status are now /setup-tools custom, repair, status. Older /settings subcommands moved to /settings-tools. /mode, /scout and /autoreview remain unchanged.

## Cooldown
Default 0 (disabled) on all servers. /cooldown shows the current duration. /cooldown duration:7 unit:days sets seven days; /cooldown duration:0 disables. Units minutes, hours, days, maximum 365 days; default unit hours if omitted. The settings panel also includes this control.
The clock starts at the most recent successfully published partnership, not a declined or pending application. It is tied to the server ID, not a user or invite, so switching applicants does not reset it. The bot checks on new requests and again when publishing, including AI approval. For two registered servers both cooldowns must be satisfied; for ticket partnerships the receiving server's cooldown applies. Existing historical approvals are backfilled where timestamps exist. Existing active partnerships still prevent another ad until ended; zero disables only this new time restriction, not duplicate prevention, submission throttles, or daily limits.
- Ticket partnerships: /partners remove id:<ticket ID> removes the prior ad; then a new ticket can be submitted when eligible.
- Registered-server partnerships: /partners end server:<other guild ID> ends the current partnership and removes the original bot advertisements where available. If a removal fails, status remains terminating; fix permissions and retry. Older registered partnerships did not store original channel IDs, so the current configured channel is used as fallback; check for leftover older advertisements if channels changed.
- Registered renewals require a deliberate /partner request; background matching never repeatedly reposts former partners. Daily registered publication caps remain enforced after endings and renewals.

Syntax and unit tests are included, but no live Discord or PostgreSQL instance has been used in this environment. Test setup and renewal on a private test server first.
