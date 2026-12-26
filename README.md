# Star Partners — MVP
By 5stars4suko. Public Discord bot with PostgreSQL.

1. Create a Discord application, enable Public Bot and Guild Install. Install with bot and applications.commands scopes. Grant View Channel, Send Messages, Embed Links, Read Message History. Do not grant Administrator.
2. Upload this folder to a private GitHub repository. Deploy it as a Railway service and add a PostgreSQL service.
3. Set DISCORD_TOKEN, APPLICATION_ID, DATABASE_URL (reference your PostgreSQL service), and DEVELOPER_IDS (comma-separated Discord user IDs) in Railway Variables. Never publish tokens. Start command: npm start.
4. Invite the bot to two test servers. Run /setup in each, using a permanent invite and dedicated channel. Automatic/hybrid modes opt in to matching; manual mode requires approval. Matching runs every ten minutes. /partners shows incoming requests. /approve takes the requesting server ID.
5. /devcode creates a single-use premium code; /redeem activates it. Free limit 10 and premium 50 successful partnerships per rolling 24 hours.

This is an untested MVP, not production-ready. Use one replica only. No payment integration, web dashboard, featured listings, configurable pings, analytics, automatic invite revalidation, removal of old ads, request notifications, or premium transfer/revocation yet. Member counts are captured at setup. Pending automatic failures may need manual intervention; crash recovery and transactional publishing need further work. Test before public release. Pricing is not enforced by this code.

## v1.1.0 developer controls
Set DEVELOPER_IDS to comma-separated Discord user IDs. Use /dev panel or /dev subcommands. Existing database is migrated automatically on startup. /announcements enabled:true opts a server into broadcasts. Reset disables registration and clears pending requests only; active advertisements are retained. Reload refreshes slash commands, not environment variables. Global blacklist blocks future partnerships. Lists show up to 20 entries. Live Discord/Postgres testing is required.

## v1.3.0 settings
Use `/mode` to change mode without repeating setup. `/settings` opens interactive settings. Subcommands: requirements (minimum members), channel, advertisement, invite, pings. Manage Server permission required. Pings apply to advertisements posted in your own server only, default none. Existing server records are preserved by an additive migration. Keep the Railway start command `npm run register && npm start`.

## v1.4.0 channel routing
Use `/settings-tools request-channel channel:#partnership-requests` and `/settings-tools log-channel channel:#partnership-logs`. Both are optional; omit channel to reset. Unconfigured request channels fall back to the advertisement channel; unconfigured logs are disabled. Configure staff-only channel permissions in Discord yourself. The bot needs View Channel, Send Messages and Embed Links. Existing pending request messages are not moved. Logs are best-effort and do not block successful partnerships. Existing database records are preserved.

## v1.5.0 partnership tickets
Run `/ticket setup` with a private category, staff role and optional log channel. Run `/ticket panel` in the public request channel. Bot needs Manage Channels, Manage Roles, View Channel, Send Messages, Embed Links and Read Message History. Staff must verify reciprocal advertisement before approving. Approve button uses no ping; `/ticket approve` allows none/here/everyone/custom role. Close deletes the ticket channel; export first using `/ticket transcript` (administrator only, latest 100 messages, text only). External tickets are tracked separately from automatic partnerships. Existing database is retained. Live testing required.

## v1.6 automatic setup
Run `/quick setup` to open the interactive wizard and enter your advertisement and permanent invite. Optional mode defaults to manual, minimum 10, ping none. `/setup-tools custom` selects existing channels and staff role; `/setup-tools repair` restores missing resources using saved settings; `/setup-tools status` checks resource existence. Assign staff roles manually. Existing channels are reused without overwriting permissions; private staff channels must already be private. Setup is not transactional; partial Discord resources can remain after failure. Verified Partner role is created but not automatically assigned. No new environment variables. Live testing required.

