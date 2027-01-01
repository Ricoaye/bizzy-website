(() => {
  'use strict';
  const $ = id => document.getElementById(id);
  const stats = $('live-stats'), boardPage = $('board-select');
  let api = '';
  try {
    const raw = String(window.BIZZY_PUBLIC_CONFIG?.apiBaseUrl || '').trim();
    const u = new URL(raw);
    if (u.protocol === 'https:' && !u.username && !u.password && u.pathname === '/' && !u.search && !u.hash) api = u.origin;
  } catch (_) {}
  const integer = n => Number.isSafeInteger(n) && n >= 0;
  const fmt = new Intl.NumberFormat();
  const create = (tag, cls, value) => { const el = document.createElement(tag); if (cls) el.className = cls; if (value !== undefined) el.textContent = value; return el; };
  function stamp(s) {
    const n = typeof s === 'string' ? Date.parse(s) : NaN;
    return Number.isFinite(n) && n <= Date.now()+15000 && Date.now()-n <= 90000 ? n : null;
  }
  function timestamp(n) { return new Date(n).toLocaleString(undefined,{dateStyle:'medium',timeStyle:'short'}); }
  function status(id,state,label) {
    const el=$(id); if(!el)return; el.dataset.state=state; el.lastElementChild.textContent=label;
  }
  async function request(path, controller) {
    const timer=setTimeout(()=>controller.abort(),6500);
    try {
      const r=await fetch(api+path,{signal:controller.signal,cache:'no-store',credentials:'omit',redirect:'error',referrerPolicy:'no-referrer'});
      if(!r.ok)throw new Error('API '+r.status);
      return await r.json();
    } finally { clearTimeout(timer); }
  }
  // Showcase is optional in older APIs. Never substitute fake communities.
  const showcase=$('showcase-window'), track=$('showcase-track'), motion=$('showcase-motion');
  const showcaseMotion=window.matchMedia('(prefers-reduced-motion: reduce)');
  let showcasePaused=false, showcaseSignature=null;
  const safeIcon=value=>{
    if(typeof value!=='string'||value.length>200)return null;
    try {
      const u=new URL(value);
      if(u.origin!=='https://cdn.discordapp.com'||u.username||u.password||u.hash||
         !/^\/icons\/\d{17,20}\/(?:a_)?[0-9a-f]{32}\.webp$/.test(u.pathname)||
         (u.search!==''&&u.search!=='?size=128'))return null;
      return u.href;
    }catch(_){return null;}
  };
  function updateShowcaseMotion(){
    if(!showcase||showcase.hidden)return;
    const group=track.firstElementChild;
    if(!group)return;
    const overflow=group.scrollWidth>showcase.clientWidth+8;
    const canMove=overflow&&!showcaseMotion.matches&&document.documentElement.classList.contains('bizzy-motion-on');
    motion.hidden=!canMove;
    motion.textContent=showcasePaused?'Resume scroll':'Pause scroll';
    motion.setAttribute('aria-pressed',String(showcasePaused));
    const scrolling=canMove&&!showcasePaused&&!document.hidden;
    if(scrolling&&showcase.dataset.scrolling!=='true')showcase.scrollLeft=0;
    showcase.dataset.scrolling=String(scrolling);
    track.style.setProperty('--showcase-duration',Math.max(25,group.scrollWidth/34)+'s');
  }
  function showcaseClear(message,detail){
    if(!showcase)return;
    showcaseSignature=null;track.replaceChildren();showcase.hidden=true;motion.hidden=true;
    showcase.dataset.scrolling='false';$('showcase-empty').hidden=false;
    $('showcase-status').textContent=message;$('showcase-empty').querySelector('p').textContent=detail;
  }
  function showcaseCard(entry){
    const card=create('li','showcase-card'),url=safeIcon(entry.icon_url);
    const fallback=create('span','server-icon',Array.from(entry.label.trim())[0]?.toUpperCase()||'B');
    fallback.setAttribute('aria-hidden','true');
    if(url){
      const img=create('img','server-icon');img.src=url;img.alt='';img.loading='lazy';img.decoding='async';img.referrerPolicy='no-referrer';
      img.onerror=()=>img.replaceWith(fallback);
      card.append(img);
    }else card.append(fallback);
    const info=create('div','server-info'),name=create('strong','',entry.label);
    name.title=entry.label;
    info.append(name,create('span','',integer(entry.members)?fmt.format(entry.members)+' members':'Member count unavailable'));
    card.append(info);
    if(entry.premium){const badge=create('span','server-premium','◇');badge.setAttribute('aria-label','Premium community');badge.title='Premium community';card.append(badge);}
    return card;
  }
  function renderShowcase(rows){
    if(!showcase)return;
    if(rows===undefined||rows===null){
      showcaseClear('Showcase not connected','Install the optional R20 Web Showcase API add-on to publish opted-in communities. Existing live stats work independently.');return;
    }
    if(!Array.isArray(rows)||rows.length>40||!rows.every(r=>r&&typeof r.label==='string'&&r.label.trim()&&Array.from(r.label).length<=48&&
       (r.members===null||integer(r.members))&&typeof r.premium==='boolean'&&(r.icon_url===null||safeIcon(r.icon_url)))){
      showcaseClear('Showcase unavailable','The API did not return a valid public community snapshot.');return;
    }
    if(!rows.length){showcaseClear('No public communities yet','Server owners can choose to publish their community in Discord.');return;}
    $('showcase-status').textContent=fmt.format(rows.length)+' opted-in '+(rows.length===1?'community':'communities')+' · refreshed with live stats';
    const signature=JSON.stringify(rows.map(r=>[r.label,r.members,r.premium,r.icon_url]));
    if(signature!==showcaseSignature){
      const group=create('ul','showcase-group');rows.forEach(r=>group.append(showcaseCard(r)));
      const clone=create('ul','showcase-group showcase-clone');clone.setAttribute('aria-hidden','true');rows.forEach(r=>clone.append(showcaseCard(r)));
      track.replaceChildren(group,clone);showcaseSignature=signature;showcase.scrollLeft=0;
    }
    $('showcase-empty').hidden=true;showcase.hidden=false;requestAnimationFrame(updateShowcaseMotion);
  }
  if(showcase){
    motion.onclick=()=>{showcasePaused=!showcasePaused;updateShowcaseMotion();};
    window.addEventListener('resize',updateShowcaseMotion,{passive:true});
    showcaseMotion.addEventListener?.('change',updateShowcaseMotion);
    new MutationObserver(updateShowcaseMotion).observe(document.documentElement,{attributes:true,attributeFilter:['class']});
    showcase.addEventListener('keydown',e=>{if(['ArrowLeft','ArrowRight','Home','End'].includes(e.key)){showcasePaused=true;updateShowcaseMotion();}});
  }
  // The public website never uses tokens or persistent storage for live data.
  let statController=null, lastSample=null;
  function clearStats(state, label, detail) {
    statController?.abort(); lastSample=null;
    document.querySelectorAll('[data-live-stat]').forEach(e=>{e.textContent='—';e.removeAttribute('data-fresh');});
    $('stats-sampled').textContent='No live snapshot';
    $('stats-database').textContent='Database: unknown';
    $('stats-detail').textContent=detail;status('stats-status',state,label);
    showcaseClear('Showcase '+label.toLowerCase(),'Public communities appear only with a fresh eligible API snapshot.');
  }
  function uptime(seconds) {
    const days=Math.floor(seconds/86400), hrs=Math.floor(seconds%86400/3600), mins=Math.floor(seconds%3600/60);
    return days ? days+'d '+hrs+'h' : hrs ? hrs+'h '+mins+'m' : mins+'m';
  }
  async function refreshStats() {
    if(!api||document.hidden||statController)return;
    const c=new AbortController();statController=c;
    try {
      const d=await request('/api/v1/stats',c), sampled=stamp(d?.sampled_at);
      if(!d || d.status!=='online'||d.database!=='reachable'||sampled===null||!integer(d.servers)||!integer(d.memberships)||!integer(d.uptime_seconds)||!(d.latency_ms===null||integer(d.latency_ms)))throw Error('Invalid or stale snapshot');
      if(c.signal.aborted||document.hidden)return;
      const values={servers:fmt.format(d.servers),memberships:fmt.format(d.memberships),latency:d.latency_ms===null?'—':fmt.format(d.latency_ms)+' ms',commands:integer(d.commands)?fmt.format(d.commands):'—',uptime:uptime(d.uptime_seconds)};
      document.querySelectorAll('[data-live-stat]').forEach(e=>{const v=values[e.dataset.liveStat];if(e.textContent!==v){e.textContent=v;e.setAttribute('data-fresh','');}});
      lastSample=sampled;status('stats-status','live','Online');
      $('stats-detail').textContent='Connected to the bot · memberships are summed, not unique people.';
      $('stats-sampled').textContent='Sampled '+timestamp(sampled);$('stats-database').textContent='Database: reachable';
      renderShowcase(d.showcase);
    } catch (_) {
      if(!document.hidden && statController===c)clearStats('away','Unavailable','The bot API has not returned a fresh snapshot. Retrying automatically.');
    } finally { if(statController===c)statController=null; }
  }
  if(stats) {
    if(!api)clearStats('away','Not connected','Live statistics need the bot’s public API connection.');
    else {refreshStats();setInterval(refreshStats,30000);setInterval(()=>{if(lastSample!==null&&Date.now()-lastSample>90000)clearStats('away','Unavailable','The last snapshot expired. Retrying automatically.');},5000);}
  }
  // Public board: all data are read-only, filtered and opted-in by the backend.
  let boardController=null, boardTimer=null, lastBoard=null, generation=0;
  const metrics=new Set(['voice','messages','stream','camera']), periods=new Set(['all','today','7d','30d']);
  const select=$('board-select');
  function empty(title,description) {
    $('ranking-data').hidden=true;$('rank-highlight').replaceChildren();$('rank-body').replaceChildren();
    $('ranking-empty').hidden=false;$('empty-title').textContent=title;$('empty-message').textContent=description;
    $('board-updated').textContent='No ranking snapshot';
    lastBoard=null;
  }
  function renderRows(rows) {
    const top=$('rank-highlight');top.replaceChildren();top.setAttribute('data-fresh','');
    const first=rows[0], champion=create('article','champion-card');
    champion.append(create('span','rank-medal','Rank 01'),create('strong','',first.name),create('span','champion-value',first.formatted));
    top.append(champion);
    const runners=create('div','runners');
    for(const row of rows.slice(1,3)){
      const card=create('article','runner'), info=create('div','runner-info');
      info.append(create('strong','',row.name),create('span','',row.formatted));
      card.append(create('span','runner-rank','#'+row.rank),info);runners.append(card);
    }
    if(runners.children.length)top.append(runners);else champion.style.gridColumn='1/-1';
    const body=$('rank-body');body.replaceChildren();const max=Math.max(1,...rows.map(r=>r.amount));
    for(const row of rows){
      const tr=create('tr'), rank=create('td','','#'+row.rank), name=create('td','',row.name), amount=create('td','',row.formatted);
      const meter=create('span','rank-meter'), bar=create('span');
      meter.setAttribute('aria-hidden','true');bar.style.width=(Math.max(0,Math.min(100,row.amount/max*100)))+'%';meter.append(bar);amount.append(meter);
      tr.append(rank,name,amount);body.append(tr);
    }
    $('rank-count').textContent=rows.length+' ranked '+(rows.length===1?'member':'members');
    $('ranking-empty').hidden=true;$('ranking-data').hidden=false;
  }
  const validLabel=(x,n)=>typeof x==='string'&&x.trim()!==''&&Array.from(x).length<=n;
  async function refreshBoards(showLoading=false) {
    if(!api||document.hidden)return;
    boardController?.abort();
    const c=new AbortController(), serial=++generation;boardController=c;
    if(showLoading){empty('Loading rankings','Fetching the latest public activity.');status('boards-status','loading','Checking');}
    let chosen=select.value;
    try{
      const list=await request('/api/v1/boards',c);
      if(c.signal.aborted||serial!==generation||document.hidden)return;
      if(!Array.isArray(list?.boards)||list.boards.length>200||!list.boards.every(x=>x&&/^[0-9a-f]{16}$/.test(x.id)&&validLabel(x.label,48)))throw Error('Invalid board list');
      const boards=list.boards;
      if(!boards.some(b=>b.id===chosen))chosen=boards[0]?.id||'';
      select.replaceChildren();
      if(!boards.length){
        select.append(new Option('No public communities',''));select.disabled=true;
        $('ranking-title').textContent='Public boards';$('boards-detail').textContent='No server owner has enabled a public board yet.';
        status('boards-status','live','Connected');empty('No public boards yet','A server owner can enable public rankings in Discord.');return;
      }
      for(const b of boards)select.append(new Option(b.label,b.id));
      select.value=chosen;select.disabled=false;
      const metric=$('metric-select').value, period=$('period-select').value;
      if(!metrics.has(metric)||!periods.has(period))throw Error('Invalid filter');
      const board=await request('/api/v1/boards/'+chosen+'?'+new URLSearchParams({metric,period}),c);
      if(c.signal.aborted||serial!==generation||document.hidden)return;
      const updated=stamp(board?.updated_at);
      if(!board||board.id!==chosen||board.metric!==metric||board.period!==period||!validLabel(board.label,48)||updated===null||!Array.isArray(board.rows)||board.rows.length>50||!board.rows.every((r,i)=>r&&r.rank===i+1&&validLabel(r.name,32)&&integer(r.amount)&&validLabel(r.formatted,60)))throw Error('Invalid board snapshot');
      $('ranking-title').textContent=board.label;
      $('boards-detail').textContent='Opted-in public aliases · refreshes every 60 seconds.';
      status('boards-status','live','Connected');
      if(board.rows.length)renderRows(board.rows);
      else empty('No ranked members yet','Members may opt in using ,webboard join with their chosen alias. Recorded activity is required to appear here.');
      lastBoard=updated;
      $('board-updated').textContent='Updated '+timestamp(updated);
    }catch(_){
      if(serial!==generation||document.hidden)return;
      status('boards-status','away','Unavailable');$('boards-detail').textContent='Could not fetch a fresh public ranking.';
      empty('Rankings unavailable','The public API may be offline or the community may have stopped publishing. Try refreshing.');
    }finally{if(boardController===c)boardController=null;}
  }
  function scheduleBoards(){
    clearTimeout(boardTimer);boardController?.abort();++generation;
    empty('Loading rankings','Fetching the selected community and period.');status('boards-status','loading','Checking');
    boardTimer=setTimeout(()=>refreshBoards(true),180);
  }
  if(boardPage) {
    // A page-local motion control respects and shares the site's existing preference.
    const reduce=window.matchMedia('(prefers-reduced-motion: reduce)');
    let off=false;try{off=localStorage.getItem('bizzy-motion-preference')==='off';}catch(_){}
    const control=$('board-motion');
    const applyMotion=()=>{const enabled=!off&&!reduce.matches;document.documentElement.classList.toggle('bizzy-motion-on',enabled);control.textContent=reduce.matches?'Motion: system off':enabled?'Motion: on':'Motion: off';control.setAttribute('aria-pressed',String(enabled));control.disabled=reduce.matches;};
    control.onclick=()=>{off=!off;try{localStorage.setItem('bizzy-motion-preference',off?'off':'on');}catch(_){}applyMotion();};
    reduce.addEventListener?.('change',applyMotion);applyMotion();
    if(!api) {
      status('boards-status','away','Not connected');$('boards-detail').textContent='The public API connection has not been configured.';
      empty('Public boards not connected','The website will show real opt-in rankings once the bot operator connects the public API.');$('boards-refresh').disabled=true;$('metric-select').disabled=true;$('period-select').disabled=true;
    } else {
      select.onchange=scheduleBoards;$('metric-select').onchange=scheduleBoards;$('period-select').onchange=scheduleBoards;$('boards-refresh').onclick=scheduleBoards;
      refreshBoards(true);setInterval(()=>{if(!boardController)refreshBoards(false);},60000);
      setInterval(()=>{if(lastBoard!==null&&Date.now()-lastBoard>90000){empty('Rankings unavailable','The last snapshot expired. Waiting for a fresh response.');status('boards-status','away','Unavailable');}},5000);
    }
  }
  document.addEventListener('visibilitychange',()=>{
    updateShowcaseMotion();
    if(document.hidden){statController?.abort();statController=null;boardController?.abort();boardController=null;++generation;clearTimeout(boardTimer);}
    else {if(stats&&api){clearStats('loading','Checking','Refreshing the public snapshot.');refreshStats();}if(boardPage&&api)refreshBoards(true);}
  });
})();
