import os, time, secrets, hashlib, json, re
from contextlib import asynccontextmanager
from urllib.parse import urlencode, urlparse
from pathlib import Path
import httpx
from dotenv import load_dotenv
from fastapi import FastAPI, Request, HTTPException, Form, Header
from fastapi.responses import HTMLResponse, RedirectResponse, JSONResponse
from fastapi.staticfiles import StaticFiles
from fastapi.templating import Jinja2Templates
from pydantic import BaseModel, Field
from starlette.concurrency import run_in_threadpool
from app.catalog import BOTS, catalog
from app.db import Database

load_dotenv()
ROOT=Path(__file__).parent
PUBLIC=os.getenv('PUBLIC_URL','http://localhost:8000').rstrip('/')
SECURE=PUBLIC.startswith('https://')
API='https://discord.com/api/v10'
COOKIE='bizzy_session'
TTL=3600*8
DB=Database(os.getenv('DATABASE_URL',''),os.getenv('SQLITE_PATH','bizzy.sqlite3'))
OWNERS={x.strip() for x in os.getenv('OWNER_IDS','').split(',') if x.strip()}
CID=os.getenv('DISCORD_CLIENT_ID',''); SECRET=os.getenv('DISCORD_CLIENT_SECRET','')
SUPPORT=os.getenv('SUPPORT_URL','')
if urlparse(SUPPORT).scheme!='https': SUPPORT=''

def now(): return int(time.time())
def digest(s): return hashlib.sha256(s.encode()).hexdigest()
def snow(s): return bool(re.fullmatch(r'[0-9]{15,22}',s))
def check_bot(bot):
    if bot not in BOTS: raise HTTPException(404,'Unknown bot')
def can_manage(guild):
    try: return bool(guild.get('owner') or (int(guild.get('permissions','0')) & (8|32)))
    except (ValueError,TypeError): return False

def bridge_auth(bot,key):
    check_bot(bot)
    expected=os.getenv(bot.upper()+'_BRIDGE_KEY','')
    if len(expected)<32 or not key or not secrets.compare_digest(key,expected): raise HTTPException(401,'Invalid bridge credential')

def connected(bot,guild):
    row=DB.one('SELECT seen FROM web_bot_guilds WHERE bot=? AND guild_id=?',(bot,guild))
    return bool(row and row['seen']>now()-180)

def session(request):
    sid=request.cookies.get(COOKIE,'')
    if not sid or len(sid)>128: return None
    s=DB.one('SELECT * FROM web_sessions WHERE sid=? AND expires>?',(digest(sid),now()))
    if s: s['user']=json.loads(s['user_json'])
    return s

def require_session(request):
    s=session(request)
    if not s: raise HTTPException(401,'Sign in with Discord first')
    return s

def csrf(s, value):
    if not value or not secrets.compare_digest(s['csrf'],value): raise HTTPException(403,'Invalid form token')

async def discord_get(path, token):
    try:
        async with httpx.AsyncClient(timeout=10) as client:
            r=await client.get(API+path,headers={'Authorization':'Bearer '+token})
        if r.status_code==401: raise HTTPException(401,'Discord session expired. Sign out and sign in again.')
        if r.status_code!=200: raise HTTPException(503,'Discord is temporarily unavailable')
        return r.json()
    except httpx.HTTPError: raise HTTPException(503,'Discord is temporarily unavailable')

async def guilds(s):
    # Discord allows up to 200 guilds per page; paginate for larger accounts.
    out=[]; after=''
    for _ in range(10):
        page=await discord_get('/users/@me/guilds?limit=200'+('&after='+after if after else ''),s['token'])
        if not isinstance(page,list): raise HTTPException(503,'Invalid Discord response')
        out.extend(page)
        if len(page)<200: break
        new_after=max((str(g['id']) for g in page),key=int)
        if new_after==after: break
        after=new_after
    return [g for g in out if can_manage(g)]

async def authorized(request,guild):
    s=require_session(request)
    if not snow(guild): raise HTTPException(404,'Unknown server')
    g=next((g for g in await guilds(s) if g['id']==guild),None)
    if not g: raise HTTPException(403,'You need Manage Server or Administrator permissions in this server')
    return s,g

