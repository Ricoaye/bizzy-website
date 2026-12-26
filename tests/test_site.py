import json, time
import pytest
from fastapi.testclient import TestClient
from app import main
from app.db import Database

G='123456789012345678'; OTHER='123456789012345679'; USER='123456789012345680'; KEY='v'*48

@pytest.fixture
def client(tmp_path,monkeypatch):
    monkeypatch.setattr(main,'DB',Database(path=str(tmp_path/'test.sqlite3')))
    monkeypatch.setattr(main,'SECURE',False)
    monkeypatch.setattr(main,'PUBLIC','http://localhost:8000')
    monkeypatch.setattr(main,'CID','123456789012345681'); monkeypatch.setattr(main,'SECRET','fake')
    monkeypatch.setattr(main,'OWNERS',{USER})
    monkeypatch.setenv('VOICE_BRIDGE_KEY',KEY)
    async def get(path,token):
        if path=='/users/@me': return {'id':USER,'username':'test','global_name':'Test','avatar':None}
        return [{'id':G,'name':'Managed server','owner':False,'permissions':'32','icon':None},{'id':OTHER,'name':'Not managed','owner':False,'permissions':'0'}]
    monkeypatch.setattr(main,'discord_get',get)
    with TestClient(main.app) as c: yield c

def sign_in(client,uid=USER):
    sid='test-session'+uid
    main.DB.execute('INSERT INTO web_sessions VALUES (?,?,?,?,?)',(main.digest(sid),'test-token',json.dumps({'id':uid,'username':'Tester','global_name':None}),'csrf-token',int(time.time())+600))
    client.cookies.set(main.COOKIE,sid)

def test_public(client):
    for route in ['/','/commands','/status','/docs','/terms','/privacy','/premium','/health','/static/style.css','/static/site.js']:
        r=client.get(route); assert r.status_code==200,route
    assert 'Not connected' in client.get('/').text
    assert client.get('/health').json()=={'status':'ok'}
    assert client.get('/dashboard',follow_redirects=False).status_code==303
    assert client.get('/owner').status_code==401
    assert client.get('/auth/callback?code=x&state=y').status_code==400

def test_login_state(client):
    r=client.get('/login',follow_redirects=False)
    assert r.status_code==303 and 'scope=identify+guilds' in r.headers['location']
    state=client.cookies.get('bizzy_oauth'); assert state
    assert main.DB.one('SELECT state FROM web_oauth_states WHERE state=?',(main.digest(state),))

def test_bridge_and_permissions(client):
    endpoint='/api/bridge/voice'; headers={'X-Bridge-Key':KEY}
    assert client.post(endpoint+'/heartbeat',json={'guild_ids':[G]}).status_code==401
    assert client.post(endpoint+'/heartbeat',headers=headers,json={'guild_ids':[G]}).status_code==200
    assert client.get(endpoint+'/'+OTHER+'/settings',headers=headers).status_code==403
    assert client.get('/api/bridge/vouch/'+G+'/settings',headers=headers).status_code==401
    assert client.get('/api/status').json()['bots'][0]['status']=='Online'
    sign_in(client)
    assert 'Managed server' in client.get('/dashboard').text
    assert 'Not managed' not in client.get('/dashboard').text
    assert client.get('/dashboard/'+OTHER).status_code==403
    path='/dashboard/'+G+'/voice/settings'
    assert client.post(path,data={'form_token':'bad','prefix':'-'}).status_code==403
    assert client.post(path,data={'form_token':'csrf-token','prefix':' '}).status_code==400
    assert client.post(path,data={'form_token':'csrf-token','prefix':'-','enabled':'true'},follow_redirects=False).status_code==303
    assert client.get(endpoint+'/'+G+'/settings',headers=headers).json()['config']['prefix']=='-'
    assert client.post(endpoint+'/'+G+'/metrics',headers=headers,json={'members':42,'messages':[{'user_id':USER,'value':50}]}).status_code==200
    assert '42 members' in client.get('/dashboard/'+G).text
    assert USER not in client.get('/api/status').text
    assert client.post(endpoint+'/heartbeat',headers=headers,json={'guild_ids':[]}).status_code==200
    assert client.post(path,data={'form_token':'csrf-token','prefix':'-'}).status_code==409

def test_owner(client):
    sign_in(client,OTHER); assert client.get('/owner').status_code==403
    sign_in(client); assert client.get('/owner').status_code==200
    assert client.post('/owner/announcement',data={'form_token':'csrf-token','announcement':'Hello Bizzy'},follow_redirects=False).status_code==303
    assert 'Hello Bizzy' in client.get('/').text
    assert client.post('/logout',data={'form_token':'csrf-token'},follow_redirects=False).status_code==303
    assert client.get('/owner').status_code==401
