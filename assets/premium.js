(() => {
  const site=window.BIZZY_SITE_CONFIG||{}, premium=window.BIZZY_LIFETIME_CONFIG||{};
  const safe=(value,hosts)=>{try{const u=new URL(value);return u.protocol==="https:"&&!u.username&&!u.password&&(!hosts||hosts.includes(u.hostname))?u.href:null;}catch{return null;}};
  const set=(id,url,label)=>{const a=document.getElementById(id);if(url){a.href=url;if(label)a.textContent=label;a.hidden=false;}};
  set('free-action',safe(site.inviteUrl,['discord.com','discordapp.com']),'Invite Bizzy →');
  set('price-dashboard',safe(site.dashboardUrl));
  const checkout=safe(premium.checkoutUrl,['discord.com']);
  const price=/^\$\d{1,3}\.\d{2}$/.test(premium.displayPrice)?premium.displayPrice:null;
  if(checkout){
    if(price)document.getElementById('premium-price').textContent=price;
    set('premium-action',checkout,'Buy Lifetime on Discord →');
    document.getElementById('checkout-note').textContent='One durable purchase. Use ,premium claim in the server you own. Discord shows final price and eligibility.';
  }else if(price)document.getElementById('premium-price').textContent=price;
})();