def statuses():
    rows={r['bot']:r for r in DB.execute('SELECT * FROM web_bot_status',fetch=True)}
    return [dict(b, status=('Online' if now()-rows[b['slug']]['seen']<180 else 'Offline') if b['slug'] in rows else 'Not connected', guild_count=rows.get(b['slug'],{}).get('guild_count')) for b in catalog()]

def render(request,name,**ctx):
    s=ctx.pop('session',None)
    if s is None: s=session(request)
    return templates.TemplateResponse(request=request,name=name,context=dict(user=s['user'] if s else None,csrf=s['csrf'] if s else '',owner=bool(s and s['user']['id'] in OWNERS),support=SUPPORT,oauth_ready=bool(CID and SECRET),**ctx))

@asynccontextmanager
async def lifespan(app):
    if SECURE and not DB.url: raise RuntimeError('Production requires DATABASE_URL')
    if bool(CID)!=bool(SECRET): raise RuntimeError('Configure both Discord OAuth credentials')
    if not SECURE and PUBLIC not in ('http://localhost:8000','http://127.0.0.1:8000'): raise RuntimeError('Use HTTPS for deployed websites')
    await run_in_threadpool(DB.init)
    yield

app=FastAPI(title='Bizzy',docs_url=None,redoc_url=None,openapi_url=None,lifespan=lifespan)
app.mount('/static',StaticFiles(directory=ROOT/'static'),name='static')
templates=Jinja2Templates(directory=ROOT/'templates')

@app.middleware('http')
async def headers(request,call_next):
    response=await call_next(request)
    response.headers['X-Content-Type-Options']='nosniff'
    response.headers['X-Frame-Options']='DENY'
    response.headers['Referrer-Policy']='no-referrer'
    response.headers['Content-Security-Policy']="default-src 'self'; script-src 'self'; style-src 'self'; img-src 'self' https://cdn.discordapp.com; connect-src 'self'; base-uri 'none'; frame-ancestors 'none'; form-action 'self'"
    if not request.url.path.startswith('/static/'): response.headers['Cache-Control']='no-store'
    if SECURE: response.headers['Strict-Transport-Security']='max-age=31536000'
    return response

@app.exception_handler(HTTPException)
async def errors(request,exc):
    if request.url.path.startswith('/api/') or request.url.path=='/health': return JSONResponse({'detail':exc.detail},status_code=exc.status_code)
    return templates.TemplateResponse(request=request,name='error.html',context={'message':exc.detail,'code':exc.status_code,'user':None,'owner':False,'support':SUPPORT,'oauth_ready':bool(CID and SECRET)},status_code=exc.status_code)

@app.get('/health')
def health():
    DB.one('SELECT 1 AS ok'); return {'status':'ok'}
@app.get('/',response_class=HTMLResponse)
def home(request:Request):
    notice=DB.one("SELECT value FROM web_site WHERE key='announcement'")
    return render(request,'home.html',bots=statuses(),announcement=notice['value'] if notice else '')
@app.get('/commands')
def commands(request:Request): return render(request,'commands.html',bots=catalog())
@app.get('/status')
def status(request:Request): return render(request,'status.html',bots=statuses())
@app.get('/api/status')
def api_status(): return {'bots':[{'name':b['name'],'status':b['status'],'guild_count':b['guild_count']} for b in statuses()]}
@app.get('/docs')
def docs(request:Request): return render(request,'docs.html')
@app.get('/privacy')
def privacy(request:Request): return render(request,'legal.html',kind='privacy')
@app.get('/terms')
def terms(request:Request): return render(request,'legal.html',kind='terms')
@app.get('/premium')
def premium(request:Request): return render(request,'premium.html')

@app.get('/login')
def login():
    if not CID or not SECRET: raise HTTPException(503,'Discord login has not been configured yet')
    DB.cleanup(); state=secrets.token_urlsafe(32)
    DB.execute('INSERT INTO web_oauth_states VALUES (?,?)',(digest(state),now()+600))
    response=RedirectResponse('https://discord.com/oauth2/authorize?'+urlencode({'client_id':CID,'redirect_uri':PUBLIC+'/auth/callback','response_type':'code','scope':'identify guilds','state':state}),303)
    response.set_cookie('bizzy_oauth',state,max_age=600,httponly=True,secure=SECURE,samesite='lax'); return response

