import os
from urllib.parse import urlencode

BOTS = {
    'voice': {'name':'VoiceMaster','number':'01','icon':'◉','tag':'VOICE & ACTIVITY','desc':'Create your own space. Temporary voice rooms, custom controls and activity rankings.', 'features':['Join-to-create channels','Room controls','Voice activity rankings'], 'commands':['-vc panel','-vc lock','-vc unlock','-vc claim','-vc limit','-vc transfer']},
    'protection': {'name':'Protection','number':'02','icon':'◇','tag':'SECURITY & MODERATION','desc':'Stay in control. Anti-nuke, anti-raid, permission monitoring and security tools.', 'features':['Anti-nuke protection','Anti-raid controls','Security whitelists'], 'commands':[',help',',ban',',kick',',jail',',purge',',whitelist']},
    'vouch': {'name':'Vouch','number':'03','icon':'✓','tag':'TRUST & REPUTATION','desc':'Build a trusted community with member endorsements and reputation roles.', 'features':['Member endorsements','Role verification','Reputation records'], 'commands':[',vouch',',vouchlist']},
    'premium': {'name':'Premium','number':'04','icon':'✦','tag':'ALL-IN-ONE','desc':'A unified toolkit for community management, engagement and automation.', 'features':['Tickets and giveaways','Community management','Activity and reputation'], 'commands':[',help',',ticket',',giveaway',',leaderboard']},
}

def catalog():
    result = []
    for slug, bot in BOTS.items():
        cid = os.getenv(slug.upper()+'_CLIENT_ID','')
        perms = os.getenv(slug.upper()+'_PERMISSIONS','0')
        invite = 'https://discord.com/oauth2/authorize?' + urlencode({'client_id':cid,'scope':'bot applications.commands','permissions':perms,'integration_type':0}) if cid.isdecimal() and perms.isdecimal() else None
        result.append(dict(bot, slug=slug, invite=invite))
    return result
