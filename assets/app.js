'use strict';
(() => {
const data=window.BIZZY_CATALOG, guides=window.BIZZY_GUIDES||[], config=window.BIZZY_SITE_CONFIG||{};
const $=id=>document.getElementById(id);
const pageSize=16;
const state={view:'commands',category:'all',query:'',filter:'all',requirement:'all',plan:'all',sort:'featured',page:1,prefix:data.meta.prefix||',',modal:null};
const icons={setup:'⚙',security:'⬡',access:'◇',moderation:'⚖',cases:'≡',channels:'#',purge:'▱',roles:'♢',voice:'◉',boosters:'✦',vouch:'✧',activity:'↗',tickets:'▤',automation:'⚡',backup:'▣',economy:'◈',social:'◎',events:'★',expressions:'☺',utility:'⌘',other:'…'};
const popular=['vcpermit','vouchqueue','commandcontrol','diagnosetarget','taskmanager','levels','levels rank','levels board','voicelogs','voicelogs config','help','adminhelp','webboard','performance','trigger','rolerules','poll create','settings','settings config','vcconfig','boostroles','boosterstyle','antinuke','antiraid','fakeperm','rolelimit','godmanager','snipeconfig','userinfo','membercount','mvc','ticketcategory','vouchconfig','role','stripstaff','jail','unjail'];
const quick=[['vcpermit','◉','VoiceMaster permit','vcpermit @member'],['vouchqueue','◇','Vouch queue','vouchqueue status'],['commandcontrol','⌘','Command control','commandcontrol status'],['diagnosetarget','↗','Diagnostics','diagnosetarget @staff @target ban']];
const byName=new Map(data.commands.map(c=>[c.name,c]));
const catBy=new Map(data.categories.map(c=>[c.id,c]));
const el=(tag,cls,txt)=>{const e=document.createElement(tag);if(cls)e.className=cls;if(txt!==undefined)e.textContent=txt;return e;};
let toastTimer=0, lastFocus=null, closingByRoute=false;
const copyIcon=()=>el('span','copy-shape');
const prefix=s=>state.prefix+s;
function toast(msg){$('toast').textContent=msg;$('toast').classList.add('show');clearTimeout(toastTimer);toastTimer=setTimeout(()=>$('toast').classList.remove('show'),2100);}
async function copy(value){
 try{
 if(navigator.clipboard&&window.isSecureContext)await navigator.clipboard.writeText(value);
 else {const t=el('textarea');t.value=value;t.setAttribute('readonly','');t.style.cssText='position:fixed;left:-2000px;top:0';( $('command-modal').open?$('command-modal'):document.body).append(t);t.select();const ok=document.execCommand('copy');t.remove();if(!ok)throw Error('clipboard unavailable');}
 toast('Copied to clipboard');
 }catch(e){toast('Could not copy automatically. Select and copy the syntax.');}
}
function copyButton(value,label){const b=el('button','icon-button copy-btn');b.type='button';b.setAttribute('aria-label',label||'Copy command');b.title=label||'Copy command';b.append(copyIcon());b.onclick=()=>copy(value);return b;}
function syntax(cmd){const row=el('div','code-block');row.append(el('code','',prefix(cmd)),copyButton(prefix(cmd),'Copy '+prefix(cmd)));return row;}
function tag(c){return el('span','tag '+c.accessKind,c.access);}
function setHash(value){if(location.hash!=='#'+value)history.pushState(null,'','#'+value);}
function closeNav(){$('sidebar').classList.remove('open');$('mobile-overlay').hidden=true;$('menu-toggle').setAttribute('aria-expanded','false');}
function openNav(){$('sidebar').classList.add('open');$('mobile-overlay').hidden=false;$('menu-toggle').setAttribute('aria-expanded','true');}
function resetList(){state.query='';$('search').value='';state.filter='all';state.requirement='all';state.plan='all';$('requirement').value='all';$('plan-filter').value='all';state.page=1;}
function switchView(v,category='all',hash=true,preserve=false){
 state.view=v;state.category=category;if(!preserve)resetList();
 if(hash)setHash(v==='commands'?(category==='all'?'commands':'category/'+category):v);
 closeNav();render();window.scrollTo({top:0,behavior:'instant'});
}
function populateNav(){
 for(const c of data.categories){
  const b=el('button','nav-item');b.dataset.category=c.id;
  b.append(el('span','nav-icon',icons[c.id]||'·'),el('span','',c.name),el('span','nav-count',String(c.count)));
  b.onclick=()=>switchView('commands',c.id);$('category-nav').append(b);
 }
}
function navState(){
 document.querySelectorAll('.nav-item').forEach(b=>{const on=b.dataset.category?state.view==='commands'&&state.category===b.dataset.category:b.dataset.view===state.view&&(state.view!=='commands'||state.category==='all');b.classList.toggle('selected',on);if(on)b.setAttribute('aria-current','page');else b.removeAttribute('aria-current');});
}
function matching(){
 let query=state.query.trim().toLowerCase();
 if(query.startsWith(state.prefix.toLowerCase()))query=query.slice(state.prefix.length);
 const words=query.replace(/^[+,-]/,'').split(/\s+/).filter(Boolean);
 let list=data.commands.filter(c=>{
 if(state.category!=='all'&&state.category!==c.category)return false;
 if(state.requirement!=='all'&&state.requirement!==c.access)return false;
 if(state.plan==='related'&&!c.planKind||state.plan==='limits'&&c.planKind!=='limits')return false;
 if(state.filter==='mixed'? !['mixed','context'].includes(c.accessKind):state.filter!=='all'&&c.accessKind!==state.filter)return false;
 const hay=[c.name,c.description,c.usage,c.access,c.planNote||'',catBy.get(c.category)?.name,...c.aliases,...c.examples.map(x=>x.command+' '+x.description)].join(' ').toLowerCase();
 return words.every(w=>hay.includes(w));
 });
 const rank=c=>{const p=popular.indexOf(c.name);return p<0?10000:p;};
 if(words.length&&state.sort==='featured'){
 const needle=words.join(' ');const score=c=>c.name===needle?0:c.aliases.includes(needle)?1:c.name.startsWith(needle)?2:c.aliases.some(x=>x.startsWith(needle))?3:c.examples.some(x=>x.command.startsWith(needle))?4:5;
 list.sort((a,b)=>score(a)-score(b)||a.name.localeCompare(b.name));
 }else if(state.sort==='featured')list.sort((a,b)=>rank(a)-rank(b)||a.name.localeCompare(b.name));
 else list.sort((a,b)=>(state.sort==='za'?-1:1)*a.name.localeCompare(b.name));
 return list;
}
function renderQuick(){
 $('quick-grid').replaceChildren();
 for(const [name,icon,label,cmd] of quick){if(!byName.has(name))continue;const b=el('button','quick-card');b.append(el('span','quick-icon',icon),el('strong','',label),el('span','quick-syntax',prefix(cmd)),el('span','quick-arrow','↗'));b.onclick=()=>showCommand(name);$('quick-grid').append(b);}
}
function renderCommands(){
 const c=catBy.get(state.category);
 $('page-title').textContent=c?.name||'Command directory';
 $('page-subtitle').textContent=c?.description||'Find a command, check its requirements, and copy the syntax straight into Discord.';
 $('crumb-label').textContent=c?.name||'Commands';
 $('route-count').textContent=data.commands.length;$('root-count').textContent=data.meta.documentedRootCount;$('categories-count').textContent=data.categories.length;
 $('quick-start').hidden=!!state.query||state.category!=='all'||state.filter!=='all'||state.requirement!=='all'||state.plan!=='all';
 $('clear-search').hidden=!state.query;
 renderQuick();
 const list=matching(),pages=Math.max(1,Math.ceil(list.length/pageSize));state.page=Math.max(1,Math.min(state.page,pages));
 const from=(state.page-1)*pageSize;
 $('results-title').textContent=state.query?'Search results':c?.name||'All commands';
 $('results-meta').textContent=list.length?('Showing '+(from+1)+'–'+Math.min(from+pageSize,list.length)+' of '+list.length+' command routes'):'0 command routes';
 document.querySelectorAll('[data-filter]').forEach(b=>{b.classList.toggle('active',b.dataset.filter===state.filter);b.setAttribute('aria-pressed',String(b.dataset.filter===state.filter));});
 $('command-list').replaceChildren();
 for(const item of list.slice(from,from+pageSize)){
  const row=el('article','cmd-card');
  const heading=el('div','cmd-card-head'),title=el('div','cmd-card-name'),icon=el('span','command-square',icons[item.category]||'⌘');
  icon.setAttribute('aria-hidden','true');
  const name=el('div','');name.append(el('strong','command-name',prefix(item.name)));
  if(item.aliases.length)name.append(el('span','cmd-alias-count',item.aliases.length+' '+(item.aliases.length===1?'alias':'aliases')));
  title.append(icon,name);
  const copyControl=el('button','cmd-card-copy','Copy');copyControl.type='button';copyControl.setAttribute('aria-label','Copy '+prefix(item.name)+' syntax');copyControl.onclick=()=>copy(prefix(item.usage));
  heading.append(title,copyControl);
  const subtitle=item.description|| (item.usage!==item.name?prefix(item.usage):catBy.get(item.category)?.name)||'See command details.';
  const meta=el('div','cmd-card-meta');meta.append(el('span','cmd-card-category',catBy.get(item.category)?.name||'Commands'),tag(item));
  if(item.planKind)meta.append(el('span','cmd-plan',item.planKind==='limits'?'Plan limits':'Plans'));
  const details=el('button','cmd-card-details','Details →');details.type='button';details.setAttribute('aria-label','View '+prefix(item.name)+' details');details.onclick=()=>showCommand(item.name);
  meta.append(details);row.append(heading,el('p','cmd-card-description',subtitle),meta);
  $('command-list').append(row);
 }
 $('empty').hidden=list.length>0;$('command-list').hidden=!list.length;$('pagination').hidden=pages===1||!list.length;
 $('prev-page').disabled=state.page<=1;$('next-page').disabled=state.page>=pages;
 $('page-info').textContent='Page '+state.page+' of '+pages;
}
function showCommand(name,{route=true}={}){
 const c=byName.get(name);if(!c)return;
 if(!$('command-modal').open)lastFocus=document.activeElement;
 state.modal=name;if(route)setHash('command/'+encodeURIComponent(name));
 $('modal-category').textContent=catBy.get(c.category)?.name||'Commands';
 const body=$('modal-content');body.replaceChildren();
 const title=el('h2','',prefix(c.name));title.id='modal-name';body.append(title,tag(c));
 if(c.description)body.append(el('p','description',c.description));
 body.append(el('h3','','Syntax'),syntax(c.usage));
 if(c.aliases.length){body.append(el('h3','','Aliases'));const r=el('div','alias-row');c.aliases.forEach(a=>r.append(el('code','',prefix(a))));body.append(r);}
 body.append(el('h3','','Access requirements'),el('p','permission-note',c.note));
 if(c.planNote)body.append(el('h3','','Plan information'),el('p','permission-note',c.planNote));
 if(c.cooldown)body.append(el('h3','','Cooldown'),el('p','permission-note',c.cooldown));
 if(c.examples.length){body.append(el('h3','','Examples & usage'));for(const ex of c.examples){const r=el('div','example-card');r.append(syntax(ex.command));if(ex.description)r.append(el('p','',ex.description));body.append(r);}}
 const related=data.commands.filter(x=>x.root===c.root&&x.name!==c.name).slice(0,14);
 if(related.length){body.append(el('h3','','Related routes'));const r=el('div','related-row');for(const x of related){const b=el('button','outline-button',prefix(x.name));b.onclick=()=>{showCommand(x.name);$('command-modal').scrollTop=0;};r.append(b);}body.append(r);}
 const btn=el('button','outline-button','Copy command link');btn.onclick=()=>copy(location.href.split('#')[0]+'#command/'+encodeURIComponent(c.name));
 body.append(el('p','modal-source','Source: '+data.meta.release+' · Shipped examples may contain replaceable arguments. Runtime permissions still apply.'),btn);
 if(!$('command-modal').open)$('command-modal').showModal();
 $('close-modal').focus();
}
function closeModal(rewrite=true){
 if(!$('command-modal').open)return;
 closingByRoute=!rewrite;$('command-modal').close();
}
function infoHeader(title,subtitle){const header=el('div','info-hero');header.append(el('h1','',title),el('p','',subtitle));return header;}
function renderInfo(){
 const section=$('info-view');section.replaceChildren();
 if(state.view==='guides'){
 $('crumb-label').textContent='Setup guides';section.append(infoHeader('Setup guides','Practical configuration steps from the V9 release. Replace placeholder names and test changes in a staging guild.'));
 const grid=el('div','guide-grid');for(const g of guides){
 const box=el('article','guide-card'),head=el('div','guide-top');head.append(el('h2','',g.title),el('span','quick-icon',g.icon));box.append(head,el('p','',g.summary));
 const steps=el('ol');g.steps.forEach(x=>steps.append(el('li','',x)));box.append(steps);
 for(const c of g.commands)box.append(syntax(c));
 if(g.note)box.append(el('p','guide-note',g.note));grid.append(box);
 }section.append(grid);
 }else if(state.view==='permissions'){
 $('crumb-label').textContent='Permissions';section.append(infoHeader('Permissions & God tiers','Native Discord permissions, Bizzy God levels and virtual staff delegation are separate security boundaries.'));
 const card=el('article','permission-card');card.append(el('h2','','Seven God tiers'),el('p','','Existing clearance values are retained. A legacy rank with partial clearance may not meet a full-tier requirement.'));
 const table=el('table','permission-table');const hr=el('tr');['Rank','Internal clearance','Assignment'].forEach(s=>hr.append(el('th','',s)));const th=el('thead');th.append(hr);table.append(th);
 const tbody=el('tbody');[['Member','0','Default'],['Tier 1','1–2','Settable'],['Tier 2','3–4','Settable'],['Tier 3','5–6','Settable'],['Tier 4','7–8','Settable'],['King (5)','9','Settable'],['God (6)','10','Actual server owner'],['Bot Owner (7)','Reserved','Configured owner IDs']].forEach(a=>{const tr=el('tr');a.forEach(s=>tr.append(el('td','',s)));tbody.append(tr);});table.append(tbody);card.append(table,syntax('godmanager'),syntax('permissionsim @member ban'));section.append(card);
 const fake=el('article','permission-card');fake.append(el('h2','','Virtual staff permissions'),el('p','','Fake Moderator covers selected moderation actions. Fake Administrator V2 adds eligible ban/warning and restricted role assignment actions; Fake Co-Owner covers the eligible command bundle, not owner powers. Legacy Fake Administrator remains separately supported.'),syntax('fakeperm config'),syntax('fakeperm permissions'),syntax('rolelimit config'),el('p','','Delegated assignments need an enabled Role Limits allowlist. Discord hierarchy, protected roles, immunity, whitelist, command restrictions and server policy still apply.'));section.append(fake);
 const note=el('article','permission-card');note.append(el('h2','','How to read access labels'),el('p','','Member/contextual commands can still require room ownership, eligibility or opt-in. Staff labels refer to built-in default gates; owner controls may be narrower. Conditional commands have action-dependent checks. The website is public documentation and never authorizes or executes a Discord action.'));section.append(note);
 }else if(state.view==='changelog'){
 $('crumb-label').textContent='Changelog';section.append(infoHeader('Release history','Notable changes leading to the currently documented V9 release.'));
 for(const r of window.BIZZY_CHANGELOG){const card=el('article','release-card');card.append(el('h2','',r.title),el('p','',r.summary));const ul=el('ul');r.items.forEach(x=>ul.append(el('li','',x)));card.append(ul);section.append(card);}
 }
}
function render(){navState();$('command-view').hidden=state.view!=='commands';$('info-view').hidden=state.view==='commands';if(state.view==='commands')renderCommands();else renderInfo();}
function processHash(){
 const raw=location.hash.slice(1);
 if(raw.startsWith('command/')){let name;try{name=decodeURIComponent(raw.slice(8));}catch(e){name='';}if(byName.has(name)){if(state.view!=='commands')switchView('commands','all',false);else render();showCommand(name,{route:false});return;}}
 if($('command-modal').open)closeModal(false);
 if(raw.startsWith('category/')&&catBy.has(raw.slice(9)))switchView('commands',raw.slice(9),false,true);
 else if(['guides','permissions','changelog'].includes(raw))switchView(raw,'all',false,true);
 else switchView('commands','all',false,true);
}
populateNav();$('all-count').textContent=data.commands.length;
for(const value of [...new Set(data.commands.map(c=>c.access))].sort())$('requirement').append(new Option(value,value));
$('requirement').onchange=e=>{state.requirement=e.target.value;state.page=1;renderCommands();};
$('plan-filter').onchange=e=>{state.plan=e.target.value;state.page=1;renderCommands();};
document.querySelectorAll('[data-view]').forEach(b=>b.addEventListener('click',e=>{e.preventDefault();switchView(b.dataset.view);}));
$('search').addEventListener('input',e=>{state.query=e.target.value;state.page=1;renderCommands();});
$('clear-search').onclick=()=>{state.query='';$('search').value='';state.page=1;renderCommands();$('search').focus();};
$('reset-filters').onclick=()=>switchView('commands');
$('sort').onchange=e=>{state.sort=e.target.value;state.page=1;renderCommands();};
document.querySelectorAll('[data-filter]').forEach(b=>b.onclick=()=>{state.filter=b.dataset.filter;state.page=1;renderCommands();});
$('prefix').oninput=e=>{const p=e.target.value;if(/^[^\s<>]{1,8}$/.test(p)){state.prefix=p;try{localStorage.setItem('bizzy-prefix',p)}catch(e){};renderCommands();} };
$('prefix').onblur=e=>e.target.value=state.prefix;
try{const stored=localStorage.getItem('bizzy-prefix');if(stored&&/^[^\s<>]{1,8}$/.test(stored)){state.prefix=stored;$('prefix').value=stored;}}catch(e){}
function changePage(delta){state.page+=delta;renderCommands();document.querySelector('.list-heading').scrollIntoView({block:'start'});}
$('prev-page').onclick=()=>changePage(-1);$('next-page').onclick=()=>changePage(1);
$('menu-toggle').onclick=openNav;$('mobile-overlay').onclick=closeNav;
$('close-modal').onclick=()=>closeModal(true);$('command-modal').addEventListener('click',e=>{if(e.target===$('command-modal')){const r=e.target.getBoundingClientRect();if(e.clientX<r.left||e.clientX>r.right||e.clientY<r.top||e.clientY>r.bottom)closeModal(true);}});
$('command-modal').addEventListener('close',()=>{state.modal=null;if(!closingByRoute){const h=state.category==='all'?'commands':'category/'+state.category;history.replaceState(null,'','#'+h);}closingByRoute=false;if(lastFocus?.isConnected)lastFocus.focus();});
$('focus-search').onclick=()=>{if(state.view!=='commands')switchView('commands');$('search').focus();};
document.addEventListener('keydown',e=>{if((e.ctrlKey||e.metaKey)&&e.key.toLowerCase()==='k'||e.key==='/'&&!['INPUT','TEXTAREA','SELECT'].includes(document.activeElement.tagName)){if($('command-modal').open)return;e.preventDefault();$('focus-search').click();}if(e.key==='Escape'&&$('sidebar').classList.contains('open'))closeNav();});
function link(key,id){try{const u=new URL(config[key]);if(u.protocol==='https:'&&!u.username&&!u.password){const a=$(id);a.href=u.href;a.hidden=false;}}catch(e){}}
link('inviteUrl','invite-link');link('supportUrl','support-link');
window.addEventListener('popstate',processHash);window.addEventListener('hashchange',processHash);
processHash();
const initialQuery=new URLSearchParams(window.location.search).get('q');
if(initialQuery && state.view==='commands' && !location.hash.startsWith('#command/')){
  state.query=initialQuery.slice(0,180);$('search').value=state.query;state.page=1;renderCommands();
}
})();

