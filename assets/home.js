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
    voice: { kicker:'VoiceMaster', title:'Voice workspace', icon:'◉', route:'vcpermit', command:',vcpermit @member', rows:[
      ['Join to Create','Temporary voice rooms','Setup'],
      ['Private rooms','Permission-based access','Manage'],
      ['Permit member','Invite into locked or hidden rooms','Allow access']
    ]},
    activity: { kicker:'Activity R21.1', title:'Leveling & activity', icon:'↗', route:'levels', command:',levels rank', rows:[
      ['Voice XP','Eligible time and milestones','Rank'],
      ['Message XP','Separate XP and cooldown','Rank'],
      ['Activity boards','Voice, camera, stream and messages','Top 15']
    ]},
    community: { kicker:'Games & Community R22.2', title:'Community studio', icon:'✦', route:'giveaway panel', command:',giveaway panel', rows:[
      ['Giveaway Studio','Timed prizes and entry requirements','Manage'],
      ['Arcade Studio','12 games and multiplayer lobbies','Play'],
      ['Game rankings','Server-local wins and streaks','Stats']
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
  const starters=[['levels','levels rank'],['voicelogs config','voicelogs config'],['leaderboard','leaderboard voice 7d']];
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
    $('access-notice').textContent='Free enrollment must be enabled by the bot operator. If access is restricted, request authorization first.';
  }
  if(configured.statusUrl) $('status-explanation').textContent='The live overview uses the public bot API. You can also open the separate configured status page.';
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