@app.get('/auth/callback')
async def callback(request:Request,code:str='',state:str=''):
    cookie=request.cookies.get('bizzy_oauth','')
    if not code or not state or not cookie or len(state)>128 or not secrets.compare_digest(cookie,state): raise HTTPException(400,'Invalid or cancelled Discord login')
    row=DB.execute('DELETE FROM web_oauth_states WHERE state=? AND expires>? RETURNING state',(digest(state),now()),True)
    if not row: raise HTTPException(400,'Login expired. Try again.')
    try:
        async with httpx.AsyncClient(timeout=10) as client:
            r=await client.post(API+'/oauth2/token',data={'client_id':CID,'client_secret':SECRET,'grant_type':'authorization_code','code':code,'redirect_uri':PUBLIC+'/auth/callback'})
        if r.status_code!=200: raise HTTPException(400,'Discord login failed. Verify callback settings.')
        tok=r.json(); token=tok['access_token']
    except (httpx.HTTPError,KeyError,ValueError): raise HTTPException(503,'Discord login unavailable')
    u=await discord_get('/users/@me',token)
    user={k:u.get(k) for k in ('id','username','global_name','avatar')}
    old=request.cookies.get(COOKIE)
    if old: DB.execute('DELETE FROM web_sessions WHERE sid=?',(digest(old),))
    sid=secrets.token_urlsafe(48); expires=now()+min(TTL,int(tok.get('expires_in',TTL)))
    DB.execute('INSERT INTO web_sessions VALUES (?,?,?,?,?)',(digest(sid),token,json.dumps(user),secrets.token_urlsafe(32),expires))
    response=RedirectResponse('/dashboard',303); response.delete_cookie('bizzy_oauth'); response.set_cookie(COOKIE,sid,max_age=expires-now(),httponly=True,secure=SECURE,samesite='lax'); return response

@app.post('/logout')
def logout(request:Request,form_token:str=Form(...)):
    s=require_session(request); csrf(s,form_token)
    DB.execute('DELETE FROM web_sessions WHERE sid=?',(s['sid'],)); response=RedirectResponse('/',303); response.delete_cookie(COOKIE); return response

@app.get('/dashboard')
async def dashboard(request:Request):
    if not session(request): return RedirectResponse('/login',303)
    s=require_session(request); gs=await guilds(s)
    return render(request,'dashboard.html',session=s,guilds=gs)

@app.get('/dashboard/{guild}')
async def server(request:Request,guild:str):
    s,g=await authorized(request,guild)
    bots=[]
    for b in catalog():
        slug=b['slug']; setting=DB.settings(slug,guild); metrics=DB.one('SELECT data,updated FROM web_metrics WHERE bot=? AND guild_id=?',(slug,guild))
        bots.append(dict(b,connected=connected(slug,guild),config=setting['config'],updated=setting['updated'],metrics=json.loads(metrics['data']) if metrics else None,metrics_updated=metrics['updated'] if metrics else None))
    logs=DB.execute('SELECT * FROM web_audit WHERE guild_id=? ORDER BY created DESC LIMIT 20',(guild,),True)
    return render(request,'server.html',session=s,guild=g,bots=bots,logs=logs)

@app.post('/dashboard/{guild}/{bot}/settings')
async def save_settings(request:Request,guild:str,bot:str,form_token:str=Form(...),prefix:str=Form(...),enabled:bool=Form(False),log_channel:str=Form(''),role_id:str=Form(''),whitelist:str=Form('')):
    s,g=await authorized(request,guild); csrf(s,form_token); check_bot(bot)
    if not connected(bot,guild): raise HTTPException(409,'This bot has not reported a recent connection to this server')
    # Settings are desired values only; adapter must explicitly implement them.
    if not re.fullmatch(r'[^\s<>@]{1,5}',prefix): raise HTTPException(400,'Prefix must contain 1–5 non-space characters')
    if (log_channel and not snow(log_channel)) or (role_id and not snow(role_id)): raise HTTPException(400,'Invalid Discord ID')
    ids=list(dict.fromkeys(x.strip() for x in whitelist.split(',') if x.strip()))
    if len(ids)>50 or any(not snow(x) for x in ids): raise HTTPException(400,'Whitelist supports up to 50 comma-separated Discord IDs')
    config={'prefix':prefix,'enabled':enabled,'log_channel':log_channel,'role_id':role_id,'whitelist':ids if bot=='protection' else []}
    # Settings and audit entry commit together.
    with DB.connection() as conn:
        queries=[('INSERT INTO web_settings VALUES (?,?,?,?) ON CONFLICT(bot,guild_id) DO UPDATE SET config=excluded.config,updated=excluded.updated',(bot,guild,json.dumps(config),now())),('INSERT INTO web_audit VALUES (?,?,?,?,?,?)',(secrets.token_hex(16),guild,bot,s['user']['id'],'Saved desired configuration',now()))]
        for sql,params in queries: conn.execute(sql.replace('?','%s') if DB.url else sql,params)
    return RedirectResponse('/dashboard/'+guild,303)

