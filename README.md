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
