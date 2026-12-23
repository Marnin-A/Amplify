/**
 * Build step: turn demo/index.html into the backend homepage.
 * Source stays untouched; output goes to public/.
 */
import fs from 'node:fs';
import path from 'node:path';
import crypto from 'node:crypto';
import { fileURLToPath } from 'node:url';

const CURRENT_DIR = path.dirname(fileURLToPath(import.meta.url));
const SRC = path.resolve(CURRENT_DIR, '..', 'demo', 'index.html');
const PUBLIC = path.resolve(CURRENT_DIR, '..', 'public');

const sha = (s: string): string =>
  crypto.createHash('sha256').update(s).digest('hex');
const raw = fs.readFileSync(SRC, 'utf8');
console.log('source sha256:', sha(raw));
if (raw.includes('\r\n')) {
  console.log('source has CRLF; normalising to LF for output');
}

const src = raw.replace(/\r\n/g, '\n');

function rep(
  s: string,
  oldStr: string,
  newStr: string,
  label: string,
  expected = 1
): string {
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
if (!styleMatch || styleMatch[1] === undefined) {
  throw new Error('style block missing');
}
const cssRaw = styleMatch[1];

const scriptMatches = [...src.matchAll(/<script>([\s\S]*?)<\/script>/g)];
const bootMatch = scriptMatches[0];
const mainMatch = scriptMatches[1];
if (
  scriptMatches.length !== 2 ||
  !bootMatch ||
  bootMatch[1] === undefined ||
  !mainMatch ||
  mainMatch[1] === undefined
) {
  throw new Error('expected 2 inline scripts, got ' + scriptMatches.length);
}
const bootJs = bootMatch[1];
const mainJsRaw = mainMatch[1];

/* ------------------------------------------------------------------ */
/* HTML                                                                 */
/* ------------------------------------------------------------------ */
let html = src;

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

/* KPI ids so the backend can drive them */
html = rep(
  html,
  '<div class="kpi-value"><span class="counter" data-target="8">0</span> <span class="kpi-delta demo">synthetic demo</span></div>',
  '<div class="kpi-value"><span class="counter" data-target="8" id="kpiArtists">0</span> <span class="kpi-delta demo" id="deltaArtists">synthetic demo</span></div>',
  'html: kpi artists ids'
);
html = rep(
  html,
  '<div class="kpi-value"><span class="counter" data-target="1785400">0</span> <span class="kpi-delta demo" id="deltaListeners">synthetic demo</span></div>',
  '<div class="kpi-value"><span class="counter" data-target="1785400" id="kpiListeners">0</span> <span class="kpi-delta demo" id="deltaListeners">synthetic demo · 0 verified</span></div>',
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
  '<span><b>SYNTHETIC DEMO DATA — UG Market</b> — All 8 seeded artists, monthly listeners, followers, tracks and timelines are fictional placeholder records (0 verified streaming snapshots, 0 third-party artist photos). <b>Demo layer</b> — funding, shares and supporter activity are simulated.</span>',
  '<span><b>SYNTHETIC DEMO DATA — UG Market</b> — All 8 seeded artists, monthly listeners, followers, tracks and timelines are fictional placeholder records (0 verified streaming snapshots, 0 third-party artist photos). <b>Intake</b> — artists approved in the backend appear live in the index and are labelled self-reported until verified. <b>Demo layer</b> — funding, shares and supporter activity are simulated.</span>',
  'html: data banner copy'
);
html = rep(
  html,
  '    SYNTHETIC DEMO DATA · UG Market · 0 verified snapshots · fictional placeholder roster',
  '    SYNTHETIC DEMO DATA · UG Market · 0 verified snapshots · intake artists live from backend',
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
html = rep(html, bootMatch[0], '<script src="/assets/terminal-boot.js"></script>', 'html: boot script tag');
html = rep(html, mainMatch[0], '<script src="/assets/terminal.js"></script>', 'html: main script tag');

const leftoverInlineStyles = (html.match(/style="/g) || []).length;
const leftoverInlineHandlers = (html.match(/\son[a-z]+="/g) || []).length;
console.log('html leftover style attrs:', leftoverInlineStyles, 'inline handlers:', leftoverInlineHandlers);
if (leftoverInlineStyles || leftoverInlineHandlers) throw new Error('inline attributes remain in HTML');

/* CSP: font hosts are local; zero Spotify image hosts or CDN links */
const badHtmlHosts: readonly string[] = ['fonts.googleapis', 'fonts.gstatic', 'cdn.jsdelivr', 'qrserver', 'i.scdn.co'];
for (const host of badHtmlHosts) {
  if (html.includes(host)) throw new Error('unexpected external dependency in homepage HTML: ' + host);
}

/* ------------------------------------------------------------------ */
/* terminal.js                                                          */
/* ------------------------------------------------------------------ */
let js = mainJsRaw;

/* 1. backend link helpers + merge, inserted before the DATA block */
js = rep(
  js,
  `/* =========================================================
   DATA (SYNTHETIC DEMO — FICTIONAL PLACEHOLDER ARTISTS)
========================================================= */
const artists=[`,
  `/* =========================================================
   BACKEND LINK HELPERS
========================================================= */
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
      const isSynthetic=Boolean(api.isSynthetic)||api.dataSource==='synthetic-demo'||api.metricsSource==='synthetic-demo';
      const selfReported=!isSynthetic&&(api.verified===false||api.dataSource==='self-reported'||api.metricsSource==='self-reported');
      const listeners=Number(api.monthlyListeners)||0;
      const when=isoDateKey(api.metricsDate);
      artists.push({
        id:nextId++,name:String(api.name||'Unnamed artist'),location:String(api.location||'')||'Nigeria',genre:String(api.genre||'')||'Genre not stated',
        listeners,followers:Number(api.followers)||0,topTrack:String(api.topTrack||''),topStreams:Number(api.topTrackStreams)||0,
        raised:0,sharesTotal:0,sharesSold:0,metrics:[0,0,0,0,0],status:selfReported?'Self-reported':'Active',price:0,
        history:[[when,listeners]],milestones:[],spotifyId:key,spotifyUrl:String(api.spotifyUrl||''),image:'',
        dataSource:String(api.dataSource||api.metricsSource||'self-reported'),verified:Boolean(api.verified),synthetic:isSynthetic,selfReported,
        metricsDate:when,metricsSource:String(api.metricsSource||'self-reported'),intake:!isSynthetic,
        trend:[listeners],trendDates:[when]
      });
    });
    artists.sort((a,b)=>b.listeners-a.listeners);
    if(stats){
      const kpiArtists=document.getElementById('kpiArtists'),kpiListeners=document.getElementById('kpiListeners'),delta=document.getElementById('deltaArtists'),deltaListeners=document.getElementById('deltaListeners');
      if(kpiArtists&&Number.isFinite(Number(stats.artists)))kpiArtists.dataset.target=String(Number(stats.artists));
      const syntheticCount=Number(stats.syntheticArtists||0);
      const verifiedCount=Number(stats.verifiedArtists||0);
      const selfCount=Number(stats.selfReportedArtists||0);
      if(kpiListeners){
        const targetListeners=verifiedCount>0?Number(stats.verifiedMonthlyListeners||0):Number(stats.syntheticMonthlyListeners||0);
        if(Number.isFinite(targetListeners))kpiListeners.dataset.target=String(targetListeners);
      }
      if(delta){
        if(selfCount>0)delta.textContent=syntheticCount+' synthetic · '+selfCount+' self-reported';
        else if(verifiedCount>0)delta.textContent=verifiedCount+' verified';
        else delta.textContent='synthetic demo';
      }
      if(deltaListeners){
        deltaListeners.textContent=verifiedCount>0?'verified':'synthetic demo · 0 verified';
      }
    }
  }catch(error){
    console.warn('UG Market backend not reachable; showing the static synthetic demo roster only.',error);
  }
}

/* =========================================================
   DATA (SYNTHETIC DEMO — FICTIONAL PLACEHOLDER ARTISTS)
========================================================= */
const artists=[`,
  'js: helpers + merge'
);

/* 2. await merge, then derive demoRoster for synthetic demo charts */
js = rep(
  js,
  `artists.forEach(a=>{a.trend=a.history.map(h=>h[1]);a.trendDates=a.history.map(h=>h[0]);});
artists.sort((a,b)=>b.listeners-a.listeners);

/* Radar scores are computed from the synthetic demo curves, not hand-set. */
artists.forEach(a=>{`,
  `artists.forEach(a=>{a.trend=a.history.map(h=>h[1]);a.trendDates=a.history.map(h=>h[0]);});
artists.sort((a,b)=>b.listeners-a.listeners);

/* Backend link: artists approved through the intake review queue appear live. */
await mergeBackendArtists();

/* Radar scores and demo charts are computed for the synthetic demo roster only. */
const demoRoster=artists.filter(a=>!a.intake);
demoRoster.forEach(a=>{`,
  'js: await merge'
);

/* 3. demoRoster maxima + metrics */
js = rep(
  js,
  `const maxReach=Math.max(...artists.map(a=>a.listeners));
const maxFollowers=Math.max(...artists.map(a=>a.followers));
const maxEngagement=Math.max(...artists.map(a=>a.followers/a.listeners));
const maxBreakout=Math.log(Math.max(...artists.map(a=>a.growthMultiple)));
const maxMomentum=Math.max(...artists.map(a=>a.lastRate));
artists.forEach(a=>{
  a.metrics=[`,
  `const maxReach=Math.max(...demoRoster.map(a=>a.listeners));
const maxFollowers=Math.max(...demoRoster.map(a=>a.followers));
const maxEngagement=Math.max(...demoRoster.map(a=>a.followers/a.listeners));
const maxBreakout=Math.log(Math.max(...demoRoster.map(a=>a.growthMultiple)));
const maxMomentum=Math.max(...demoRoster.map(a=>a.lastRate));
demoRoster.forEach(a=>{
  a.metrics=[`,
  'js: demoRoster maxima'
);

/* 4. snapshotDates -> demoRoster only */
js = rep(
  js,
  'const all=[...new Set(artists.flatMap(a=>a.history.map(h=>h[0])))].sort();',
  'const all=[...new Set(demoRoster.flatMap(a=>a.history.map(h=>h[0])))].sort();',
  'js: snapshot dates'
);

/* 5. chart fallback copy */
js = rep(
  js,
  "d.textContent='Charts need an internet connection. All other data is available offline.';",
  "d.textContent='Charts could not load. All other data is still available.';",
  'js: chart fallback copy'
);

/* 6. Chart.js from local vendored build (not a CDN) */
js = rep(
  js,
  "s.src='https://cdn.jsdelivr.net/npm/chart.js';",
  "s.src='/assets/chart.umd.min.js';",
  'js: local chart.js'
);

/* 7. funding chart: only the demo roster has simulated funding */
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

/* 8. simulated supporter feed: only demo roster artists have simulated backing */
js = rep(
  js,
  '    const b=artists[Math.floor(Math.random()*artists.length)];',
  '    const funded=artists.filter(hasDemoFunding);const b=funded[Math.floor(Math.random()*funded.length)];',
  'js: simulated feed demo roster'
);

/* 9. applyGrowth -> demoRoster only */
js = rep(
  js,
  'const shown=compareIds.length===2?artists.filter(a=>compareIds.includes(a.id)):artists;',
  'const shown=compareIds.length===2?demoRoster.filter(a=>compareIds.includes(a.id)):demoRoster;',
  'js: growth shown'
);
js = rep(
  js,
  'const color=growthColors[artists.indexOf(a)];',
  'const color=growthColors[demoRoster.indexOf(a)];',
  'js: growth colors'
);

/* 10. compare checklist -> demoRoster only */
js = rep(
  js,
  `const compareItems=document.getElementById('compareItems');
artists.forEach(a=>{`,
  `const compareItems=document.getElementById('compareItems');
demoRoster.forEach(a=>{`,
  'js: compare items'
);

/* 11. export toast copy */
js = rep(
  js,
  "if(!growthChart){toast('Charts unavailable offline — reconnect and try again','info','info');return;}",
  "if(!growthChart){toast('Charts unavailable — reload and try again','info','info');return;}",
  'js: export toast'
);

/* 12. radar uses demoRoster */
js = rep(
  js,
  '  const a=artists[i];if(radarChart)radarChart.destroy();',
  '  const a=demoRoster[i];if(radarChart)radarChart.destroy();',
  'js: buildRadar roster'
);

/* 13. radar pills -> demoRoster only */
js = rep(
  js,
  `const pillsWrap=document.getElementById('artistPills');
artists.forEach((a,i)=>{`,
  `const pillsWrap=document.getElementById('artistPills');
demoRoster.forEach((a,i)=>{`,
  'js: radar pills'
);

/* 14. watch toast tells the truth per artist */
js = rep(
  js,
  "  else{watchlist.push(id);toast('Watching '+a.name+' — synthetic demo data','xp','xp');}",
  "  else{watchlist.push(id);toast('Watching '+a.name+(a.selfReported?' — self-reported via backend intake':' — synthetic demo data'),'xp','xp');}",
  'js: watch toast'
);

/* 15. renderTable: support both synthetic demo artists and live self-reported intake artists */
const oldTable = `function renderTable(){
  const tbody=document.getElementById('artistTable');tbody.innerHTML='';
  artists.forEach(a=>{
    const left=a.sharesTotal-a.sharesSold;
    const tr=document.createElement('tr');
    const status=a.status==='Sold out'?'status sold':'status';
    const srcLink=a.spotifyUrl?\`<a class="t-src" href="\${esc(a.spotifyUrl)}" target="_blank" rel="noopener" title="Spotify artist link">↗</a>\`:'';
    const flag='<span class="syn-flag">synthetic demo</span>';
    tr.innerHTML=\`
      <td><span class="artist-cell">
        <button class="icon-btn star-btn \${watchlist.includes(a.id)?'active':''}" data-id="\${a.id}" title="Watch artist">★</button>
        <span class="t-avatar t-initial" aria-hidden="true">\${esc(initials(a.name))}</span>
        <span><span class="t-name-row"><span class="t-artist">\${esc(a.name)}</span>\${srcLink}</span><span class="t-genre">\${esc(a.genre)}\${flag}</span></span>
        <button class="icon-btn ai-btn" data-id="\${a.id}" title="AI analyst read">✦</button>
      </span></td>
      <td>\${esc(a.location)}</td>
      <td class="num" data-field="listeners" title="Synthetic demo monthly listeners · fictional placeholder data">\${a.listeners.toLocaleString()}</td>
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
    const srcLink=!a.synthetic&&a.spotifyUrl?\`<a class="t-src" href="\${esc(a.spotifyUrl)}" target="_blank" rel="noopener" title="Spotify artist link">↗</a>\`:'';
    const flag=a.selfReported?'<span class="sr-flag">self-reported</span>':'<span class="syn-flag">synthetic demo</span>';
    const listenersTitle=a.selfReported?'Self-reported monthly listeners · not independently verified':'Synthetic demo monthly listeners · fictional placeholder data';
    const funding=hasDemoFunding(a);
    const fundingCell=funding?\`<td class="num" title="Simulated demo value">₦\${a.raised.toLocaleString()}</td><td class="num" title="Simulated demo value">\${left}</td>\`:'<td class="num muted" title="No funding data — funding is simulated for the seeded synthetic demo roster only">—</td><td class="num muted" title="No funding data — funding is simulated for the seeded synthetic demo roster only">—</td>';
    tr.innerHTML=\`
      <td><span class="artist-cell">
        <button class="icon-btn star-btn \${watchlist.includes(a.id)?'active':''}" data-id="\${a.id}" title="Watch artist">★</button>
        <span class="t-avatar t-initial" aria-hidden="true">\${esc(initials(a.name))}</span>
        <span><span class="t-name-row"><span class="t-artist">\${esc(a.name)}</span>\${srcLink}</span><span class="t-genre">\${esc(a.genre)}\${flag}</span></span>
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

/* 16. label view: demoRoster only */
js = rep(
  js,
  "    artists.forEach((a,i)=>{\n      const b=document.createElement('button');b.className='pill'+(i===0?' active':'');b.textContent=a.name.toUpperCase();",
  "    demoRoster.forEach((a,i)=>{\n      const b=document.createElement('button');b.className='pill'+(i===0?' active':'');b.textContent=a.name.toUpperCase();",
  'js: label pills'
);
js = rep(
  js,
  '  labelActive=i;\n  const a=artists[i];',
  '  labelActive=i;\n  const a=demoRoster[i];',
  'js: renderLabel roster'
);

/* 17. AI analyst: fallback text for live intake artists */
js = rep(
  js,
  `function openAI(id){
  const a=artists.find(x=>x.id===id);
  document.getElementById('aiTitle').textContent=a.name;
  document.getElementById('aiSub').textContent=a.genre+' · '+a.location+' · synthetic demo data';
  document.getElementById('aiBody').innerHTML=aiText[id];
  document.getElementById('aiMetrics').innerHTML=\`
    <div class="ai-metric"><div class="ai-metric-label">Listeners (demo)</div><div class="ai-metric-val">\${a.listeners.toLocaleString()}</div></div>
    <div class="ai-metric"><div class="ai-metric-label">Followers (demo)</div><div class="ai-metric-val">\${a.followers.toLocaleString()}</div></div>
    <div class="ai-metric"><div class="ai-metric-label">Momentum (demo)</div><div class="ai-metric-val">\${a.metrics[4]}/100</div></div>\`;`,
  `function liveAiText(a){
  return \`<b>\${esc(a.name)}</b> was approved through the UG Market intake review queue. The listed monthly listeners (<b>\${a.listeners.toLocaleString()}</b>) are <b>self-reported</b> and not yet independently verified. Only one snapshot exists, so there is no growth or momentum reading yet. Funding is not simulated for intake artists.\`;
}
function openAI(id){
  const a=artists.find(x=>x.id===id);
  document.getElementById('aiTitle').textContent=a.name;
  document.getElementById('aiSub').textContent=a.genre+' · '+a.location+' · '+(a.selfReported?'self-reported via backend intake':'synthetic demo data');
  document.getElementById('aiBody').innerHTML=aiText[id]||liveAiText(a);
  document.getElementById('aiMetrics').innerHTML=\`
    <div class="ai-metric"><div class="ai-metric-label">\${a.selfReported?'Listeners (self-reported)':'Listeners (demo)'}</div><div class="ai-metric-val">\${a.listeners.toLocaleString()}</div></div>
    <div class="ai-metric"><div class="ai-metric-label">\${a.selfReported?'Followers':'Followers (demo)'}</div><div class="ai-metric-val">\${a.followers.toLocaleString()}</div></div>
    <div class="ai-metric"><div class="ai-metric-label">\${a.selfReported?'Momentum':'Momentum (demo)'}</div><div class="ai-metric-val">\${a.selfReported?'—':a.metrics[4]+'/100'}</div></div>\`;`,
  'js: openAI'
);

/* 18. wrap in async IIFE so the backend merge can be awaited before init */
js = `(async function initTerminal(){\n'use strict';\n${js}\n})();\n`;

/* assertions on the final main script */
const badInlineStyle = (js.match(/style="/g) || []).length;
const badInlineHandler = (js.match(/\son[a-z]+="/g) || []).length;
console.log('terminal.js leftover style attrs:', badInlineStyle, 'inline handlers:', badInlineHandler);
if (badInlineStyle || badInlineHandler) throw new Error('inline attributes remain in terminal.js');
const badJsDeps: readonly string[] = ['cdn.jsdelivr.net', 'fonts.googleapis', 'i.scdn.co'];
for (const forbidden of badJsDeps) {
  if (js.includes(forbidden)) throw new Error('unexpected external dependency in terminal.js: ' + forbidden);
}

/* ------------------------------------------------------------------ */
/* Write files                                                          */
/* ------------------------------------------------------------------ */
const cssOut = cssRaw.replace(
  '@media (max-width: 760px)',
  '@media (max-width: 860px)'
);
fs.writeFileSync(path.join(PUBLIC, 'assets', 'terminal.css'), cssOut, 'utf8');
fs.writeFileSync(path.join(PUBLIC, 'assets', 'terminal-boot.js'), bootJs.trim() + '\n', 'utf8');
fs.writeFileSync(path.join(PUBLIC, 'assets', 'terminal.js'), js, 'utf8');
fs.writeFileSync(path.join(PUBLIC, 'index.html'), html, 'utf8');

console.log('css bytes:', cssOut.length);
console.log('boot bytes:', bootJs.length, 'main js bytes:', js.length, 'html bytes:', html.length);
console.log('source untouched sha256:', sha(fs.readFileSync(SRC, 'utf8')));