@app.get('/owner')
def owner_page(request:Request):
    s=require_session(request)
    if s['user']['id'] not in OWNERS: raise HTTPException(403,'Website owner access required')
    notice=DB.one("SELECT value FROM web_site WHERE key='announcement'")
    return render(request,'owner.html',session=s,bots=statuses(),announcement=notice['value'] if notice else '')
@app.post('/owner/announcement')
def owner_save(request:Request,form_token:str=Form(...),announcement:str=Form('')):
    s=require_session(request); csrf(s,form_token)
    if s['user']['id'] not in OWNERS: raise HTTPException(403,'Website owner access required')
    if len(announcement)>280: raise HTTPException(400,'Announcement too long')
    DB.execute("INSERT INTO web_site VALUES ('announcement',?) ON CONFLICT(key) DO UPDATE SET value=excluded.value",(announcement,))
    return RedirectResponse('/owner',303)

class Heartbeat(BaseModel):
    guild_ids:list[str]=Field(max_length=5000)
class Entry(BaseModel):
    user_id:str=Field(pattern=r'^\d{15,22}$')
    value:int=Field(ge=0,le=10**12)
class Metrics(BaseModel):
    members:int=Field(ge=0,le=10**8)
    voice_seconds:list[Entry]=Field(default_factory=list,max_length=25)
    messages:list[Entry]=Field(default_factory=list,max_length=25)
    streaming_seconds:list[Entry]=Field(default_factory=list,max_length=25)

@app.post('/api/bridge/{bot}/heartbeat')
def heartbeat(bot:str,body:Heartbeat,x_bridge_key:str=Header(default='')):
    bridge_auth(bot,x_bridge_key)
    if any(not snow(g) for g in body.guild_ids): raise HTTPException(400,'Invalid guild ID')
    ids=set(body.guild_ids); stamp=now()
    with DB.connection() as conn:
        def run(sql,args): return conn.execute(sql.replace('?','%s') if DB.url else sql,args)
        run('INSERT INTO web_bot_status VALUES (?,?,?) ON CONFLICT(bot) DO UPDATE SET seen=excluded.seen,guild_count=excluded.guild_count',(bot,stamp,len(ids)))
        run('DELETE FROM web_bot_guilds WHERE bot=?',(bot,))
        for g in ids: run('INSERT INTO web_bot_guilds VALUES (?,?,?)',(bot,g,stamp))
    return {'ok':True}
@app.get('/api/bridge/{bot}/{guild}/settings')
def bridge_settings(bot:str,guild:str,x_bridge_key:str=Header(default='')):
    bridge_auth(bot,x_bridge_key)
    if not connected(bot,guild): raise HTTPException(403,'Guild not connected')
    return DB.settings(bot,guild)
@app.post('/api/bridge/{bot}/{guild}/metrics')
def bridge_metrics(bot:str,guild:str,body:Metrics,x_bridge_key:str=Header(default='')):
    bridge_auth(bot,x_bridge_key)
    if not connected(bot,guild): raise HTTPException(403,'Guild not connected')
    DB.execute('INSERT INTO web_metrics VALUES (?,?,?,?) ON CONFLICT(bot,guild_id) DO UPDATE SET data=excluded.data,updated=excluded.updated',(bot,guild,body.model_dump_json(),now()))
    return {'ok':True}