// Bizzy Obsidian branding — assets-only upgrade; does not modify site-config.js.
(() => {
  'use strict';
  const logoUrl = 'assets/logo.webp';
  // Use the exact original photo everywhere. CSS displays it in grayscale.
  function makeImage(className) {
    const img = document.createElement('img');
    img.src = logoUrl;
    img.alt = '';
    img.className = className;
    img.decoding = 'async';
    return img;
  }
  document.querySelectorAll('.brand-symbol, .brand-mark, .mini-brand, .small-mark').forEach(mark => {
    mark.replaceChildren(makeImage('bizzy-logo-image'));
    mark.setAttribute('aria-hidden','true');
  });
  // Also support a logo previously substituted by the site owner.
  document.querySelectorAll('.wordmark img.custom-logo, .brand img.custom-logo').forEach(img => {
    img.src = logoUrl;
    if (!img.alt) img.alt = 'Bizzy';
  });
  const art = document.querySelector('.chrome-mark');
  if (art) art.replaceChildren(makeImage('hero-brand-logo'));
  // Reuse the existing icon tag so no edits to the user's HTML are required.
  let favicon = document.querySelector('link[rel="icon"]');
  if (!favicon) {
    favicon = document.createElement('link');
    favicon.rel = 'icon';
    document.head.append(favicon);
  }
  favicon.type = 'image/webp';
  favicon.href = logoUrl;
})();

