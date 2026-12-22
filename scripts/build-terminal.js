'use strict';
/**
 * Build step: turn demo/index.html into the backend homepage.
 * Source stays untouched; output goes to public/.
 */
const fs = require('node:fs');
const path = require('node:path');
const crypto = require('node:crypto');

const SRC = path.resolve(__dirname, '..', 'demo', 'index.html');
const PUBLIC = path.resolve(__dirname, '..', 'public');

const sha = (s) => crypto.createHash('sha256').update(s).digest('hex');
const raw = fs.readFileSync(SRC, 'utf8');
console.log('source sha256:', sha(raw));
if (raw.includes('\r\n')) console.log('source has CRLF; normalising to LF for output');

const src = raw.replace(/\r\n/g, '\n');

function rep(s, oldStr, newStr, label, expected = 1) {
  const count = s.split(oldStr).length - 1;
  if (count !== expected) {
    throw new Error(`[${label}] expected ${expected} occurrence(s), found ${count}`);
  }
  return s.split(oldStr).join(newStr);
}

/* ------------------------------------------------------------------ */
/* Extract blocks from source                                           */
/* ------------------------------------------------------------------ */
const styleMatch = /<style>([\s\S]*?)<\/style>/.exec(src);
if (!styleMatch) throw new Error('style block missing');
const cssRaw = styleMatch[1];

const scriptMatches = [...src.matchAll(/<script>([\s\S]*?)<\/script>/g)];
if (scriptMatches.length !== 2) throw new Error('expected 2 inline scripts, got ' + scriptMatches.length);
const bootJs = scriptMatches[0][1];
const mainJsRaw = scriptMatches[1][1];

/* ------------------------------------------------------------------ */
/* HTML                                                                 */
/* ------------------------------------------------------------------ */
let html = src;

const extraCss = `
/* ---------- BACKEND LINK ADDITIONS ---------- */
.label-view-btn{margin:0 0 0 8px;}
.card-sub.flush{margin-bottom:0;}
#compareItems{display:flex;flex-wrap:wrap;gap:8px 18px;}
.nav-cta{white-space:nowrap;}
.soft{color:var(--faint);font-weight:400;}
.pf-empty{font-size:12px;color:var(--faint);padding:14px 0;}
.label-stat-val.green{color:var(--green);}
.t-avatar.t-initial{display:inline-flex;align-items:center;justify-content:center;background:var(--surface-2);border:1px solid var(--border);color:var(--muted);font-family:'JetBrains Mono',monospace;font-size:10px;font-weight:500;flex-shrink:0;}
.sr-flag{display:inline-block;margin-left:6px;padding:1px 6px;border-radius:999px;border:1px solid rgba(250,204,21,.35);background:rgba(250,204,21,.08);color:var(--gold);font-family:'JetBrains Mono',monospace;font-size:9px;letter-spacing:.06em;text-transform:uppercase;line-height:1.5;vertical-align:middle;white-space:nowrap;}
.num.muted{color:var(--faint);}
.status.self-reported{color:var(--gold);}
.status.self-reported::before{animation:none;}
`;

/* style block -> stylesheet link + favicon */
html = html.replace(styleMatch[0], () =>
  '<link rel="icon" href="/favicon.svg" type="image/svg+xml">\n<link rel="stylesheet" href="/assets/terminal.css">'
);

/* Google Fonts -> locally hosted copies (no third-party font requests) */
html = rep(
  html,
  '<link rel="preconnect" href="https://fonts.googleapis.com">\n<link rel="preconnect" href="https://fonts.gstatic.com" crossorigin>\n<link href="https://fonts.googleapis.com/css2?family=Inter:wght@400;500;600&family=JetBrains+Mono:wght@400;500&display=swap" rel="stylesheet">',
  '<link rel="stylesheet" href="/assets/fonts.css">',
  'html: local fonts'
);

