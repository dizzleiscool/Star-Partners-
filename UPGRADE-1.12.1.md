# Star Partners 1.12.1 — Advertisement Format

A server administrator can run /settings → Partnerships → Ad Format and choose Embed or Plain Message. Alternatively use /settings-tools format type:message or type:embed.

This is a free, per-receiving-server setting. Existing servers and new registrations default to Embed. The PostgreSQL column is added automatically; no new environment variables or reset required. The preference is not changed by running setup again.

Both registered partnerships and ticket publications (manual, hybrid and AI-approved automatic) use the recipient's chosen format. In a registered two-server partnership, each server can use a different format. Request previews, ticket panels, Scout and logs remain unchanged. Existing published ads remain unchanged.

Plain Message posts the submitted advertisement as Discord Markdown with the invite added if absent, plus the approved ping above it. Link preview embeds are suppressed. Mentions inside the advertisement are neutralized so only the approved ping can notify. An oversized message is rejected rather than split or truncated, preserving the existing one-message-per-ad removal tracking. Use a shorter ad or Embed if the full message exceeds Discord's content limit. Existing bot permission requirements remain unchanged.

All offline tests and syntax checks are included; live Discord/PostgreSQL testing is still required.
