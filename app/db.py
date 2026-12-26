import os, sqlite3, json, time
from contextlib import contextmanager

class Database:
    def __init__(self, url='', path='bizzy.sqlite3'):
        self.url, self.path = url, path
    @contextmanager
    def connection(self):
        if self.url:
            import psycopg
            from psycopg.rows import dict_row
            conn = psycopg.connect(self.url, row_factory=dict_row)
        else:
            conn = sqlite3.connect(self.path, timeout=10)
            conn.row_factory = sqlite3.Row
        try:
            yield conn
            conn.commit()
        except Exception:
            conn.rollback(); raise
        finally:
            conn.close()
    def execute(self, sql, params=(), fetch=False):
        with self.connection() as conn:
            cur = conn.execute(sql.replace('?', '%s') if self.url else sql, params)
            return [dict(r) for r in cur.fetchall()] if fetch else None
    def init(self):
        for sql in [
            'CREATE TABLE IF NOT EXISTS web_sessions (sid TEXT PRIMARY KEY, token TEXT NOT NULL, user_json TEXT NOT NULL, csrf TEXT NOT NULL, expires BIGINT NOT NULL)',
            'CREATE TABLE IF NOT EXISTS web_oauth_states (state TEXT PRIMARY KEY, expires BIGINT NOT NULL)',
            'CREATE TABLE IF NOT EXISTS web_bot_guilds (bot TEXT NOT NULL, guild_id TEXT NOT NULL, seen BIGINT NOT NULL, PRIMARY KEY(bot,guild_id))',
            'CREATE TABLE IF NOT EXISTS web_bot_status (bot TEXT PRIMARY KEY, seen BIGINT NOT NULL, guild_count INTEGER NOT NULL)',
            'CREATE TABLE IF NOT EXISTS web_settings (bot TEXT NOT NULL, guild_id TEXT NOT NULL, config TEXT NOT NULL, updated BIGINT NOT NULL, PRIMARY KEY(bot,guild_id))',
            'CREATE TABLE IF NOT EXISTS web_metrics (bot TEXT NOT NULL, guild_id TEXT NOT NULL, data TEXT NOT NULL, updated BIGINT NOT NULL, PRIMARY KEY(bot,guild_id))',
            'CREATE TABLE IF NOT EXISTS web_audit (id TEXT PRIMARY KEY, guild_id TEXT NOT NULL, bot TEXT NOT NULL, actor TEXT NOT NULL, action TEXT NOT NULL, created BIGINT NOT NULL)',
            'CREATE TABLE IF NOT EXISTS web_site (key TEXT PRIMARY KEY, value TEXT NOT NULL)',
        ]: self.execute(sql)
    def cleanup(self):
        now=int(time.time())
        self.execute('DELETE FROM web_sessions WHERE expires < ?', (now,))
        self.execute('DELETE FROM web_oauth_states WHERE expires < ?', (now,))
    def one(self,sql,params=()):
        rows=self.execute(sql,params,True); return rows[0] if rows else None
    def settings(self,bot,guild):
        row=self.one('SELECT config,updated FROM web_settings WHERE bot=? AND guild_id=?',(bot,guild))
        return {'config':json.loads(row['config']),'updated':row['updated']} if row else {'config':{},'updated':0}
