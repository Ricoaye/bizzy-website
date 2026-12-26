# Connect each existing bot

1. Generate a unique key for each bot: `python -c "import secrets; print(secrets.token_urlsafe(48))"`.
2. Set the matching website variable (e.g. `VOICE_BRIDGE_KEY`). In the **VoiceMaster bot service**, set `BIZZY_BOT_SLUG=voice`, `BIZZY_WEBSITE_URL=https://your-real-website-domain`, and `BIZZY_BRIDGE_KEY` to that same voice key. Other slugs: `protection`, `vouch`, `premium`. Use different keys across bots.
3. Copy `bizzy_bridge.py` into your bot project. Add `httpx>=0.28,<1` to its requirements. In your existing async setup hook, load it with `await bot.load_extension("bizzy_bridge")` (use `cogs.bizzy_bridge` if in a cogs folder). Do not replace your existing setup_hook. Restart and check `/status`.
4. For full integration, do not also load the default extension; instead import `BizzyBridge` and add it once in your setup hook, with callbacks:

```python
from bizzy_bridge import BizzyBridge
import os

async def collect_metrics(guild):
    # Replace this example with your actual database queries.
    # Empty rankings are preferable to invented data.
    if guild.member_count is None:
        return None
    return {"members": guild.member_count, "voice_seconds": [],
            "messages": [], "streaming_seconds": []}

async def apply_settings(guild, config):
    # Implement your existing bot's own setters here. Validate permissions,
    # IDs, server ownership, and protection policies before any mutation.
    # Raising prevents the bridge from treating a config as handled.
    raise NotImplementedError("Map desired settings to your existing bot code")

# Inside existing async setup_hook:
# await bot.add_cog(BizzyBridge(bot, os.environ['BIZZY_BOT_SLUG'],
#     os.environ['BIZZY_WEBSITE_URL'], os.environ['BIZZY_BRIDGE_KEY'],
#     apply_settings=apply_settings, collect_metrics=collect_metrics))
```

The default cog reports heartbeat every minute and member counts roughly every 15 minutes. It does not modify server settings. Only use the example callback after implementing it; it intentionally raises an exception. Do not treat website settings as verified or applied; add confirmation logic if your bot needs it.

## Bridge API

Every endpoint requires `X-Bridge-Key` matching the bot slug. Use HTTPS. Do not send tokens or secrets in URLs. Each bot can only access its own data namespace and must report the guild first.

- `POST /api/bridge/voice/heartbeat`: `{"guild_ids":["123456789012345678"]}`. Replaces the bot's authoritative guild membership list. Empty list is valid. Connection goes stale after 180 seconds.
- `GET /api/bridge/voice/123456789012345678/settings`: returns `{"config":{},"updated":0}` until desired config is saved. Config fields: `prefix`, `enabled`, `log_channel`, `role_id`, `whitelist` (list of Discord IDs; protection only). No default is pushed automatically.
- `POST /api/bridge/voice/123456789012345678/metrics`: send `{"members":123,"voice_seconds":[{"user_id":"123456789012345679","value":3600}],"messages":[],"streaming_seconds":[]}`. Values are nonnegative integers; rankings max 25 per type. Store aggregate counts, not message contents. Snapshot replaces prior one. Rank order is sorted on the website. Report true counts only.
- `GET /api/status`: public aggregate connection status and server counts. No private server IDs or rankings are exposed.

Rotate a key by updating both website and bot variables, then restarting both. If a key leaks, rotate it immediately. A trusted bot bridge can report its own guild membership, so protect bridge keys as credentials. The website does not independently verify guild membership with bot tokens. For very large/sharded deployments, merge shard membership and metrics before reporting. Each guild's leaderboard snapshot is visible only to users with appropriate Discord server permissions.
