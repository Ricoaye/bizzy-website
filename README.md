# BIZZY® / Premium Website

A responsive black-and-chrome website for the Bizzy VoiceMaster, Protection, Vouch and Premium Discord bots. Python FastAPI + Jinja + PostgreSQL, with a local SQLite preview. No Node build required.

## Included and not included

- Homepage, configurable Discord invites, searchable starter command directory, status, documentation, premium information and starter legal pages.
- Discord OAuth2 authorization-code sign-in with server-side sessions, one-use OAuth state, CSRF checks, and live Discord server permission checks on each protected server page or write.
- Per-guild desired settings, private leaderboard snapshots, audit trail, owner-only announcement editor and status console.
- Authenticated bot bridge, heartbeat and metrics ingestion, automatic table creation, and Docker/Railway deployment.
- A discord.py bridge cog is provided. It can automatically report connection status and member counts. Actual command prefixes, protection policy, whitelist, channel/role settings and existing activity totals require integration with your bot code. The website never claims these settings have been applied. No existing bot files or DB schema were supplied.
- This is not an existing-bot replacement. No payments, subscription enforcement, automated role restoration, remote moderation, or live Discord logs are included. Premium is the website edition, not a billing plan. Starter command names and legal text require your review.

## 1. Preview on Windows or locally

Extract the ZIP, open a terminal in the folder containing `requirements.txt`, then run:

```powershell
py -m venv .venv
.venv\Scripts\Activate.ps1
pip install -r requirements.txt
Copy-Item .env.example .env
python -m uvicorn app.main:app --host 127.0.0.1 --port 8000
```

On macOS/Linux use `python3 -m venv .venv`, `source .venv/bin/activate`, `cp .env.example .env` instead. Open http://localhost:8000. The public site works without credentials. The local preview uses a SQLite file automatically; Discord login needs credentials. Use exactly the configured PUBLIC_URL in your browser and callback. Stop with Ctrl+C.

## 2. Deploy to Railway

1. Create a private GitHub repository and upload the extracted project contents, including hidden `.gitignore` and `.env.example`, but **never** upload a real `.env`, tokens, DB dumps or secret keys.
2. In Railway create a project (or use your current bot project). Add a new service from the GitHub repository. Keep it separate from the bot services. The Dockerfile and railway.json configure the start command and `/health` probe automatically.
3. Add a **new PostgreSQL service** for the website. In the website service Variables, set `DATABASE_URL` to `${{Postgres.DATABASE_URL}}` (replace `Postgres` with the actual database service name; use Railway's variable reference picker). Keep the database on private networking; do not expose its TCP port publicly. Do not point this at your existing bot DB unless you intentionally want the website tables there.
4. In the website service Settings → Networking → Public Networking, generate a domain. Set `PUBLIC_URL` to the exact HTTPS origin, for example `https://your-bizzy-service.up.railway.app` (no path). Do not set a fake example domain. The service binds to Railway's injected `PORT` automatically. Set the remaining variables below and redeploy. If initial deployment fails before variables are set, configure them then redeploy.
5. Visit `/health` (should return `{"status":"ok"}`), then visit the homepage and test Discord sign-in. Railway usage may incur charges.

## 3. Configure Discord login

Open https://discord.com/developers/applications and create a separate application, e.g. Bizzy Dashboard. In OAuth2, copy the Client ID and Client Secret into website variables `DISCORD_CLIENT_ID` and `DISCORD_CLIENT_SECRET`. Add this exact redirect URL to the application's OAuth2 redirect list:

```
https://YOUR-RAILWAY-DOMAIN/auth/callback
```

For local development add `http://localhost:8000/auth/callback`. The code requests `identify` and `guilds`, not access to DMs or member account passwords. Never place the client secret or a bot token in frontend files. Discord OAuth login does not install bots. The user must own a server or have Administrator / Manage Server privileges to manage it; the website checks Discord again on every server read and write, and fails closed if unavailable.

## 4. Add your bots and owners

Set these website variables using each bot's own application ID (not its token):

| Variable | Value |
|---|---|
| `VOICE_CLIENT_ID` | VoiceMaster application ID |
| `PROTECTION_CLIENT_ID` | Anti-nuke application ID |
| `VOUCH_CLIENT_ID` | Vouch application ID |
| `PREMIUM_CLIENT_ID` | All-in-one application ID |
| `OWNER_IDS` | Your Discord user IDs, separated by commas |
| `SUPPORT_URL` | Your actual HTTPS support server invite or contact page |

Enable Guild Install for each bot in Discord's Developer Portal and check that bot/app-command installation is allowed. Set each `*_PERMISSIONS` to the permission integer needed by that bot (defaults to 0, not Administrator). Review the scopes and permissions in Discord's URL generator; don't grant unnecessary privileges. If a bot is private, only permitted installers can invite it. Unconfigured invite buttons are visibly disabled. Owner IDs can access `/owner` to publish a homepage announcement; they cannot bypass server permission checks.

To edit bot names, descriptions, and command examples, edit `app/catalog.py`. VoiceMaster examples use `-`; other bot examples use `,`. Verify them against your actual code.

## 5. Connect the running Discord bots

See `integrations/README.md`. Each bot service needs its own bridge key, the website URL, the bridge cog, and `httpx` installed. The bridge sends guild membership heartbeats and member counts to the website, not bot tokens. Your existing bot database stays separate. To enable real settings application or real rankings, write adapter callbacks that map these fields to the bot's existing configuration and stats methods. In particular, do not wire an unvalidated website whitelist or disabled state directly into security-sensitive bot behavior.

## 6. Production checklist

- Confirm Discord login with your account, then a non-admin account. Verify unauthorized users cannot access server or owner pages. Verify the website domain and redirect use HTTPS.
- Review all configured bot commands, invite permissions, and legal pages; add a real contact and retention/deletion policy for Discord IDs, session tokens, audit data and stats. Do not enable public launch before review. Decide whether member stats collection is appropriate and notify server users. Member IDs are stored only when submitted by the adapter.
- Protect PostgreSQL access, configure database backups and secret rotation, and add service-level rate limits / monitoring before a large public launch. OAuth access tokens are stored server-side in the website DB (not encrypted by the application); restrict database access and enable appropriate encryption at rest. No refresh tokens are stored. Sessions expire within eight hours; expired records are removed on login. Set an external scheduled cleanup/retention policy if necessary. Logout deletes the local session, not the Discord OAuth grant; users can revoke authorization in Discord settings.
- The heartbeat protocol assumes one authoritative process per bot slug, maximum 5,000 guild IDs per heartbeat. Sharded/multi-process bots need an aggregate heartbeat adapter. Live status is last reported connectivity, not an independent uptime SLA.
- The app uses simple synchronous DB operations and opens short-lived connections; use connection pooling and a more extensive load/security review before large-scale production.
- Test backups, your bot's settings validation and rollback before enabling any write handlers. Never automatically disable anti-nuke or whitelist users solely based on untrusted desired config.

## Tests

`pip install pytest` then `python -m pytest -q` in the project folder. Tests use temporary SQLite and simulated Discord API responses, not real credentials or a live PostgreSQL database.

## Official references

- Railway FastAPI deployment: https://railway.com/guides/fastapi
- Railway PostgreSQL: https://docs.railway.com/databases/postgresql
- Discord OAuth2: https://docs.discord.com/developers/topics/oauth2

Project layout: `app/main.py` routes and authentication, `app/db.py` persistence/schema, `app/catalog.py` bot directory, `app/templates/` HTML, `app/static/` CSS/JS/logo, `integrations/` Discord bridge, `tests/` automated tests. All source is editable.