/* inline style attributes in markup -> classes */
html = rep(
  html,
  '<button class="link-btn" style="margin:0 0 0 8px;" id="openLabelView">Open label view ↗</button>',
  '<button class="link-btn label-view-btn" id="openLabelView">Open label view ↗</button>',
  'html: label view button style'
);
html = rep(
  html,
  '<div class="card-sub" style="margin-bottom:0;">Verified Spotify snapshots · not evenly spaced · funding simulated</div>',
  '<div class="card-sub flush">Verified Spotify snapshots · not evenly spaced · funding simulated</div>',
  'html: card-sub flush'
);
html = rep(
  html,
  '<div id="compareItems" style="display:flex;flex-wrap:wrap;gap:8px 18px;"></div>',
  '<div id="compareItems"></div>',
  'html: compareItems style'
);
html = rep(
  html,
  '<div class="card-title">Capital raised <span style="color:var(--faint);font-weight:400;">(demo)</span></div>',
  '<div class="card-title">Capital raised <span class="soft">(demo)</span></div>',
  'html: capital raised soft'
);

/* KPI ids so the backend can drive them */
html = rep(
  html,
  '<div class="kpi-value"><span class="counter" data-target="8">0</span> <span class="kpi-delta">Spotify verified</span></div>',
  '<div class="kpi-value"><span class="counter" data-target="8" id="kpiArtists">0</span> <span class="kpi-delta" id="deltaArtists">Spotify verified</span></div>',
  'html: kpi artists ids'
);
html = rep(
  html,
  '<div class="kpi-value"><span class="counter" data-target="4253039">0</span> <span class="kpi-delta" id="deltaListeners">snapshot</span></div>',
  '<div class="kpi-value"><span class="counter" data-target="4253039" id="kpiListeners">0</span> <span class="kpi-delta" id="deltaListeners">snapshot</span></div>',
  'html: kpi listeners id'
);

/* Nav CTA -> artist intake */
html = rep(
  html,
  '<a class="nav-cta" href="#">Launch app ↗</a>',
  '<a class="nav-cta" href="/apply">Apply as artist ↗</a>',
  'html: nav cta'
);

/* Honest data copy for the connected build */
html = rep(
  html,
  '<span><b>Streaming data</b> — Spotify monthly listeners, followers and top-track streams, captured 3 Dec 2026. <b>Demo layer</b> — funding, shares and supporter activity are simulated.</span>',
  '<span><b>Streaming data</b> — Spotify monthly listeners, followers and top-track streams, captured 3 Dec 2026. <b>Intake</b> — artists approved in the backend appear live in the index and are labelled self-reported until verified. <b>Demo layer</b> — funding, shares and supporter activity are simulated.</span>',
  'html: data banner copy'
);
html = rep(
  html,
  '    static snapshot · Spotify · 3 Dec 2026 · data does not auto-update',
  '    Spotify snapshot · 3 Dec 2026 · intake artists live from the backend',
  'html: asof copy'
);
html = rep(
  html,
  'Raised and shares are simulated demo values.\n      </div>',
  'Raised and shares are simulated demo values. Artists approved through backend intake appear live and are marked self-reported until verified.\n      </div>',
  'html: data-note copy'
);

/* Footer links -> real backend pages */
html = rep(
  html,
  '<div><a href="#">Docs</a> &nbsp;·&nbsp; <a href="#">Contact</a> &nbsp;·&nbsp; <a href="#">Privacy</a></div>',
  '<div><a href="/apply">Artist intake</a> &nbsp;·&nbsp; <a href="/admin">Admin</a> &nbsp;·&nbsp; <a href="/api/health">API status</a></div>',
  'html: footer links'
);

/* Inline scripts -> external files */
html = rep(html, scriptMatches[0][0], '<script src="/assets/terminal-boot.js"></script>', 'html: boot script tag');
html = rep(html, scriptMatches[1][0], '<script src="/assets/terminal.js"></script>', 'html: main script tag');

