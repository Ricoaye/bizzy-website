(() => {
  'use strict';
  const legacyHash=window.location.hash;
  if(/^#(?:command\/|category\/)/.test(legacyHash)||['#commands','#guides','#permissions','#changelog'].includes(legacyHash)){
    window.location.replace('commands.html'+window.location.search+legacyHash);
    return;
  }
  const $ = id => document.getElementById(id);
  const catalogue = window.BIZZY_CATALOG;
  const config = window.BIZZY_SITE_CONFIG || {};
  const previewData = {
    security: { kicker:'Protection', title:'Security suite', icon:'⬡', route:'antinuke', command:',antinuke config', rows:[
      ['Anti-Nuke','Audit actions and thresholds','Configure'],
      ['Anti-Raid','Join protection and alerts','Configure'],
      ['Invite filter','Scoped exceptions and logs','Configure']
    ]},
    voice: { kicker:'VoiceMaster', title:'Voice workspace', icon:'◉', route:'vcconfig', command:',vcconfig', rows:[
      ['Join to Create','Temporary voice rooms','Setup'],
      ['Private rooms','Permission-based access','Manage'],
      ['Room controls','Lock, limit and transfer','Customize']
    ]},
    activity: { kicker:'Leaderboard V2', title:'Activity rankings', icon:'↗', route:'leaderboard', command:',leaderboard voice 7d', rows:[
      ['Voice activity','All time, today, 7d or 30d','Rank'],
      ['Messages','Personal and server rankings','Rank'],
      ['Live boards','Refresh every 15 minutes','Setup']
    ]}
  };
  function element(tag, text, className) {
    const el = document.createElement(tag);
    if (className) el.className = className;
    if (text !== undefined) el.textContent = text;
    return el;
  }
  function commandUrl(name) { return 'commands.html#command/' + encodeURIComponent(name); }
  const tabs = [...document.querySelectorAll('[data-preview]')];
  function setPreview(key, focus = false) {
    const data = previewData[key];
    if(!data) return;
    const selected = tabs.find(tab => tab.dataset.preview === key);
    for (const tab of tabs) {
      const active = tab === selected;
      tab.setAttribute('aria-selected', String(active));
      tab.tabIndex = active ? 0 : -1;
    }
    const panel = $('preview-content');
    panel.setAttribute('aria-labelledby', selected.id);
    const title = element('div', undefined, 'preview-title');
    const heading = element('div');
    heading.append(element('span',data.kicker,'preview-kicker'),element('h2',data.title));
    const mark = element('span',data.icon,'feature-icon');
    mark.setAttribute('aria-hidden','true');
    title.append(heading,mark);
    const list = element('div',undefined,'preview-list');
    data.rows.forEach(([name,description,tag]) => {
      const row = element('div',undefined,'preview-row');
      const label = element('div');
      label.append(element('strong',name),element('span',description));
      row.append(label,element('span',tag,'preview-label'));
      list.append(row);
    });
    const command = element('a',undefined,'preview-command');
    command.id='preview-command'; command.href=commandUrl(data.route);
    const arrow=element('span','↗');arrow.setAttribute('aria-hidden','true');
    command.append(element('code',data.command),arrow);
    panel.replaceChildren(title,list,command);
    if(focus) selected.focus();
  }
  tabs.forEach((tab,i) => {
    tab.addEventListener('click',()=>setPreview(tab.dataset.preview));
    tab.addEventListener('keydown',e => {
      let next;
      if(e.key==='ArrowRight')next=(i+1)%tabs.length;
      if(e.key==='ArrowLeft')next=(i+tabs.length-1)%tabs.length;
      if(e.key==='Home')next=0;
      if(e.key==='End')next=tabs.length-1;
      if(next!==undefined){e.preventDefault();setPreview(tabs[next].dataset.preview,true);}
    });
  });
  setPreview('security');
  const menu=$('nav-toggle'),nav=$('site-nav');
  function closeMenu(){nav.classList.remove('open');menu.setAttribute('aria-expanded','false');menu.setAttribute('aria-label','Open site navigation');}
  menu.addEventListener('click',()=>{
    const open=nav.classList.toggle('open');
    menu.setAttribute('aria-expanded',String(open));
    menu.setAttribute('aria-label',open?'Close site navigation':'Open site navigation');
  });
  nav.querySelectorAll('a').forEach(a=>a.addEventListener('click',closeMenu));
  document.addEventListener('keydown',e=>{if(e.key==='Escape')closeMenu();});
  // Use the actual generated directory metadata, not invented server or user counts.
  if(catalogue) {
    const counts={routes:catalogue.commands.length,roots:catalogue.meta.documentedRootCount,categories:catalogue.categories.length};
    document.querySelectorAll('[data-count]').forEach(el=>{el.textContent=counts[el.dataset.count]??el.textContent;});
  }
  const input=$('command-query'),suggestions=$('suggestions');
  const starters=[['settings','settings config'],['vcconfig','vcconfig'],['leaderboard','leaderboard voice 7d']];
  function suggest(){
    const query=input.value.trim().toLowerCase().replace(/^[+,\-]/,'');
    if(!query&&!catalogue) return;
    if(!catalogue)return;
    const terms=query.split(/\s+/).filter(Boolean);
    const rows=query?catalogue.commands
      .filter(r=>terms.every(t=>[r.name,r.description,...r.aliases,...r.examples.map(x=>x.command)].join(' ').toLowerCase().includes(t)))
      .sort((a,b)=>priority(a)-priority(b)||a.name.localeCompare(b.name)).slice(0,4)
      .map(r=>[r.name,r.name]):starters;
    function priority(r){return r.name===query?0:r.aliases.includes(query)?1:r.name.startsWith(query)?2:r.examples.some(x=>x.command.startsWith(query))?3:4;}
    suggestions.replaceChildren();
    if(!rows.length){suggestions.append(element('p','No matching commands. Try a different search.'));return;}
    for(const [route,display] of rows){
      const a=element('a',undefined);a.href=commandUrl(route);
      const arrow=element('span','→');arrow.setAttribute('aria-hidden','true');
      a.append(element('span',','+display),arrow);suggestions.append(a);
    }
  }
  input.addEventListener('input',suggest);suggest();
  // Form works without JavaScript; the docs page reads the q query parameter.
  let timer;
  const toast=$('copy-status');
  function showToast(message){toast.textContent=message;toast.classList.add('show');clearTimeout(timer);timer=setTimeout(()=>toast.classList.remove('show'),2200);}
  async function copyCommand(command){
    try{
      if(navigator.clipboard&&window.isSecureContext)await navigator.clipboard.writeText(command);
      else {const ta=element('textarea');ta.value=command;ta.readOnly=true;ta.style.cssText='position:fixed;left:-9999px;top:0';document.body.append(ta);ta.select();const ok=document.execCommand('copy');ta.remove();if(!ok)throw Error('clipboard unavailable');}
      showToast('Copied '+command);
    } catch(e){showToast('Select and copy the command manually.');}
  }
  document.querySelectorAll('[data-copy]').forEach(b=>b.addEventListener('click',()=>copyCommand(b.dataset.copy)));
  function safeUrl(value){try{const u=new URL(value);return u.protocol==='https:'&&!u.username&&!u.password?u.href:null;}catch(e){return null;}}
  const configured={};
  document.querySelectorAll('[data-config]').forEach(a=>{
    const key=a.dataset.config,url=safeUrl(config[key]);
    if(!url){a.hidden=true;return;}
    configured[key]=true;
    a.href=url;a.target='_blank';a.rel='noopener noreferrer';a.hidden=false;
  });
  if(configured.inviteUrl||configured.supportUrl) {
    $('access-notice').textContent='An installation link alone does not authorize your server. Confirm access with the bot owner.';
  }
  if(configured.statusUrl) $('status-explanation').textContent='Live status is hosted separately. Open the configured status page for service information.';
  $('year').textContent=String(new Date().getFullYear());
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
  document.querySelectorAll('.brand-symbol, .brand-mark, .mini-brand').forEach(mark => {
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