// Bizzy Obsidian Motion — independent of catalogue, configuration and command actions.
(() => {
  'use strict';
  const root = document.documentElement;
  const home = !!document.querySelector('.hero-copy');
  const controlHost = document.querySelector(home ? '.hero-foot' : '.head-actions');
  if (!controlHost || !window.matchMedia) return;
  root.dataset.bizzyPage = home ? 'home' : 'docs';
  const reduced = window.matchMedia('(prefers-reduced-motion: reduce)');
  const finePointer = window.matchMedia('(hover: hover) and (pointer: fine)');
  const storageKey = 'bizzy-motion-preference';
  let paused = false;
  try { paused = localStorage.getItem(storageKey) === 'off'; } catch (_) {}
  let enabled = false;
  let introPlayed = false;
  let introTimer;
  let progressFrame = 0;
  const counters = new Map();
  const completedCounters = new WeakSet();
  const seen = new WeakSet();
  const pointerResets = [];
  const button = document.createElement('button');
  button.type = 'button';
  button.className = 'bizzy-motion-control';
  const icon = document.createElement('span');
  icon.className = 'bizzy-motion-icon';
  icon.setAttribute('aria-hidden','true');
  const label = document.createElement('span');
  label.className = 'bizzy-motion-label';
  button.append(icon,label);
  controlHost.append(button);

  const progress = document.createElement('div');
  progress.className = 'bizzy-motion-progress';
  progress.setAttribute('aria-hidden','true');
  document.body.append(progress);

  function updateProgress() {
    progressFrame = 0;
    if (!enabled) return;
    const max = document.documentElement.scrollHeight - window.innerHeight;
    const value = max > 0 ? Math.max(0,Math.min(1,window.scrollY/max)) : 0;
    root.style.setProperty('--bizzy-progress', String(value));
  }
  function requestProgress() {
    if (enabled && !progressFrame) progressFrame=requestAnimationFrame(updateProgress);
  }
  window.addEventListener('scroll',requestProgress,{passive:true});
  window.addEventListener('resize',requestProgress,{passive:true});

  function finishCounter(el) {
    const active = counters.get(el);
    if (active) {
      cancelAnimationFrame(active.frame);
      el.textContent = active.text;
      counters.delete(el);
    }
    completedCounters.add(el);
  }
  function count(el) {
    if (!enabled || completedCounters.has(el) || counters.has(el)) return;
    const text = el.textContent.trim();
    if (!/^\d[\d,]*$/.test(text)) return;
    const goal = Number(text.replace(/,/g,''));
    if (!Number.isSafeInteger(goal) || goal<1) return;
    const screenReader = document.createElement('span');
    screenReader.className='bizzy-motion-sr';
    screenReader.textContent=text;
    const visible=document.createElement('span');
    visible.setAttribute('aria-hidden','true');
    visible.className='bizzy-count-visual';
    visible.textContent='0';
    el.replaceChildren(screenReader,visible);
    const measure = {text,frame:0,start:null};
    counters.set(el,measure);
    const duration=900;
    function tick(now) {
      if(!enabled || document.hidden || !el.isConnected) {finishCounter(el);return;}
      if(measure.start===null) measure.start=now;
      const p=Math.min(1,(now-measure.start)/duration);
      const value=Math.round(goal*(1-Math.pow(1-p,3)));
      visible.textContent=text.includes(',')?value.toLocaleString('en-US'):String(value);
      if(p===1) finishCounter(el);
      else measure.frame=requestAnimationFrame(tick);
    }
    measure.frame=requestAnimationFrame(tick);
  }

  // Reveal only after entering the viewport. Never pre-hide content, even if JS fails.
  const revealTargets = home ? [...document.querySelectorAll(
    '.section-heading,.feature-card,.command-showcase,.steps article,.access-panel,.faq-section > div:first-child,.faq-list details'
  )] : [];
  revealTargets.forEach((el,index)=>el.style.setProperty('--motion-delay',String((index%3)*55)+'ms'));
  const ambientTargets=home?[...document.querySelectorAll('.hero,.voice-sample')]:[];
  const numberSection=home?document.querySelector('.numbers'):null;
  const io = typeof IntersectionObserver==='function' ? new IntersectionObserver(entries=>{
    for(const entry of entries) {
      const el=entry.target;
      if(ambientTargets.includes(el)){
        el.classList.toggle('motion-visible',entry.isIntersecting && enabled);
        continue;
      }
      if(!entry.isIntersecting || !enabled)continue;
      if(el===numberSection) {
        el.querySelectorAll('strong[data-count]').forEach(count);
        io.unobserve(el);
        continue;
      }
      if(!seen.has(el)){
        seen.add(el);
        el.classList.add('motion-arrive');
      }
      io.unobserve(el);
    }
  },{threshold:0.08,rootMargin:'0px 0px -6px 0px'}) : null;
  function observe() {
    if(!io)return;
    ambientTargets.forEach(el=>io.observe(el));
    revealTargets.filter(el=>!seen.has(el)).forEach(el=>io.observe(el));
    if(numberSection && [...numberSection.querySelectorAll('strong[data-count]')].some(el=>!completedCounters.has(el))) io.observe(numberSection);
  }
  function halt() {
    if(io)io.disconnect();
    ambientTargets.forEach(el=>el.classList.remove('motion-visible'));
    revealTargets.forEach(el=>el.classList.remove('motion-arrive'));
    [...counters.keys()].forEach(finishCounter);
    pointerResets.forEach(reset=>reset());
    root.classList.remove('bizzy-intro');
    clearTimeout(introTimer);
    if(progressFrame){cancelAnimationFrame(progressFrame);progressFrame=0;}
  }
  function sync() {
    const next=!reduced.matches && !paused;
    if(enabled!==next){
      enabled=next;
      root.classList.toggle('bizzy-motion-on',enabled);
      root.classList.toggle('bizzy-motion-off',!enabled);
      if(enabled){
        if(!introPlayed) {
          root.classList.add('bizzy-intro');introPlayed=true;
          introTimer=setTimeout(()=>root.classList.remove('bizzy-intro'),1550);
        }
        observe();
        requestProgress();
      }else halt();
    }else{
      root.classList.toggle('bizzy-motion-on',enabled);
      root.classList.toggle('bizzy-motion-off',!enabled);
    }
    button.hidden=reduced.matches;
    label.textContent=enabled?'Pause motion':'Resume motion';
    button.setAttribute('aria-label',label.textContent);
    button.title=label.textContent;
  }
  button.addEventListener('click',()=>{
    paused=!paused;
    try{localStorage.setItem(storageKey,paused?'off':'on');}catch(_){}
    sync();
  });
  const preferenceChanged=()=>sync();
  if(reduced.addEventListener)reduced.addEventListener('change',preferenceChanged);
  else if(reduced.addListener)reduced.addListener(preferenceChanged);
  window.addEventListener('storage',e=>{
    if(e.key===storageKey){paused=e.newValue==='off';sync();}
  });
  document.addEventListener('visibilitychange',()=>{
    root.classList.toggle('bizzy-background',document.hidden);
    if(document.hidden)[...counters.keys()].forEach(finishCounter);
    else requestProgress();
  });

  // Small pointer-driven glow, limited to desktop hover. All positions reset on exit.
  if(home) {
    const visual = document.querySelector('.hero-visual');
    for(const el of document.querySelectorAll('.hero,.feature-card')){
      let frame=0,px=0,py=0;
      const reset=()=>{
        if(frame){cancelAnimationFrame(frame);frame=0;}
        el.style.removeProperty('--motion-x');
        el.style.removeProperty('--motion-y');
        if(el.classList.contains('hero')&&visual){
          visual.style.removeProperty('--motion-px');
          visual.style.removeProperty('--motion-py');
        }
      };
      pointerResets.push(reset);
      el.addEventListener('pointermove',e=>{
        if(!enabled||!finePointer.matches||e.pointerType!=='mouse')return;
        px=e.clientX;py=e.clientY;
        if(frame)return;
        frame=requestAnimationFrame(()=>{
          frame=0;
          if(!enabled)return;
          const rect=el.getBoundingClientRect();
          const x=Math.max(0,Math.min(1,(px-rect.left)/Math.max(1,rect.width)));
          const y=Math.max(0,Math.min(1,(py-rect.top)/Math.max(1,rect.height)));
          el.style.setProperty('--motion-x',(x*100).toFixed(1)+'%');
          el.style.setProperty('--motion-y',(y*100).toFixed(1)+'%');
          if(el.classList.contains('hero')&&visual){
            visual.style.setProperty('--motion-px',((x-.5)*15).toFixed(1)+'px');
            visual.style.setProperty('--motion-py',((y-.5)*12).toFixed(1)+'px');
          }
        });
      },{passive:true});
      el.addEventListener('pointerleave',reset,{passive:true});
      el.addEventListener('pointercancel',reset,{passive:true});
    }
  }
  sync();
})();
