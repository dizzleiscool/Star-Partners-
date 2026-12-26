# Star Partners 1.10.0 — Star Scout

Deploy the updated files over the previous version with the existing DISCORD_TOKEN, APPLICATION_ID and DATABASE_URL. Scout creates two new PostgreSQL tables at startup; no existing partnership data or roles are deleted or reordered.

## Setup
1. Run /quick setup if Star Partners is not already configured.
2. Run /scout setup (optional staff role: an additional dedicated staff/advertising role).
3. Run /scout settings interval:5 (5–60 minutes, default 60).
4. Run /scout source action:list, then /scout search.

Nine private channels are created. Your configured Partnership Staff, Partnership Manager and optional extra staff role can access ordinary Scout channels. Settings/logs are limited to the configured Partnership Manager and Discord administrators. Discord administrators always bypass channel overwrites. /scout repair reapplies privacy after role configuration changes. No role creation or reordering is performed by Scout. The bot needs Manage Channels, Manage Roles, View Channel, Send Messages and Read Message History.

## Sources
- directory (enabled): eligible Minecraft-themed registered advertisements already visible through Star Partners' browse system.
- modrinth (enabled): public Minecraft project search. Some candidates are project communities, not SMPs; staff should review.
- curseforge (optional): set CURSEFORGE_API_KEY at deployment, then /scout source action:toggle name:curseforge.
- feed (optional): the deployment operator may set SCOUT_FEED_URL to an authorized public HTTPS JSON feed with array entries {title,description,category,invite}. No website is required for built-in sources. Arbitrary external URLs cannot be added by guild staff on this multi-tenant bot.

Use /scout source action:list, action:toggle or action:test. Discovery validates Discord invites, excludes known partners and blocked targets, deduplicates per guild, and categorizes by the same 10–250, 251–750, 751–2000, 2001+ brackets used by Star Finder. Keyword-based type filters are not verified classifications. Discovery does not send messages to other servers, contact owners, join guilds, or publish partnerships. Lead buttons only track staff progress; actual partnerships remain under existing Star Partners workflows. New leads are not guaranteed at every interval. Manual scans have a five-minute cooldown. Shared external API results are cached for five minutes. The scheduler polls every minute and may run later under load.

Other commands: /scout filters, /scout stats, /scout leads, /scout leaderboard, /scout blacklist, /scout pause, /scout resume, /scout toggle, /scout reset confirm:RESET, /scout uninstall confirm:UNINSTALL. Reset clears lead records (not old messages); uninstall removes only tracked channels and an empty tracked category and retains data.

Syntax and source helper tests are included. Live Discord, PostgreSQL and third-party API integration tests require deployment credentials and have not been performed.
