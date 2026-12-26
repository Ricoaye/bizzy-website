"""Drop-in discord.py 2.x cog. Install httpx in the bot environment.
Heartbeat is automatic; actual settings and activity collection are opt-in hooks.
Never expose BRIDGE_KEY in Discord messages or browser code.
"""
import os, logging
import httpx
from discord.ext import commands, tasks

log = logging.getLogger(__name__)

class BizzyBridge(commands.Cog):
    def __init__(self, bot, slug, base_url, key, apply_settings=None, collect_metrics=None):
        if slug not in ('voice','protection','vouch','premium') or len(key)<32:
            raise ValueError('Set a valid bot slug and bridge key')
        if not base_url.startswith('https://'):
            raise ValueError('Use your HTTPS website URL')
        self.bot, self.slug = bot, slug
        self.url = base_url.rstrip('/')+'/api/bridge/'+slug
        self.client = httpx.AsyncClient(headers={'X-Bridge-Key':key}, timeout=15)
        self.apply_settings, self.collect_metrics = apply_settings, collect_metrics
        self.applied = {}
        self.metrics_tick = 0
    async def cog_load(self):
        self.sync.start()
    async def cog_unload(self):
        self.sync.cancel()
        await self.client.aclose()
    @tasks.loop(seconds=60)
    async def sync(self):
        if not self.bot.is_ready(): return
        guilds = list(self.bot.guilds)
        try:
            response=await self.client.post(self.url+'/heartbeat',json={'guild_ids':[str(g.id) for g in guilds]})
            response.raise_for_status()
        except httpx.HTTPError as exc:
            log.warning('Bizzy heartbeat failed: %s',type(exc).__name__); return
        self.metrics_tick=(self.metrics_tick+1)%15
        for guild in guilds:
            try:
                if self.apply_settings:
                    r=await self.client.get(f'{self.url}/{guild.id}/settings'); r.raise_for_status()
                    data=r.json(); config=data['config']
                    if config and self.applied.get(guild.id)!=config:
                        # Your handler must validate channel/role ownership, bot permissions,
                        # and security policy before updating your own database.
                        await self.apply_settings(guild,config)
                        self.applied[guild.id]=config
                if self.collect_metrics and self.metrics_tick==1:
                    # Return totals from your existing stats store; do not manufacture rankings.
                    metrics=await self.collect_metrics(guild)
                    if metrics is not None:
                        r=await self.client.post(f'{self.url}/{guild.id}/metrics',json=metrics); r.raise_for_status()
            except Exception as exc:
                log.warning('Bizzy bridge guild %s: %s',guild.id,type(exc).__name__)
    @sync.before_loop
    async def before_sync(self):
        await self.bot.wait_until_ready()

async def setup(bot):
    # Loading this extension enables heartbeat and member counts only.
    # For full stats/settings, instantiate BizzyBridge with your own async handlers.
    async def members(guild):
        return {'members':guild.member_count} if guild.member_count is not None else None
    await bot.add_cog(BizzyBridge(bot,os.environ['BIZZY_BOT_SLUG'],os.environ['BIZZY_WEBSITE_URL'],os.environ['BIZZY_BRIDGE_KEY'],collect_metrics=members))