const leftoverInlineStyles = (html.match(/style="/g) || []).length;
const leftoverInlineHandlers = (html.match(/\son[a-z]+="/g) || []).length;
console.log('html leftover style attrs:', leftoverInlineStyles, 'inline handlers:', leftoverInlineHandlers);
if (leftoverInlineStyles || leftoverInlineHandlers) throw new Error('inline attributes remain in HTML');

/* ------------------------------------------------------------------ */
/* terminal.js                                                          */
/* ------------------------------------------------------------------ */
let js = mainJsRaw;

/* 1. helpers + backend merge, inserted before the DATA block */
js = rep(
  js,
  `/* =========================================================
   DATA
========================================================= */
const artists=[`,
  `/* =========================================================
   BACKEND LINK HELPERS
========================================================= */
function esc(v){return String(v??'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));}
function safeImageUrl(u){return (typeof u==='string'&&/^https:\\/\\/i\\.scdn\\.co\\//.test(u))?u:'';}
function isoDateText(iso){if(!iso)return '';const d=new Date(iso+'T00:00:00');return isNaN(d.getTime())?String(iso):d.toLocaleDateString('en-GB',{day:'numeric',month:'short',year:'numeric'});}
function isoDateKey(v){return (typeof v==='string'&&/^\\d{4}-\\d{2}-\\d{2}/.test(v))?v.slice(0,10):new Date().toISOString().slice(0,10);}
function hasDemoFunding(a){return !a.intake;}
async function mergeBackendArtists(){
  try{
    const [artistsRes,statsRes]=await Promise.all([
      fetch('/api/artists',{headers:{Accept:'application/json'}}),
      fetch('/api/stats',{headers:{Accept:'application/json'}})
    ]);
    if(!artistsRes.ok)return;
    const payload=await artistsRes.json();
    const stats=statsRes.ok?await statsRes.json():null;
    const known=new Set(artists.map(a=>a.spotifyId));
    let nextId=Math.max(0,...artists.map(a=>a.id))+1;
    (Array.isArray(payload.artists)?payload.artists:[]).forEach(api=>{
      const key=String(api.spotifyId||api.slug||'');
      if(!key||known.has(key))return;
      known.add(key);
      const selfReported=api.verified===false||api.metricsSource==='self-reported';
      const listeners=Number(api.monthlyListeners)||0;
      const when=isoDateKey(api.metricsDate);
      artists.push({
        id:nextId++,name:String(api.name||'Unnamed artist'),location:String(api.location||'')||'Nigeria',genre:String(api.genre||'')||'Genre not stated',
        listeners,followers:Number(api.followers)||0,topTrack:String(api.topTrack||''),topStreams:Number(api.topTrackStreams)||0,
        raised:0,sharesTotal:0,sharesSold:0,metrics:[0,0,0,0,0],status:selfReported?'Self-reported':'Active',price:0,
        history:[[when,listeners]],milestones:[],spotifyId:key,spotifyUrl:String(api.spotifyUrl||'#'),image:safeImageUrl(api.imageUrl),
        selfReported,metricsDate:when,metricsSource:String(api.metricsSource||'self-reported'),intake:true,
        trend:[listeners],trendDates:[when]
      });
    });
    artists.sort((a,b)=>b.listeners-a.listeners);
    if(stats){
      const kpiArtists=document.getElementById('kpiArtists'),kpiListeners=document.getElementById('kpiListeners'),delta=document.getElementById('deltaArtists');
      if(kpiArtists&&Number.isFinite(Number(stats.artists)))kpiArtists.dataset.target=String(Number(stats.artists));
      if(kpiListeners&&Number.isFinite(Number(stats.verifiedMonthlyListeners)))kpiListeners.dataset.target=String(Number(stats.verifiedMonthlyListeners));
      const selfCount=Number(stats.artists)-Number(stats.verifiedArtists);
      if(delta&&selfCount>0)delta.textContent=Number(stats.verifiedArtists)+' verified · '+selfCount+' self-reported';
    }
  }catch(error){
    console.warn('UG MARKET backend not reachable; showing the static snapshot only.',error);
  }
}

/* =========================================================
   DATA
========================================================= */
const artists=[`,
  'js: helpers + merge'
);

/* 2. await merge, then derive verified-only roster */
js = rep(
  js,
  `artists.forEach(a=>{a.trend=a.history.map(h=>h[1]);a.trendDates=a.history.map(h=>h[0]);});
artists.sort((a,b)=>b.listeners-a.listeners);

/* Radar scores are computed from verified snapshots, not hand-set. */
artists.forEach(a=>{`,
  `artists.forEach(a=>{a.trend=a.history.map(h=>h[1]);a.trendDates=a.history.map(h=>h[0]);});
artists.sort((a,b)=>b.listeners-a.listeners);

/* Backend link: artists approved through the intake review queue appear live. */
await mergeBackendArtists();

/* Radar scores and charts are computed for the verified Spotify snapshot roster only. */
const verifiedArtists=artists.filter(a=>!a.selfReported);
verifiedArtists.forEach(a=>{`,
  'js: await merge'
);

/* 3. verified-only maxima + metrics */
js = rep(
  js,
  `const maxReach=Math.max(...artists.map(a=>a.listeners));
const maxFollowers=Math.max(...artists.map(a=>a.followers));
const maxEngagement=Math.max(...artists.map(a=>a.followers/a.listeners));
const maxBreakout=Math.log(Math.max(...artists.map(a=>a.growthMultiple)));
const maxMomentum=Math.max(...artists.map(a=>a.lastRate));
artists.forEach(a=>{
  a.metrics=[`,
  `const maxReach=Math.max(...verifiedArtists.map(a=>a.listeners));
const maxFollowers=Math.max(...verifiedArtists.map(a=>a.followers));
const maxEngagement=Math.max(...verifiedArtists.map(a=>a.followers/a.listeners));
const maxBreakout=Math.log(Math.max(...verifiedArtists.map(a=>a.growthMultiple)));
const maxMomentum=Math.max(...verifiedArtists.map(a=>a.lastRate));
verifiedArtists.forEach(a=>{
  a.metrics=[`,
  'js: verified-only maxima'
);

/* 4. toast: escape message text */
js = rep(
  js,
  '  el.innerHTML=`<span class="toast-icon">${icons[iconKey]||icons.xp}</span><span>${msg}</span><span class="toast-bar"></span>`;',
  '  el.innerHTML=`<span class="toast-icon">${icons[iconKey]||icons.xp}</span><span>${esc(msg)}</span><span class="toast-bar"></span>`;',
  'js: toast escape'
);

/* 5. badge progress bar without inline style attribute */
js = rep(
  js,
  '<div class="badge-progress"><i style="width:${pct}%"></i></div>',
  '<div class="badge-progress"><i></i></div>',
  'js: badge progress template'
);
js = rep(
  js,
  '    el.innerHTML=`<span class="badge-icon">${icons[b.icon]}</span><span><span class="badge-name">${b.name}</span><span class="badge-meta">${meta}</span>${extra}</span>`;\n    if(b.earned)el.addEventListener(\'click\',()=>openAchievement(b));',
  '    el.innerHTML=`<span class="badge-icon">${icons[b.icon]}</span><span><span class="badge-name">${b.name}</span><span class="badge-meta">${meta}</span>${extra}</span>`;\n    if(!b.earned&&b.progress!==undefined){const bar=el.querySelector(\'.badge-progress i\');if(bar)bar.style.width=Math.min(100,b.progress/b.target*100)+\'%\';}\n    if(b.earned)el.addEventListener(\'click\',()=>openAchievement(b));',
  'js: badge progress width'
);

/* 6. snapshotDates -> verified only */
js = rep(
  js,
  'const all=[...new Set(artists.flatMap(a=>a.history.map(h=>h[0])))].sort();',
  'const all=[...new Set(verifiedArtists.flatMap(a=>a.history.map(h=>h[0])))].sort();',
  'js: snapshot dates'
);

/* 7. chart fallback copy */
js = rep(
  js,
  "d.textContent='Charts need an internet connection. All other data is available offline.';",
  "d.textContent='Charts could not load. All other data is still available.';",
  'js: chart fallback copy'
);

/* 8. Chart.js from local vendored build (not a CDN) */
js = rep(
  js,
  "s.src='https://cdn.jsdelivr.net/npm/chart.js';",
  "s.src='/assets/chart.umd.min.js';",
  'js: local chart.js'
);

/* 8b. funding chart: only the demo roster has simulated funding */
js = rep(
  js,
  `  fundingChart=new Chart(document.getElementById('fundingChart'),{
    type:'bar',
    data:{labels:artists.map(a=>a.name),datasets:[{label:'Raised',data:artists.map(a=>a.raised),`,
  `  const funded=artists.filter(hasDemoFunding);
  fundingChart=new Chart(document.getElementById('fundingChart'),{
    type:'bar',
    data:{labels:funded.map(a=>a.name),datasets:[{label:'Raised',data:funded.map(a=>a.raised),`,
  'js: funding chart demo roster'
);

/* 8c. simulated supporter feed: only demo roster artists have simulated backing */
js = rep(
  js,
  '    const b=artists[Math.floor(Math.random()*artists.length)];',
  '    const funded=artists.filter(hasDemoFunding);const b=funded[Math.floor(Math.random()*funded.length)];',
  'js: simulated feed demo roster'
);

/* 8d. CSP: font hosts are local; only QR image host + spotify images are remote */
const badHtmlHosts = ['fonts.googleapis', 'fonts.gstatic', 'cdn.jsdelivr', 'qrserver'];
for (const host of badHtmlHosts) {
  if (html.includes(host)) throw new Error('unexpected external dependency in homepage HTML: ' + host);
}

/* 9. applyGrowth -> verified only */
js = rep(
  js,
  'const shown=compareIds.length===2?artists.filter(a=>compareIds.includes(a.id)):artists;',
  'const shown=compareIds.length===2?verifiedArtists.filter(a=>compareIds.includes(a.id)):verifiedArtists;',
  'js: growth shown'
);
js = rep(
  js,
  'const color=growthColors[artists.indexOf(a)];',
  'const color=growthColors[verifiedArtists.indexOf(a)];',
  'js: growth colors'
);

/* 10. compare checklist -> verified only + escaped names */
js = rep(
  js,
  `const compareItems=document.getElementById('compareItems');
artists.forEach(a=>{
  const l=document.createElement('label');l.className='compare-item';
  l.innerHTML=\`<input type="checkbox" class="compare-check" value="\${a.id}"> \${a.name}\`;
  compareItems.appendChild(l);
});`,
  `const compareItems=document.getElementById('compareItems');
verifiedArtists.forEach(a=>{
  const l=document.createElement('label');l.className='compare-item';
  l.innerHTML=\`<input type="checkbox" class="compare-check" value="\${a.id}"> \${esc(a.name)}\`;
  compareItems.appendChild(l);
});`,
  'js: compare items'
);

/* 11. export toast copy */
js = rep(
  js,
  "if(!growthChart){toast('Charts unavailable offline — reconnect and try again','info','info');return;}",
  "if(!growthChart){toast('Charts unavailable — reload and try again','info','info');return;}",
  'js: export toast'
);

/* 12. radar uses verified roster */
js = rep(
  js,
  '  const a=artists[i];if(radarChart)radarChart.destroy();',
  '  const a=verifiedArtists[i];if(radarChart)radarChart.destroy();',
  'js: buildRadar roster'
);

/* 13. radar pills -> verified only */
js = rep(
  js,
  `const pillsWrap=document.getElementById('artistPills');
artists.forEach((a,i)=>{`,
  `const pillsWrap=document.getElementById('artistPills');
verifiedArtists.forEach((a,i)=>{`,
  'js: radar pills'
);

/* 14. simulated feed: escape names */
js = rep(
  js,
  "addFeed('buy',`<b>${u}</b> backed ${b.name}`);",
  "addFeed('buy',`<b>${esc(u)}</b> backed ${esc(b.name)}`);",
  'js: feed escape'
);

/* 15. portfolio / watchlist: no inline styles + escaped names */
js = rep(
  js,
  `    if(!holdings.length){body.innerHTML='<div style="font-size:12px;color:var(--faint);padding:14px 0;">No holdings yet. Back an artist to start your portfolio.</div>';return;}
    body.innerHTML=holdings.map(h=>{
      const a=artists.find(x=>x.id===h.artistId);
      const value=h.shares*h.entry*(1+h.delta/100);
      return \`<div class="pf-row"><span class="pf-avatar">\${a.name.charAt(0)}</span><span class="pf-main"><span class="pf-name">\${a.name}</span><span class="pf-meta">\${h.shares} shares · \${h.date} · demo</span></span><canvas class="pf-spark" width="56" height="20" data-id="\${a.id}"></canvas><span class="pf-val"><span class="pf-amount">\${money(value)}</span><span class="pf-delta">+\${h.delta}%</span></span></div>\`;`,
  `    if(!holdings.length){body.innerHTML='<div class="pf-empty">No holdings yet. Back an artist to start your portfolio.</div>';return;}
    body.innerHTML=holdings.map(h=>{
      const a=artists.find(x=>x.id===h.artistId);
      const value=h.shares*h.entry*(1+h.delta/100);
      return \`<div class="pf-row"><span class="pf-avatar">\${esc(a.name.charAt(0))}</span><span class="pf-main"><span class="pf-name">\${esc(a.name)}</span><span class="pf-meta">\${h.shares} shares · \${h.date} · demo</span></span><canvas class="pf-spark" width="56" height="20" data-id="\${a.id}"></canvas><span class="pf-val"><span class="pf-amount">\${money(value)}</span><span class="pf-delta">+\${h.delta}%</span></span></div>\`;`,
  'js: holdings'
);
js = rep(
  js,
  `    if(!watchlist.length){body.innerHTML='<div style="font-size:12px;color:var(--faint);padding:14px 0;">Watchlist empty. Tap the star beside any artist in the index.</div>';return;}
    body.innerHTML=watchlist.map(id=>{
      const a=artists.find(x=>x.id===id);
      return \`<div class="pf-row"><span class="pf-avatar">\${a.name.charAt(0)}</span><span class="pf-main"><span class="pf-name">\${a.name}</span><span class="pf-meta">\${a.location} · \${a.listeners.toLocaleString()} monthly listeners</span></span><button class="icon-btn unwatch" data-id="\${a.id}" title="Remove from watchlist">★</button></div>\`;`,
  `    if(!watchlist.length){body.innerHTML='<div class="pf-empty">Watchlist empty. Tap the star beside any artist in the index.</div>';return;}
    body.innerHTML=watchlist.map(id=>{
      const a=artists.find(x=>x.id===id);
      return \`<div class="pf-row"><span class="pf-avatar">\${esc(a.name.charAt(0))}</span><span class="pf-main"><span class="pf-name">\${esc(a.name)}</span><span class="pf-meta">\${esc(a.location)} · \${a.listeners.toLocaleString()} monthly listeners</span></span><button class="icon-btn unwatch" data-id="\${a.id}" title="Remove from watchlist">★</button></div>\`;`,
  'js: watchlist'
);

/* 16. watch toast tells the truth per artist */
js = rep(
  js,
  "  else{watchlist.push(id);toast('Watching '+a.name+' — latest Spotify snapshot 3 Dec 2026','xp','xp');}",
  "  else{watchlist.push(id);toast('Watching '+a.name+(a.selfReported?' — self-reported via backend intake':' — latest Spotify snapshot 3 Dec 2026'),'xp','xp');}",
  'js: watch toast'
);

/* 17. renderTable rewrite: escape, self-reported badge, placeholder avatar, no inline onerror */
const oldTable = `function renderTable(){
  const tbody=document.getElementById('artistTable');tbody.innerHTML='';
  artists.forEach(a=>{
    const left=a.sharesTotal-a.sharesSold;
    const tr=document.createElement('tr');
    const status=a.status==='Sold out'?'status sold':'status';
    tr.innerHTML=\`
      <td><span class="artist-cell">
        <button class="icon-btn star-btn \${watchlist.includes(a.id)?'active':''}" data-id="\${a.id}" title="Watch artist">★</button>
        <img class="t-avatar" src="\${a.image}" alt="" loading="lazy" onerror="this.remove()">
        <span><span class="t-name-row"><span class="t-artist">\${a.name}</span><a class="t-src" href="\${a.spotifyUrl}" target="_blank" rel="noopener" title="Spotify source">↗</a></span><span class="t-genre">\${a.genre}</span></span>
        <button class="icon-btn ai-btn" data-id="\${a.id}" title="AI analyst read">✦</button>
      </span></td>
      <td>\${a.location}</td>
      <td class="num" data-field="listeners" title="Spotify monthly listeners · 3 Dec 2026">\${a.listeners.toLocaleString()}</td>
      <td class="num" title="Simulated demo value">₦\${a.raised.toLocaleString()}</td>
      <td class="num" title="Simulated demo value">\${left}</td>
      <td><canvas class="spark" width="56" height="18"></canvas></td>
      <td><span class="\${status}">\${a.status}</span></td>\`;
    tbody.appendChild(tr);
    drawSpark(tr.querySelector('.spark'),a.trend,a.status==='Sold out'?'#4b5563':'#4ade80');
  });
}`;
const newTable = `function renderTable(){
  const tbody=document.getElementById('artistTable');tbody.innerHTML='';
  artists.forEach(a=>{
    const left=a.sharesTotal-a.sharesSold;
    const tr=document.createElement('tr');
    const status=a.selfReported?'status self-reported':a.status==='Sold out'?'status sold':'status';
    const img=a.image?\`<img class="t-avatar" src="\${esc(a.image)}" alt="" loading="lazy">\`:\`<span class="t-avatar t-initial" aria-hidden="true">\${esc(a.name.charAt(0).toUpperCase())}</span>\`;
    const flag=a.selfReported?'<span class="sr-flag">self-reported</span>':'';
    const listenersTitle=a.selfReported?'Self-reported monthly listeners · not independently verified':\`Spotify monthly listeners · \${esc(isoDateText(a.metricsDate)||'3 Dec 2026')}\`;
    const funding=hasDemoFunding(a);
    const fundingCell=funding?\`<td class="num" title="Simulated demo value">₦\${a.raised.toLocaleString()}</td><td class="num" title="Simulated demo value">\${left}</td>\`:'<td class="num muted" title="No funding data — funding is simulated for the seeded demo roster only">—</td><td class="num muted" title="No funding data — funding is simulated for the seeded demo roster only">—</td>';
    tr.innerHTML=\`
      <td><span class="artist-cell">
        <button class="icon-btn star-btn \${watchlist.includes(a.id)?'active':''}" data-id="\${a.id}" title="Watch artist">★</button>
        \${img}
        <span><span class="t-name-row"><span class="t-artist">\${esc(a.name)}</span><a class="t-src" href="\${esc(a.spotifyUrl)}" target="_blank" rel="noopener" title="Spotify source">↗</a></span><span class="t-genre">\${esc(a.genre)}\${flag}</span></span>
        <button class="icon-btn ai-btn" data-id="\${a.id}" title="AI analyst read">✦</button>
      </span></td>
      <td>\${esc(a.location)}</td>
      <td class="num" data-field="listeners" title="\${listenersTitle}">\${a.listeners.toLocaleString()}</td>
      \${fundingCell}
      <td><canvas class="spark" width="56" height="18"></canvas></td>
      <td><span class="\${status}">\${a.selfReported?'Self-reported':a.status}</span></td>\`;
    tbody.appendChild(tr);
    drawSpark(tr.querySelector('.spark'),a.trend,a.status==='Sold out'&&!a.selfReported?'#4b5563':'#4ade80');
  });
}`;
js = rep(js, oldTable, newTable, 'js: renderTable');

/* 18. label view: verified only + escaped top track + no inline style */
js = rep(
  js,
  "    artists.forEach((a,i)=>{\n      const b=document.createElement('button');b.className='pill'+(i===0?' active':'');b.textContent=a.name.toUpperCase();",
  "    verifiedArtists.forEach((a,i)=>{\n      const b=document.createElement('button');b.className='pill'+(i===0?' active':'');b.textContent=a.name.toUpperCase();",
  'js: label pills'
);
js = rep(
  js,
  '  labelActive=i;\n  const a=artists[i];',
  '  labelActive=i;\n  const a=verifiedArtists[i];',
  'js: renderLabel roster'
);
js = rep(
  js,
  '<div class="label-stat"><div class="label-stat-label">Growth</div><div class="label-stat-val" style="color:var(--green)" title="${growthLabel}">${growthTxt}</div></div>',
  '<div class="label-stat"><div class="label-stat-label">Growth</div><div class="label-stat-val green" title="${growthLabel}">${growthTxt}</div></div>',
  'js: label growth class'
);
js = rep(
  js,
  "  document.getElementById('labelTrack').innerHTML=`Top track: <b>${a.topTrack}</b> · ${a.topStreams.toLocaleString()} Spotify streams · captured 3 Dec 2026`;",
  "  document.getElementById('labelTrack').innerHTML=`Top track: <b>${esc(a.topTrack)}</b> · ${a.topStreams.toLocaleString()} Spotify streams · captured 3 Dec 2026`;",
  'js: label track escape'
);

/* 19. AI analyst: fallback text for live intake artists */
js = rep(
  js,
  `function openAI(id){
  const a=artists.find(x=>x.id===id);
  document.getElementById('aiTitle').textContent=a.name;
  document.getElementById('aiSub').textContent=a.genre+' · '+a.location+' · Spotify snapshot 3 Dec 2026';
  document.getElementById('aiBody').innerHTML=aiText[id];
  document.getElementById('aiMetrics').innerHTML=\`
    <div class="ai-metric"><div class="ai-metric-label">Listeners</div><div class="ai-metric-val">\${a.listeners.toLocaleString()}</div></div>
    <div class="ai-metric"><div class="ai-metric-label">Followers</div><div class="ai-metric-val">\${a.followers.toLocaleString()}</div></div>
    <div class="ai-metric"><div class="ai-metric-label">Momentum</div><div class="ai-metric-val">\${a.metrics[4]}/100</div></div>\`;`,
  `function liveAiText(a){
  return \`<b>\${esc(a.name)}</b> was approved through the UG MARKET intake review queue. The listed monthly listeners (<b>\${a.listeners.toLocaleString()}</b>) are <b>self-reported</b> and not yet independently verified. Only one snapshot exists, so there is no growth or momentum reading yet. Funding is not simulated for intake artists.\`;
}
function openAI(id){
  const a=artists.find(x=>x.id===id);
  document.getElementById('aiTitle').textContent=a.name;
  document.getElementById('aiSub').textContent=a.genre+' · '+a.location+' · '+(a.selfReported?'self-reported via backend intake':'Spotify snapshot 3 Dec 2026');
  document.getElementById('aiBody').innerHTML=aiText[id]||liveAiText(a);
  document.getElementById('aiMetrics').innerHTML=\`
    <div class="ai-metric"><div class="ai-metric-label">Listeners</div><div class="ai-metric-val">\${a.listeners.toLocaleString()}</div></div>
    <div class="ai-metric"><div class="ai-metric-label">Followers</div><div class="ai-metric-val">\${a.followers.toLocaleString()}</div></div>
    <div class="ai-metric"><div class="ai-metric-label">Momentum</div><div class="ai-metric-val">\${a.selfReported?'—':a.metrics[4]+'/100'}</div></div>\`;`,
  'js: openAI'
);

/* 20. command palette: escape labels */
js = rep(
  js,
  "    html+=`<div class=\"cmdk-item${i===cmdActive?' active':''}\" data-i=\"${i}\"><span>${c.label}</span><span class=\"cmdk-hint\">${c.hint||''}</span></div>`;",
  "    html+=`<div class=\"cmdk-item${i===cmdActive?' active':''}\" data-i=\"${i}\"><span>${esc(c.label)}</span><span class=\"cmdk-hint\">${c.hint||''}</span></div>`;",
  'js: cmdk escape'
);

/* 21. wrap in async IIFE so the backend merge can be awaited before init */
js = `(async function initTerminal(){\n'use strict';\n${js}\n})();\n`;

/* assertions on the final main script */
const badInlineStyle = (js.match(/style="/g) || []).length;
const badInlineHandler = (js.match(/\son[a-z]+="/g) || []).length;
console.log('terminal.js leftover style attrs:', badInlineStyle, 'inline handlers:', badInlineHandler);
if (badInlineStyle || badInlineHandler) throw new Error('inline attributes remain in terminal.js');
for (const forbidden of ['cdn.jsdelivr.net', 'fonts.googleapis', 'qrserver']) {
  if (forbidden === 'qrserver') continue; // QR image URL is allowed via CSP img-src
  if (js.includes(forbidden)) throw new Error('unexpected external dependency in terminal.js: ' + forbidden);
}

/* ------------------------------------------------------------------ */
/* Write files                                                          */
/* ------------------------------------------------------------------ */
const cssOut = (cssRaw + extraCss).replace(
  '@media (max-width: 760px)',
  '@media (max-width: 860px)'
);
fs.writeFileSync(path.join(PUBLIC, 'assets', 'terminal.css'), cssOut, 'utf8');
fs.writeFileSync(path.join(PUBLIC, 'assets', 'terminal-boot.js'), bootJs.trim() + '\n', 'utf8');
fs.writeFileSync(path.join(PUBLIC, 'assets', 'terminal.js'), js, 'utf8');
fs.writeFileSync(path.join(PUBLIC, 'index.html'), html, 'utf8');

console.log('css bytes:', (cssRaw + extraCss).length);
console.log('boot bytes:', bootJs.length, 'main js bytes:', js.length, 'html bytes:', html.length);
console.log('source untouched sha256:', sha(fs.readFileSync(SRC, 'utf8')));