## v1.8.0 branding
Rerun `/dev starpartner` to rename saved channels in place and refresh panels, topics and permissions. Existing forum tags are preserved; missing default tags are appended if space allows. Support category selection shares one open support ticket per user. Status is a setup-time snapshot, not live monitoring. No custom banner asset or payment automation. Test on Discord before production.

## v1.9.0 flexible quick setup
`/quick setup` accepts optional existing channels: channel, panel, requests, logs, ticketlogs, info; plus category and staff. Omit any option to reuse its saved resource or create a missing resource. Existing channel permissions are not overwritten; private staff channels must already be private. Existing mode, minimum and ping are retained when omitted. Advertisement and invite remain required. The Discord slash command options are the selection interface; there is no separate confirmation wizard.

## v1.9.2
Quick setup moved to `/quick setup`; `/setup-tools custom`, `/setup-tools repair`, and `/setup-tools status` remain. Global command registration replaces the old schema.

## 1.9.2 ticket approval
Click Approve, choose no ping, here, everyone or a custom role, then confirm publication. Existing ticket buttons also open the selector (even if their old label says no ping). Slash approval remains available.

## 1.9.3 ownership tracking
Enable Server Members Intent in Discord Developer Portal > Bot before deployment. `/settings-tools leave-removal enabled:true` enables removal per server (default false). `/partners list`, `/partners owner id:`, `/partners lookup id:`, `/partners transfer id: user:`, `/partners remove id:` manage ticket partnerships. New approvals store original advertisement IDs and owner. Legacy approvals without message IDs and automatic pairs are not removed. Departures while the bot is offline are not reconciled. Failed deletions are logged and can be retried manually. No database reset needed.

## 1.9.4 permissions
Quick/custom/repair setup checks individual permissions and reports missing permissions by name. Optional Attach Files and Mention Everyone overwrites are only granted when the bot has those permissions. Existing selected channels are checked for message history access and the ticket category for management access. Administrator is not required. The updated invite requests individual permissions; existing installations may need role permission changes. Live Discord testing remains required.

### v1.9.5
Setup uses explicit overwrite types, avoids granting management permissions in overwrites, filters channel overwrites by effective permissions, and logs the failing resource and overwrite bits. Keep the bot role above partnership roles. Existing channels are preserved. Live Discord verification required.

## Star Scout (Premium only)
An active per-server Premium entitlement is required. See UPGRADE-1.10.1.md and UPGRADE-1.10.0.md for private channel setup, source configuration, scan controls, staff lead tracking and deployment notes.

## Premium AI AutoReview (1.11.0)
See UPGRADE-1.11.0.md for screenshot submission, mode behavior, API setup, limitations and review settings.

## Interactive setup, settings and re-partnership cooldown (1.12.0)
See UPGRADE-1.12.0.md.

## Advertisement format (1.12.1)
Use /settings → Partnerships → Ad Format or /settings-tools format type:message to switch future advertisements between plain messages and embeds in your server. Both free and Premium servers can change this setting.

## Unlimited AI AutoReview (1.12.2)
Premium servers have no review-count quotas. See UPGRADE-1.12.2.md. Provider usage charges and concurrency safeguards still apply.

## Guided AutoReview and direct screenshot proof (1.12.3)
See UPGRADE-1.12.3.md for applicant greetings, direct uploads with bot mention, optional Message Content intent for untagged uploads, and the slash-attachment fix.

### AutoReview troubleshooting (1.12.4)
Use `/autoreview logs` and Railway logs to identify provider errors. See UPGRADE-1.12.4.md.

## Groq-only AI AutoReview (1.12.5)
Groq replaces OpenAI. Follow UPGRADE-1.12.5.md for current setup. Earlier notes referencing OpenAI are historical.

## Cloudflare Workers AI AutoReview (1.12.6)
Cloudflare is now the only AI provider. See UPGRADE-1.12.6.md for the complete setup; earlier provider instructions are historical.

## Incomplete Cloudflare response fix (1.12.7)
See UPGRADE-1.12.7.md. Existing Cloudflare configuration is unchanged.
