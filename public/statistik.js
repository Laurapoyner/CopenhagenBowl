(() => {
  'use strict';
  // Insert this site's verified GA4 measurement ID to enable analytics and the consent prompt.
  const id = ''; 
  if (!/^G-[A-Z0-9]+$/.test(id)) return;
  const key = 'cb-statistics-v1';
  const lifetime = 180 * 86400;
  const en = document.documentElement.lang === 'en';
  const t = (da, english) => en ? english : da;
  const read = () => {
    try {
      const choice = JSON.parse(localStorage.getItem(key));
      if (choice?.until > Date.now() && typeof choice.yes === 'boolean') return choice.yes;
    } catch {}
    return null;
  };
  const inactive=document.querySelector('[data-analytics-inactive]');
  if(inactive){
    inactive.outerHTML=`<p>${t('Med dit samtykke bruger vi Google Analytics (Google Ireland Limited) til at måle besøg, klik, henvisninger og enhedsdata og forbedre hjemmesiden. Google kan behandle oplysninger uden for EØS, herunder i USA. Annoncefunktioner er slået fra.','With your consent, we use Google Analytics (Google Ireland Limited) to measure visits, clicks, referrals and device data and improve the website. Google may process data outside the EEA, including in the United States. Advertising functions are disabled.')}</p><p>${t('Cookies _ga og _ga_','The cookies _ga and _ga_')}${id.slice(2)} ${t('gemmes i op til 180 dage. Dit valg gemmes lokalt i 180 dage. Du kan trække dit samtykke tilbage i Cookieindstillinger nederst på siden.','are saved for up to 180 days. Your preference is stored locally for 180 days. You can withdraw consent in Cookie settings in the footer.')} <a href="https://policies.google.com/technologies/partner-sites">${t('Sådan bruger Google oplysninger','How Google uses information')}</a>.</p>`;
  }
  let active = false;
  function enable() {
    if (active || !["copenhagenbowl.com","www.copenhagenbowl.com"].includes(location.hostname)) return;
    active = true;
    window.dataLayer = window.dataLayer || [];
    function gtag(){ window.dataLayer.push(arguments); }
    window.gtag = gtag;
    gtag('consent','default',{analytics_storage:'granted', ad_storage:'denied', ad_user_data:'denied', ad_personalization:'denied'});
    gtag('js',new Date());
    const page = new URL(location.pathname,location.origin);
    const query = new URLSearchParams(location.search);
    for(const k of ['utm_source','utm_medium','utm_campaign']){
      const v = query.get(k);
      if(v && /^[a-z0-9_-]{1,60}$/i.test(v)) page.searchParams.set(k,v);
    }
    gtag('config',id,{allow_google_signals:false,allow_ad_personalization_signals:false,
      cookie_expires:lifetime,cookie_update:false,page_location:page.href,
      page_referrer:document.referrer.split(/[?#]/)[0]});
    const script = document.createElement('script');
    script.async = true;
    script.src = 'https://www.googletagmanager.com/gtag/js?id=' + id;
    document.head.append(script);
  }
  function disable(){
    if(active) window['ga-disable-'+id] = true;
    for(const name of ['_ga','_ga_'+id.slice(2)]){
      for(const domain of ['', '; Domain=copenhagenbowl.com','; Domain='+location.hostname]){
        document.cookie = name+'=; Max-Age=0; Path=/'+domain;
      }
    }
    if(active) location.reload();
  }
  const styles = document.createElement('style');
  styles.textContent = `
    #cb-choice{position:fixed;z-index:10000;bottom:max(14px,env(safe-area-inset-bottom));right:clamp(12px,3vw,40px);width:min(365px,calc(100vw - 24px));max-height:85dvh;overflow:auto;background:#fff;color:#172953;padding:18px;border-radius:16px;box-shadow:0 6px 40px #10234830;border:1px solid #dfe5ef;font-size:15px;line-height:1.45}
    #cb-choice[hidden]{display:none}
    #cb-choice h2{font-size:21px;letter-spacing:-.03em;margin:0 0 10px}
    #cb-choice p{margin:8px 0}
    #cb-choice a,#cb-settings,#cb-privacy{text-decoration:underline;text-underline-offset:3px}
    #cb-choice details{font-size:14px}
    #cb-choice div{display:flex;gap:12px;margin:14px 0 2px}
    #cb-choice button{flex:1;background:#172953;color:white;font-weight:700;border-radius:30px;padding:12px 4px}
    #cb-choice button:hover{background:#172953}
    #cb-choice button:focus-visible{outline-color:#172953}
    #cb-settings,#cb-privacy{font-size:14px;padding:6px 0;color:inherit;background:transparent;border:0;cursor:pointer}
    .cb-legal{display:flex;flex-wrap:wrap;gap:8px 20px;align-items:center;margin-top:8px}
  `;
  document.head.append(styles);
  const settings = document.createElement('button');
  settings.id='cb-settings';
  settings.textContent=t('Cookieindstillinger','Cookie settings');
  const privacy = document.createElement('a');
  privacy.id='cb-privacy';
  privacy.href=t('/privatlivspolitik.html','/privacy.html');
  privacy.textContent=t('Privatlivspolitik','Privacy policy');
  const legal=document.createElement('div');
  legal.className='cb-legal';
  legal.append(settings);
  (document.querySelector('.foot-bottom') || document.querySelector('.privacy-footer') || document.body).append(legal);
  const box=document.createElement('aside');
  box.id='cb-choice';
  box.setAttribute('aria-labelledby','cb-title');
  box.innerHTML=`<h2 id="cb-title">${t('Må vi bruge cookies?', 'May we use cookies?')}</h2>
    <p>${t('Med dit samtykke måler Google Analytics besøg, klik og enhedsdata. Du kan altid ændre dit valg.', 'With your consent, Google Analytics measures visits, clicks and device data. You can change your choice at any time.')}</p>
    <a href="${privacy.href}">${privacy.textContent}</a>
    <div><button>${t('Afvis','Decline')}</button><button>${t('Acceptér','Accept')}</button></div>`;
  document.body.append(box);
  const buttons=box.querySelectorAll('button');
  settings.onclick=()=>{box.hidden=false;buttons[0].focus();};
  box.onkeydown=e=>{if(e.key==='Escape'){box.hidden=true;settings.focus();}};
  buttons.forEach((b,i)=>b.onclick=()=>{
    const yes=i===1;
    try{localStorage.setItem(key,JSON.stringify({yes,until:Date.now()+lifetime*1000}));}catch{}
    box.hidden=true;
    if(yes) enable(); else disable();
  });
  function sync(){
    const choice=read();
    box.hidden=choice!==null || !!document.querySelector("[data-privacy-page]");
    if(choice===true) enable(); else disable();
  }
  window.addEventListener('storage',e=>{if(e.key===key || !e.key) sync();});
  window.addEventListener('pageshow',e=>{if(e.persisted) sync();});
  document.addEventListener('visibilitychange',()=>{if(!document.hidden && active && read()!==true) sync();});
  sync();
})();
