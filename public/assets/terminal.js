(async function initTerminal(){
'use strict';


/* =========================================================
   REDUCED MOTION
========================================================= */
const RM=window.matchMedia('(prefers-reduced-motion: reduce)').matches;

/* =========================================================
   CURSOR
========================================================= */
const dot=document.getElementById('cursorDot'),ring=document.getElementById('cursorRing'),glow=document.getElementById('mouseGlow');
let mx=0,my=0,rx=0,ry=0;
if(!RM){
  document.addEventListener('mousemove',e=>{
    mx=e.clientX;my=e.clientY;
    dot.style.transform=`translate(${mx}px,${my}px) translate(-50%,-50%)`;
    glow.style.opacity='1';
    glow.style.transform=`translate(${mx}px,${my}px) translate(-50%,-50%)`;
  });
  (function anim(){rx+=(mx-rx)*.16;ry+=(my-ry)*.16;ring.style.transform=`translate(${rx}px,${ry}px) translate(-50%,-50%)`;requestAnimationFrame(anim);})();
}
document.addEventListener('mouseover',e=>{if(e.target.closest('a,button,[data-hover],tr,.badge-card,.pf-row,.feed-item,.cmdk-item'))document.body.classList.add('cursor-hover');});
document.addEventListener('mouseout',e=>{if(e.target.closest('a,button,[data-hover],tr,.badge-card,.pf-row,.feed-item,.cmdk-item'))document.body.classList.remove('cursor-hover');});

/* magnetic + tilt */
if(!RM){
  document.querySelectorAll('[data-magnetic]').forEach(el=>{
    el.addEventListener('mousemove',e=>{const r=el.getBoundingClientRect();el.style.transform=`translate(${(e.clientX-r.left-r.width/2)*.15}px,${(e.clientY-r.top-r.height/2)*.15}px)`;});
    el.addEventListener('mouseleave',()=>el.style.transform='translate(0,0)');
  });
  document.querySelectorAll('[data-tilt]').forEach(card=>{
    card.addEventListener('mousemove',e=>{const r=card.getBoundingClientRect();const x=(e.clientX-r.left)/r.width-.5,y=(e.clientY-r.top)/r.height-.5;card.style.transform=`perspective(800px) rotateY(${x*2.2}deg) rotateX(${-y*2.2}deg)`;});
    card.addEventListener('mouseleave',()=>card.style.transform='perspective(800px) rotateY(0) rotateX(0)');
  });
}

/* =========================================================
   SCROLL + NAV
========================================================= */
const nav=document.getElementById('mainNav'),scrollBar=document.getElementById('scrollBar');
window.addEventListener('scroll',()=>{
  const h=document.documentElement,max=h.scrollHeight-h.clientHeight;
  scrollBar.style.width=(max>0?h.scrollTop/max*100:0)+'%';
  nav.classList.toggle('compact',h.scrollTop>60);
},{passive:true});

/* =========================================================
   REVEAL
========================================================= */
const revealEls=document.querySelectorAll('[data-reveal]');
if(RM){revealEls.forEach(e=>e.classList.add('visible'));}
else{
  const io=new IntersectionObserver(es=>{es.forEach(en=>{if(en.isIntersecting){en.target.classList.add('visible');io.unobserve(en.target);}});},{threshold:.08});
  revealEls.forEach(e=>{e.classList.add('reveal');io.observe(e);});
}

/* =========================================================
   ICONS
========================================================= */
const icons={
  star:'<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.5" stroke-linejoin="round"><path d="M12 3l2.7 5.7 6.3.9-4.5 4.4 1 6.2L12 17.3 6.5 20.2l1-6.2L3 9.6l6.3-.9L12 3z"/></svg>',
  wave:'<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.5" stroke-linecap="round"><path d="M4 10v4M8 7v10M12 4v16M16 7v10M20 10v4"/></svg>',
  diamond:'<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.5" stroke-linejoin="round"><path d="M12 3l7 7-7 11-7-11 7-7z"/><path d="M5 10h14"/></svg>',
  crown:'<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.5" stroke-linejoin="round"><path d="M3 8l4.5 4L12 5l4.5 7L21 8v9a1 1 0 01-1 1H4a1 1 0 01-1-1V8z"/></svg>',
  link:'<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.5" stroke-linecap="round"><path d="M10 13a5 5 0 007.1 0l2-2a5 5 0 00-7.1-7.1L10.9 5"/><path d="M14 11a5 5 0 00-7.1 0l-2 2a5 5 0 007.1 7.1l1.1-1.1"/></svg>',
  ticket:'<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.5" stroke-linejoin="round"><path d="M3 9a2 2 0 002-2V6h14v1a2 2 0 002 2v6a2 2 0 00-2 2v1H5v-1a2 2 0 00-2-2V9z"/><path d="M12 6v12" stroke-dasharray="2 2"/></svg>',
  xp:'<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.5" stroke-linejoin="round"><path d="M12 3l2.7 5.7 6.3.9-4.5 4.4 1 6.2L12 17.3 6.5 20.2l1-6.2L3 9.6l6.3-.9L12 3z"/></svg>',
  info:'<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.5" stroke-linecap="round"><circle cx="12" cy="12" r="9"/><path d="M12 8h.01M12 11v5"/></svg>',
  trend:'<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.5" stroke-linecap="round" stroke-linejoin="round"><path d="M3 17l6-6 4 4 8-8"/><path d="M14 7h7v7"/></svg>',
  bolt:'<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.5" stroke-linejoin="round"><path d="M13 2L4 14h6l-1 8 9-12h-6l1-8z"/></svg>'
};

/* =========================================================
   ESCAPING + MONOGRAM HELPERS
========================================================= */
function esc(v){return String(v??'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));}
function initials(name){const parts=String(name||'').trim().split(/\s+/).filter(Boolean);return parts.length>1?(parts[0][0]+parts[1][0]).toUpperCase():String(name||'?').slice(0,2).toUpperCase();}

/* =========================================================
   TOASTS
========================================================= */
function toast(msg,type='xp',iconKey='xp'){
  const wrap=document.getElementById('toastWrap');
  const el=document.createElement('div');
  el.className='toast '+type;
  el.innerHTML=`<span class="toast-icon">${icons[iconKey]||icons.xp}</span><span>${esc(msg)}</span><span class="toast-bar"></span>`;
  wrap.appendChild(el);
  setTimeout(()=>{el.classList.add('out');setTimeout(()=>el.remove(),260);},3200);
}

/* =========================================================
   BACKEND LINK HELPERS
========================================================= */
function isoDateText(iso){if(!iso)return '';const d=new Date(iso+'T00:00:00');return isNaN(d.getTime())?String(iso):d.toLocaleDateString('en-GB',{day:'numeric',month:'short',year:'numeric'});}
function isoDateKey(v){return (typeof v==='string'&&/^\d{4}-\d{2}-\d{2}/.test(v))?v.slice(0,10):new Date().toISOString().slice(0,10);}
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
const artists=[
  {id:1,name:'KolaVibe',location:'Lagos',genre:'Alté · Afro-fusion',listeners:412800,followers:38400,topTrack:'THIRD MAINLAND ECHO',topStreams:3420000,raised:144000,sharesTotal:1000,sharesSold:720,metrics:[100,63,51,32,20],status:'Active',price:200,
   history:[['2025-09-10',84200],['2026-03-18',196500],['2026-08-22',318000],['2026-12-15',412800]],
   milestones:[{label:'Synthetic EP “Night Bus to Yaba”',date:'Jan 2026',delta:'Synthetic demo'},{label:'“Third Mainland Echo” crosses 3M demo streams',date:'Sep 2026',delta:'Synthetic demo'},{label:'Crossed 400,000 synthetic monthly listeners',date:'Dec 2026',delta:'Synthetic demo'}],
   spotifyId:'0000000000000000000001',image:'',spotifyUrl:'',dataSource:'synthetic-demo',verified:false,synthetic:true,selfReported:false},
  {id:2,name:'Zuri Echo',location:'Abuja',genre:'Alté · Synth-R&B',listeners:358400,followers:61200,topTrack:'HARMATTAN STATIC',topStreams:4890000,raised:200000,sharesTotal:800,sharesSold:800,metrics:[87,100,94,100,52],status:'Sold out',price:250,
   history:[['2025-01-15',2400],['2025-07-04',42800],['2025-11-20',134000],['2026-04-12',246000],['2026-09-28',312500],['2026-11-24',341200],['2026-12-15',358400]],
   milestones:[{label:'Synthetic debut tape “Wuse After Midnight”',date:'Jun 2025',delta:'Synthetic demo'},{label:'Simulated rooftop listening session in Abuja',date:'Apr 2026',delta:'Synthetic demo'},{label:'“Harmattan Static” passes 4.8M demo streams',date:'Dec 2026',delta:'Synthetic demo'}],
   spotifyId:'0000000000000000000002',image:'',spotifyUrl:'',dataSource:'synthetic-demo',verified:false,synthetic:true,selfReported:false},
  {id:3,name:'OluwaSynth',location:'Lagos',genre:'Afro-electronic · Cyber-phunk',listeners:294600,followers:29800,topTrack:'IKEJA CIRCUIT',topStreams:2760000,raised:128000,sharesTotal:1000,sharesSold:640,metrics:[71,49,56,64,58],status:'Active',price:200,
   history:[['2025-05-10',11800],['2025-12-01',98400],['2026-06-15',208000],['2026-11-10',269000],['2026-12-15',294600]],
   milestones:[{label:'Synthetic single “Ikeja Circuit”',date:'Oct 2025',delta:'Synthetic demo'},{label:'Modular synth showcase in Victoria Island (demo)',date:'Jun 2026',delta:'Synthetic demo'},{label:'Crossed 250,000 synthetic monthly listeners',date:'Nov 2026',delta:'Synthetic demo'}],
   spotifyId:'0000000000000000000003',image:'',spotifyUrl:'',dataSource:'synthetic-demo',verified:false,synthetic:true,selfReported:false},
  {id:4,name:'Teniola Dusk',location:'Ibadan',genre:'Alté · Soul-rap',listeners:226100,followers:24900,topTrack:'BODIJA RAIN',topStreams:1940000,raised:81000,sharesTotal:900,sharesSold:540,metrics:[55,41,61,72,58],status:'Active',price:150,
   history:[['2025-04-02',6200],['2026-01-19',78500],['2026-07-14',152000],['2026-12-15',226100]],
   milestones:[{label:'Synthetic project “Red Roofs & Tape Loops”',date:'Nov 2025',delta:'Synthetic demo'},{label:'Featured on fictional Ibadan campus showcase',date:'Jul 2026',delta:'Synthetic demo'},{label:'“Bodija Rain” nears 2M synthetic streams',date:'Dec 2026',delta:'Synthetic demo'}],
   spotifyId:'0000000000000000000004',image:'',spotifyUrl:'',dataSource:'synthetic-demo',verified:false,synthetic:true,selfReported:false},
  {id:5,name:'Boma Static',location:'Port Harcourt',genre:'Street-hop · Afro-grime',listeners:189500,followers:15200,topTrack:'GARDEN CITY FREQUENCY',topStreams:1510000,raised:72000,sharesTotal:900,sharesSold:480,metrics:[46,25,44,0,0],status:'Active',price:150,
   history:[['2026-12-15',189500]],
   milestones:[{label:'Synthetic mixtape “Creekside Radio”',date:'May 2026',delta:'Synthetic demo'},{label:'Port Harcourt underground cypher (demo)',date:'Oct 2026',delta:'Synthetic demo'},{label:'Initial single synthetic baseline logged',date:'Dec 2026',delta:'Synthetic demo'}],
   spotifyId:'0000000000000000000005',image:'',spotifyUrl:'',dataSource:'synthetic-demo',verified:false,synthetic:true,selfReported:false},
  {id:6,name:'Nadia Alté',location:'Benin City',genre:'Alté · Indie Afro-pop',listeners:148200,followers:21400,topTrack:'BRONZE HOUR',topStreams:1280000,raised:66000,sharesTotal:900,sharesSold:440,metrics:[36,35,79,46,63],status:'Active',price:150,
   history:[['2025-08-12',14800],['2026-02-25',56400],['2026-09-05',112000],['2026-12-15',148200]],
   milestones:[{label:'Synthetic EP “Bronze Hour”',date:'Feb 2026',delta:'Synthetic demo'},{label:'Fictional acoustic session in Benin City',date:'Aug 2026',delta:'Synthetic demo'},{label:'Passed 20,000 synthetic followers',date:'Dec 2026',delta:'Synthetic demo'}],
   spotifyId:'0000000000000000000006',image:'',spotifyUrl:'',dataSource:'synthetic-demo',verified:false,synthetic:true,selfReported:false},
  {id:7,name:'Seyi Drift',location:'Enugu',genre:'Amapiano-trap · Street-hop',listeners:112400,followers:11800,topTrack:'COAL CITY NIGHTLINE',topStreams:865000,raised:57000,sharesTotal:1000,sharesSold:380,metrics:[27,19,58,36,66],status:'Active',price:150,
   history:[['2025-11-01',18600],['2026-05-20',64200],['2026-10-18',94800],['2026-12-15',112400]],
   milestones:[{label:'Synthetic club single “Coal City Nightline”',date:'Apr 2026',delta:'Synthetic demo'},{label:'Fictional Enugu warehouse set',date:'Sep 2026',delta:'Synthetic demo'},{label:'Crossed 100,000 synthetic monthly listeners',date:'Nov 2026',delta:'Synthetic demo'}],
   spotifyId:'0000000000000000000007',image:'',spotifyUrl:'',dataSource:'synthetic-demo',verified:false,synthetic:true,selfReported:false},
  {id:8,name:'Dami Pulse',location:'Abeokuta',genre:'Experimental rap · Lo-fi Afro',listeners:43400,followers:7900,topTrack:'OLUMO TAPE 04',topStreams:410000,raised:28000,sharesTotal:1200,sharesSold:280,metrics:[11,13,100,5,100],status:'Active',price:100,
   history:[['2026-10-20',34100],['2026-11-22',39200],['2026-12-15',43400]],
   milestones:[{label:'Synthetic beat tape “Olumo Tape 04”',date:'Oct 2026',delta:'Synthetic demo'},{label:'Fictional Abeokuta studio livestream',date:'Nov 2026',delta:'Synthetic demo'},{label:'Early-stage synthetic growth (+27.3%)',date:'Dec 2026',delta:'Synthetic demo'}],
   spotifyId:'0000000000000000000008',image:'',spotifyUrl:'',dataSource:'synthetic-demo',verified:false,synthetic:true,selfReported:false}
];
artists.forEach(a=>{a.trend=a.history.map(h=>h[1]);a.trendDates=a.history.map(h=>h[0]);});
artists.sort((a,b)=>b.listeners-a.listeners);

/* Backend link: artists approved through the intake review queue appear live. */
await mergeBackendArtists();

/* Radar scores and demo charts are computed for the synthetic demo roster only. */
const demoRoster=artists.filter(a=>!a.intake);
demoRoster.forEach(a=>{
  const h=a.history,last=h[h.length-1],first=h[0];
  a.growthMultiple=h.length>1?last[1]/first[1]:1;
  const prev=h.length>1?h[h.length-2]:null;
  const days=prev?Math.max(1,(Date.parse(last[0]+'T00:00:00')-Date.parse(prev[0]+'T00:00:00'))/86400000):0;
  a.lastRate=prev?Math.pow(last[1]/prev[1],1/days)-1:0;
});
const maxReach=Math.max(...demoRoster.map(a=>a.listeners));
const maxFollowers=Math.max(...demoRoster.map(a=>a.followers));
const maxEngagement=Math.max(...demoRoster.map(a=>a.followers/a.listeners));
const maxBreakout=Math.log(Math.max(...demoRoster.map(a=>a.growthMultiple)));
const maxMomentum=Math.max(...demoRoster.map(a=>a.lastRate));
demoRoster.forEach(a=>{
  a.metrics=[
    Math.round(a.listeners/maxReach*100),
    Math.round(a.followers/maxFollowers*100),
    Math.round((a.followers/a.listeners)/maxEngagement*100),
    a.history.length<2?0:Math.round(Math.log(a.growthMultiple)/maxBreakout*100),
    Math.round(a.lastRate/maxMomentum*100)
  ];
});

const fan={xp:340,streak:4,instinct:78.4,checkedIn:false};
const levels=[
  {level:1,title:'Listener',xp:0},{level:2,title:'Digger',xp:250},{level:3,title:'Scout',xp:750},
  {level:4,title:'Curator',xp:1500},{level:5,title:'Tastemaker',xp:3000},{level:6,title:'Kingmaker',xp:6000}
];
const getLevel=xp=>levels.reduce((c,l)=>xp>=l.xp?l:c,levels[0]);
const getNext=xp=>levels.find(l=>xp<l.xp)||null;

const badges=[
  {id:'first-believer',name:'First Believer',desc:'Backed an artist within 7 days of listing.',icon:'star',earned:{artist:'KolaVibe',date:'12 Nov 2026'}},
  {id:'early-ear',name:'Early Ear',desc:'Backed an artist under 100,000 monthly listeners.',icon:'wave',earned:{artist:'Dami Pulse',date:'03 Oct 2026'}},
  {id:'diamond-hands',name:'Diamond Hands',desc:'Held an artist position for 90+ days.',icon:'diamond',progress:62,target:90},
  {id:'tastemaker',name:'Tastemaker',desc:'3 backed artists hit a verifiable milestone.',icon:'crown',progress:1,target:3},
  {id:'connector',name:'Connector',desc:'5 successful referrals.',icon:'link',progress:2,target:5},
  {id:'front-row',name:'Front Row',desc:'Verified attendance at a live show.',icon:'ticket',progress:0,target:1}
];

const leaderboard={
  weekly:[{name:'Tobi_00',score:94.2},{name:'Adaeze',score:91.8},{name:'You',score:78.4,you:true},{name:'SoundDigga',score:76.1},{name:'PH_Listener',score:72.9}],
  monthly:[{name:'Adaeze',score:96},{name:'Tobi_00',score:93.5},{name:'SoundDigga',score:88.2},{name:'You',score:78.4,you:true},{name:'LagosFan',score:74}],
  all:[{name:'Adaeze',score:97.1},{name:'SoundDigga',score:94.8},{name:'Tobi_00',score:92},{name:'LagosFan',score:89.3},{name:'You',score:78.4,you:true}]
};

let holdings=[
  {artistId:1,shares:20,entry:200,date:'12 Nov 2026',delta:18.2},
  {artistId:8,shares:10,entry:100,date:'03 Oct 2026',delta:27.3}
];
let watchlist=[8];
let currentPFTab='holdings';

let feed=[
  {type:'buy',text:'<b>Tobi_00</b> backed KolaVibe (demo)',ts:Date.now()-2*60000},
  {type:'milestone',text:'<b>Teniola Dusk</b> synthetic point: 226,100 monthly listeners',ts:Date.now()-14*60000},
  {type:'badge',text:'<b>Adaeze</b> earned Tastemaker (demo)',ts:Date.now()-42*60000},
  {type:'buy',text:'<b>SoundDigga</b> backed OluwaSynth (demo)',ts:Date.now()-65*60000},
  {type:'milestone',text:'<b>Zuri Echo</b> demo listing sold out',ts:Date.now()-120*60000}
];
let lastSync=Date.now();

/* =========================================================
   HELPERS
========================================================= */
const relTime=ts=>{const s=Math.floor((Date.now()-ts)/1000);if(s<10)return'just now';if(s<60)return s+'s ago';const m=Math.floor(s/60);if(m<60)return m+'m ago';const h=Math.floor(m/60);return h+'h ago';};
const money=n=>'₦'+Math.round(n).toLocaleString();
function go(id){document.getElementById(id)?.scrollIntoView({behavior:'smooth',block:'start'});}

/* =========================================================
   FAN STRIP + XP
========================================================= */
function renderFanStrip(){
  const lvl=getLevel(fan.xp),next=getNext(fan.xp);
  document.getElementById('fanLevel').textContent='LVL '+lvl.level;
  document.getElementById('fanTitle').textContent=lvl.title;
  document.getElementById('fanXp').textContent=fan.xp.toLocaleString()+' XP';
  const fill=document.getElementById('fanXpFill');
  if(next){fill.style.width=Math.min(100,Math.max(0,(fan.xp-lvl.xp)/(next.xp-lvl.xp)*100))+'%';document.getElementById('fanNext').textContent=(next.xp-fan.xp)+' XP to '+next.title;}
  else{fill.style.width='100%';document.getElementById('fanNext').textContent='Max level';}
  document.getElementById('fanInstinct').textContent=fan.instinct.toFixed(1);
  document.getElementById('fanStreak').textContent=fan.streak;
  document.getElementById('badgeCount').textContent=badges.filter(b=>b.earned).length;
  const mini=document.getElementById('miniBadges');mini.innerHTML='';
  badges.filter(b=>b.earned).forEach(b=>{const s=document.createElement('span');s.className='mini-badge';s.innerHTML=icons[b.icon];s.title=b.name;mini.appendChild(s);});
}
function celebrate(){
  if(RM)return;
  for(let i=0;i<8;i++)setTimeout(()=>{
    const p=document.createElement('div');
    p.style.cssText=`position:fixed;width:4px;height:4px;background:#4ade80;border-radius:50%;pointer-events:none;z-index:10004;left:${innerWidth-60-Math.random()*200}px;top:${innerHeight-60}px;box-shadow:0 0 8px rgba(74,222,128,.8);transition:transform 1s cubic-bezier(.16,1,.3,1),opacity 1s;`;
    document.body.appendChild(p);
    requestAnimationFrame(()=>{p.style.transform=`translate(${Math.random()*160-80}px,${-60-Math.random()*120}px)`;p.style.opacity='0';});
    setTimeout(()=>p.remove(),1100);
  },i*40);
}
function addXP(amount,reason){
  const before=getLevel(fan.xp);fan.xp+=amount;const after=getLevel(fan.xp);
  renderFanStrip();toast('+'+amount+' XP — '+reason,'xp','xp');
  if(after.level>before.level)setTimeout(()=>{toast('Level up — you are now a '+after.title,'badge','star');celebrate();},450);
}
function doCheckIn(){
  if(fan.checkedIn){toast('Already checked in today — come back tomorrow','info','info');return;}
  fan.checkedIn=true;fan.streak++;renderFanStrip();
  const btn=document.getElementById('checkinBtn');btn.disabled=true;btn.textContent='Checked in ✓';
  addXP(5,'Daily check-in');
}
document.getElementById('checkinBtn').addEventListener('click',doCheckIn);

/* =========================================================
   BADGES + ACHIEVEMENT
========================================================= */
let activeBadge=null;
function renderBadges(){
  const grid=document.getElementById('badgesGrid');grid.innerHTML='';
  badges.forEach(b=>{
    const locked=!b.earned,el=document.createElement('button');
    el.type='button';el.className='badge-card'+(locked?' locked':'');
    let meta=b.desc,extra='';
    if(b.earned)extra=`<span class="badge-eta">Earned ${b.earned.date}</span>`;
    else if(b.progress!==undefined){extra=`<span class="badge-eta">${b.progress}/${b.target} ${b.id==='diamond-hands'?'days held':b.id==='tastemaker'?'artists':b.id==='connector'?'referrals':'verified'}</span><div class="badge-progress"><i></i></div>`;}
    el.innerHTML=`<span class="badge-icon">${icons[b.icon]}</span><span><span class="badge-name">${b.name}</span><span class="badge-meta">${meta}</span>${extra}</span>`;
    if(!b.earned&&b.progress!==undefined){const bar=el.querySelector('.badge-progress i');if(bar)bar.style.width=Math.min(100,b.progress/b.target*100)+'%';}
    if(b.earned)el.addEventListener('click',()=>openAchievement(b));
    else el.addEventListener('click',()=>toast(`${b.name} locked — ${b.target-b.progress} more to go`,'info','info'));
    grid.appendChild(el);
  });
}
function openAchievement(b){
  activeBadge=b;
  document.getElementById('acIcon').innerHTML=icons[b.icon];
  document.getElementById('acName').textContent=b.name;
  document.getElementById('acDesc').textContent=b.desc;
  document.getElementById('acArtist').textContent='Backed '+b.earned.artist+' (demo)';
  document.getElementById('acDate').textContent=b.earned.date.toUpperCase();
  openModal('achievementModal');
}
document.getElementById('acShare').addEventListener('click',async()=>{
  if(!activeBadge)return;
  const text=`I earned the “${activeBadge.name}” badge in the UG Market synthetic demo, a concept for tracking underground Nigerian artists. ugmarket.xyz`;
  try{
    if(navigator.share){await navigator.share({title:'UG Market achievement',text});toast('Achievement shared','xp','xp');}
    else{await navigator.clipboard.writeText(text);toast('Achievement link copied','xp','xp');}
  }catch(e){toast('Sharing cancelled','info','info');}
});

/* =========================================================
   LEADERBOARD
========================================================= */
function renderLeaderboard(period){
  const list=document.getElementById('lbList');list.innerHTML='';
  leaderboard[period].forEach((row,i)=>{
    const el=document.createElement('div');
    el.className='lb-row'+(row.you?' you':'');
    el.innerHTML=`<span class="lb-rank">${String(i+1).padStart(2,'0')}</span><span class="lb-avatar">${row.name.charAt(0)}</span><span class="lb-name">${row.you?'You':row.name}</span><span class="lb-score">${row.score.toFixed(1)}</span>`;
    list.appendChild(el);
  });
}
document.querySelectorAll('#lbTabs .lb-tab').forEach(tab=>{
  tab.addEventListener('click',()=>{
    document.querySelectorAll('#lbTabs .lb-tab').forEach(t=>t.classList.remove('active'));
    tab.classList.add('active');renderLeaderboard(tab.dataset.period);
  });
});

/* =========================================================
   CHART PLUMBING — loaded on demand
========================================================= */
let growthChart=null,fundingChart=null,radarChart=null,labelChart=null;
let currentRange='all',compareIds=[];
const growthColors=['#4ade80','#a7f3d0','#86efac','#34d399','#2dd4bf','#5eead4','#9ca3af','#d1fae5'];
const gridColor='rgba(255,255,255,0.05)',tickColor='#6b7280';
const baseScales={
  x:{type:'linear',grid:{color:gridColor,drawTicks:false},border:{color:'rgba(255,255,255,0.08)'},ticks:{color:tickColor,padding:8,maxTicksLimit:8,maxRotation:0}},
  y:{grid:{color:gridColor,drawTicks:false},border:{display:false},ticks:{color:tickColor,padding:8},beginAtZero:true}
};
const growthScales={
  x:baseScales.x,
  y:{type:'logarithmic',grid:{color:gridColor,drawTicks:false},border:{display:false},ticks:{color:tickColor,padding:8,maxTicksLimit:5,callback:v=>v>=1e6?(v/1e6)+'M':v>=1e3?(v/1e3)+'k':v}}
};
const tooltipStyle={
  backgroundColor:'#161616',borderColor:'rgba(255,255,255,0.12)',borderWidth:1,
  titleColor:'#ececec',bodyColor:'#9a9a9a',
  titleFont:{family:"'Inter', sans-serif",size:12,weight:'500'},
  bodyFont:{family:"'JetBrains Mono', monospace",size:11},
  padding:10,cornerRadius:6,displayColors:true,boxWidth:8,boxHeight:8
};
const dateLabel=d=>new Date(d+'T00:00:00').toLocaleDateString('en-GB',{day:'numeric',month:'short',year:'2-digit'});
const shortDate=ms=>new Date(ms).toLocaleDateString('en-GB',{day:'numeric',month:'short',year:'2-digit'});
const monthLabel=d=>new Date(d+'T00:00:00').toLocaleDateString('en-GB',{month:'short',year:'numeric'});
function niceCeil(v){
  const mag=Math.pow(10,Math.floor(Math.log10(v)));
  const n=v/mag,steps=[1,1.5,2,2.5,3,4,5,6,8,10];
  return (steps.find(s=>n<=s)||10)*mag;
}
function snapshotDates(){
  const all=[...new Set(demoRoster.flatMap(a=>a.history.map(h=>h[0])))].sort();
  if(currentRange==='all')return all;
  const days=currentRange==='30'?30:90;
  const anchor=new Date(all[all.length-1]+'T00:00:00').getTime();
  const cutoff=anchor-days*86400000;
  return all.filter(d=>new Date(d+'T00:00:00').getTime()>=cutoff);
}

function showChartFallback(){
  document.querySelectorAll('.chart-holder,.side-holder,.label-chart').forEach(holder=>{
    if(holder.querySelector('.chart-fallback'))return;
    const d=document.createElement('div');
    d.className='chart-fallback';
    d.textContent='Charts could not load. All other data is still available.';
    holder.appendChild(d);
  });
}

function initCharts(){
  if(!window.Chart){showChartFallback();return;}
  document.querySelectorAll('.chart-fallback').forEach(e=>e.remove());
  Chart.defaults.color='#6b7280';
  Chart.defaults.font.family="'JetBrains Mono', monospace";
  Chart.defaults.font.size=10;
  Chart.defaults.borderColor='rgba(255,255,255,0.06)';

  const crosshairPlugin={id:'crosshair',afterDraw(chart){
    const a=chart.tooltip?.getActiveElements?.();if(!a||!a.length)return;
    const x=a[0].element.x,{top,bottom}=chart.chartArea,ctx=chart.ctx;
    ctx.save();ctx.strokeStyle='rgba(255,255,255,0.14)';ctx.setLineDash([3,3]);
    ctx.beginPath();ctx.moveTo(x,top);ctx.lineTo(x,bottom);ctx.stroke();ctx.restore();
  }};
  Chart.register(crosshairPlugin);

  growthChart=new Chart(document.getElementById('growthChart'),{
    type:'line',
    data:{labels:[],datasets:[]},
    options:{
      responsive:true,maintainAspectRatio:false,
      interaction:{mode:'nearest',intersect:false,axis:'x'},
      animation:{duration:900,easing:'easeOutQuart'},
      plugins:{
        legend:{position:'top',align:'end',labels:{color:'#8a8a8a',boxWidth:12,boxHeight:2,padding:14,font:{size:10}}},
        tooltip:{...tooltipStyle,
          itemSort:(a,b)=>b.parsed.y-a.parsed.y,
          callbacks:{
            title:items=>items.length?shortDate(items[0].parsed.x)+' (synthetic demo)':'',
            label:c=>`${c.dataset.label}: ${c.parsed.y==null?'—':c.parsed.y.toLocaleString()}`
          }
        }
      },
      scales:growthScales
    }
  });

  const funded=artists.filter(hasDemoFunding);
  fundingChart=new Chart(document.getElementById('fundingChart'),{
    type:'bar',
    data:{labels:funded.map(a=>a.name),datasets:[{label:'Raised',data:funded.map(a=>a.raised),backgroundColor:'rgba(74,222,128,.55)',hoverBackgroundColor:'rgba(74,222,128,.85)',borderRadius:3,borderSkipped:false,barThickness:14}]},
    options:{responsive:true,maintainAspectRatio:false,indexAxis:'y',animation:{duration:1100,easing:'easeOutQuart'},
      plugins:{legend:{display:false},tooltip:tooltipStyle},
      scales:{x:{grid:{color:gridColor,drawTicks:false},border:{display:false},ticks:{color:tickColor,padding:6,callback:v=>'₦'+(v/1000)+'k'}},y:{grid:{display:false},border:{color:'rgba(255,255,255,.08)'},ticks:{color:'#9a9a9a',padding:8,font:{size:10}}}}
    }
  });

  buildRadar(0);
  applyGrowth();
  if(document.getElementById('labelModal').classList.contains('open'))renderLabel(labelActive);
}

function loadChartJS(){
  if(window.Chart){initCharts();return;}
  const s=document.createElement('script');
  s.src='/assets/chart.umd.min.js';
  s.async=true;
  s.onload=()=>{try{initCharts();}catch(e){console.error(e);showChartFallback();}};
  s.onerror=showChartFallback;
  document.head.appendChild(s);
  setTimeout(()=>{if(!window.Chart)showChartFallback();},6500);
}

function applyGrowth(){
  if(!growthChart)return;
  const shown=compareIds.length===2?demoRoster.filter(a=>compareIds.includes(a.id)):demoRoster;
  const dates=snapshotDates(),dateSet=new Set(dates);
  const datasets=shown.map(a=>{
    let pts=a.history
      .filter(h=>dateSet.has(h[0]))
      .map(h=>({x:Date.parse(h[0]+'T00:00:00'),y:h[1]}));
    if(compareIds.length===2&&pts.length){
      const first=pts[0].y;
      pts=pts.map(p=>({x:p.x,y:+(p.y/first*100).toFixed(1)}));
    }
    const color=growthColors[demoRoster.indexOf(a)];
    return {
      label:a.name+(compareIds.length===2?' (indexed)':''),
      _artistId:a.id,data:pts,
      borderColor:color,backgroundColor:'transparent',
      borderWidth:1.5,pointRadius:pts.length===1?3:1.5,pointHoverRadius:4,
      pointBackgroundColor:color,pointHoverBackgroundColor:color,
      pointBorderColor:'#090909',pointHoverBorderColor:'#090909',pointHoverBorderWidth:2,
      spanGaps:true,tension:.25
    };
  });
  const xs=datasets.flatMap(d=>d.data.map(p=>p.x));
  const minRaw=Math.min(...xs),maxRaw=Math.max(...xs);
  const pad=Math.max(86400000,(maxRaw-minRaw)*.03);
  growthChart.data.labels=[];
  growthChart.data.datasets=datasets;
  growthChart.options.scales.x.min=minRaw-pad;
  growthChart.options.scales.x.max=maxRaw+pad;
  growthChart.options.scales.x.ticks.callback=shortDate;
  growthChart.update();
  updateCompareDisabled();
}
document.querySelectorAll('.range-btn').forEach(btn=>{
  btn.addEventListener('click',()=>{
    document.querySelectorAll('.range-btn').forEach(b=>b.classList.remove('active'));
    btn.classList.add('active');currentRange=btn.dataset.range;applyGrowth();
  });
});

const compareItems=document.getElementById('compareItems');
demoRoster.forEach(a=>{
  const l=document.createElement('label');l.className='compare-item';
  l.innerHTML=`<input type="checkbox" class="compare-check" value="${a.id}"> ${esc(a.name)}`;
  compareItems.appendChild(l);
});
function updateCompareDisabled(){
  const checks=[...compareItems.querySelectorAll('.compare-check')];
  const count=checks.filter(c=>c.checked).length;
  checks.forEach(c=>{
    c.disabled=count===2&&!c.checked;
    c.closest('.compare-item').classList.toggle('disabled',c.disabled);
  });
}
compareItems.addEventListener('change',e=>{
  if(!e.target.classList.contains('compare-check'))return;
  const checks=[...compareItems.querySelectorAll('.compare-check:checked')];
  if(checks.length>2){e.target.checked=false;toast('Select only two artists to compare','info','info');return;}
  compareIds=checks.map(c=>+c.value);applyGrowth();
});
document.getElementById('compareClear').addEventListener('click',()=>{
  compareItems.querySelectorAll('.compare-check').forEach(c=>c.checked=false);
  compareIds=[];applyGrowth();
});
function toggleComparePanel(){
  const p=document.getElementById('comparePanel'),b=document.getElementById('compareBtn');
  const hidden=p.classList.toggle('hidden');
  b.classList.toggle('active',!hidden);
  if(hidden){compareItems.querySelectorAll('.compare-check').forEach(c=>c.checked=false);compareIds=[];applyGrowth();}
}
document.getElementById('compareBtn').addEventListener('click',toggleComparePanel);
document.getElementById('exportBtn').addEventListener('click',()=>{
  if(!growthChart){toast('Charts unavailable — reload and try again','info','info');return;}
  const link=document.createElement('a');
  link.download='ugmarket-synthetic-growth.png';link.href=growthChart.toBase64Image();link.click();
  toast('Chart exported as PNG','xp','xp');
});

const radarLabels=['Reach','Followers','Engagement','Breakout','Momentum'];
function buildRadar(i){
  if(!window.Chart)return;
  const a=demoRoster[i];if(radarChart)radarChart.destroy();
  radarChart=new Chart(document.getElementById('radarChart'),{
    type:'radar',
    data:{labels:radarLabels,datasets:[{label:a.name,data:a.metrics,fill:true,backgroundColor:'rgba(74,222,128,.08)',borderColor:'#4ade80',borderWidth:1.5,pointBackgroundColor:'#4ade80',pointBorderColor:'#090909',pointBorderWidth:1,pointRadius:3,pointHoverRadius:5}]},
    options:{responsive:true,maintainAspectRatio:false,animation:{duration:650,easing:'easeOutQuart'},
      plugins:{legend:{display:false},tooltip:tooltipStyle},
      scales:{r:{min:0,max:100,angleLines:{color:'rgba(255,255,255,.06)'},grid:{color:'rgba(255,255,255,.06)'},pointLabels:{color:'#8a8a8a',font:{family:"'JetBrains Mono', monospace",size:9}},ticks:{display:false}}}
    }
  });
}
const pillsWrap=document.getElementById('artistPills');
demoRoster.forEach((a,i)=>{
  const b=document.createElement('button');b.className='pill'+(i===0?' active':'');b.textContent=a.name.toUpperCase();
  b.addEventListener('click',()=>{document.querySelectorAll('#artistPills .pill').forEach(p=>p.classList.remove('active'));b.classList.add('active');buildRadar(i);});
  pillsWrap.appendChild(b);
});

/* =========================================================
   FEED
========================================================= */
function renderFeed(){
  const list=document.getElementById('feedList');
  list.innerHTML=feed.map(f=>{
    const icon=f.type==='badge'?icons.star:f.type==='milestone'?icons.trend:icons.bolt;
    return `<div class="feed-item"><span class="feed-icon ${f.type}">${icon}</span><span class="feed-text">${f.text}</span><span class="feed-time" data-ts="${f.ts}">${relTime(f.ts)}</span></div>`;
  }).join('');
}
function updateFeedTimes(){document.querySelectorAll('.feed-time').forEach(el=>{el.textContent=relTime(+el.dataset.ts);});}
function addFeed(type,text){
  feed.unshift({type,text,ts:Date.now()});
  if(feed.length>7)feed.pop();
  renderFeed();
}

/* =========================================================
   PORTFOLIO + WATCHLIST
========================================================= */
function drawSpark(canvas,pts,color){
  const cx=canvas.getContext('2d'),w=canvas.width,h=canvas.height,pad=2;
  if(!pts.length)return;
  if(pts.length===1){
    cx.fillStyle=color;cx.beginPath();cx.arc(w/2,h/2,2,0,Math.PI*2);cx.fill();return;
  }
  const min=Math.min(...pts),max=Math.max(...pts);
  cx.strokeStyle=color;cx.lineWidth=1.25;cx.lineJoin='round';cx.beginPath();
  pts.forEach((v,i)=>{const x=pad+(i/(pts.length-1))*(w-pad*2);const y=h-pad-((v-min)/(max-min||1))*(h-pad*2);i?cx.lineTo(x,y):cx.moveTo(x,y);});
  cx.stroke();
}
function renderPF(tab){
  currentPFTab=tab;
  document.querySelectorAll('#pfTabs .pf-tab').forEach(t=>t.classList.toggle('active',t.dataset.tab===tab));
  const body=document.getElementById('pfBody');
  if(tab==='holdings'){
    if(!holdings.length){body.innerHTML='<div class="pf-empty">No holdings yet. Back an artist to start your portfolio.</div>';return;}
    body.innerHTML=holdings.map(h=>{
      const a=artists.find(x=>x.id===h.artistId);
      if(!a)return '';
      const value=h.shares*h.entry*(1+h.delta/100);
      return `<div class="pf-row"><span class="pf-avatar">${esc(initials(a.name))}</span><span class="pf-main"><span class="pf-name">${esc(a.name)}</span><span class="pf-meta">${h.shares} shares · ${h.date} · synthetic demo</span></span><canvas class="pf-spark" width="56" height="20" data-id="${a.id}"></canvas><span class="pf-val"><span class="pf-amount">${money(value)}</span><span class="pf-delta">+${h.delta}%</span></span></div>`;
    }).join('');
    body.querySelectorAll('.pf-spark').forEach(c=>drawSpark(c,artists.find(a=>a.id===+c.dataset.id).trend,'#4ade80'));
  }else{
    if(!watchlist.length){body.innerHTML='<div class="pf-empty">Watchlist empty. Tap the star beside any artist in the index.</div>';return;}
    body.innerHTML=watchlist.map(id=>{
      const a=artists.find(x=>x.id===id);
      if(!a)return '';
      return `<div class="pf-row"><span class="pf-avatar">${esc(initials(a.name))}</span><span class="pf-main"><span class="pf-name">${esc(a.name)}</span><span class="pf-meta">${esc(a.location)} · ${a.listeners.toLocaleString()} listeners · ${a.selfReported?'self-reported':'synthetic demo'}</span></span><button class="icon-btn unwatch" data-id="${a.id}" title="Remove from watchlist">★</button></div>`;
    }).join('');
    body.querySelectorAll('.unwatch').forEach(b=>b.addEventListener('click',()=>toggleWatch(+b.dataset.id)));
  }
}
document.querySelectorAll('#pfTabs .pf-tab').forEach(t=>t.addEventListener('click',()=>renderPF(t.dataset.tab)));

function toggleWatch(id){
  const a=artists.find(x=>x.id===id);
  if(watchlist.includes(id)){watchlist=watchlist.filter(x=>x!==id);toast('Removed '+a.name+' from watchlist','info','info');}
  else{watchlist.push(id);toast('Watching '+a.name+(a.selfReported?' — self-reported via backend intake':' — synthetic demo data'),'xp','xp');}
  renderTable();renderPF(currentPFTab);
}

/* =========================================================
   TABLE
========================================================= */
function renderTable(){
  const tbody=document.getElementById('artistTable');tbody.innerHTML='';
  artists.forEach(a=>{
    const left=a.sharesTotal-a.sharesSold;
    const tr=document.createElement('tr');
    const status=a.selfReported?'status self-reported':a.status==='Sold out'?'status sold':'status';
    const srcLink=!a.synthetic&&a.spotifyUrl?`<a class="t-src" href="${esc(a.spotifyUrl)}" target="_blank" rel="noopener" title="Spotify artist link">↗</a>`:'';
    const flag=a.selfReported?'<span class="sr-flag">self-reported</span>':'<span class="syn-flag">synthetic demo</span>';
    const listenersTitle=a.selfReported?'Self-reported monthly listeners · not independently verified':'Synthetic demo monthly listeners · fictional placeholder data';
    const funding=hasDemoFunding(a);
    const fundingCell=funding?`<td class="num" title="Simulated demo value">₦${a.raised.toLocaleString()}</td><td class="num" title="Simulated demo value">${left}</td>`:'<td class="num muted" title="No funding data — funding is simulated for the seeded synthetic demo roster only">—</td><td class="num muted" title="No funding data — funding is simulated for the seeded synthetic demo roster only">—</td>';
    tr.innerHTML=`
      <td><span class="artist-cell">
        <button class="icon-btn star-btn ${watchlist.includes(a.id)?'active':''}" data-id="${a.id}" title="Watch artist">★</button>
        <span class="t-avatar t-initial" aria-hidden="true">${esc(initials(a.name))}</span>
        <span><span class="t-name-row"><span class="t-artist">${esc(a.name)}</span>${srcLink}</span><span class="t-genre">${esc(a.genre)}${flag}</span></span>
        <button class="icon-btn ai-btn" data-id="${a.id}" title="AI analyst read">✦</button>
      </span></td>
      <td>${esc(a.location)}</td>
      <td class="num" data-field="listeners" title="${listenersTitle}">${a.listeners.toLocaleString()}</td>
      ${fundingCell}
      <td><canvas class="spark" width="56" height="18"></canvas></td>
      <td><span class="${status}">${a.selfReported?'Self-reported':a.status}</span></td>`;
    tbody.appendChild(tr);
    drawSpark(tr.querySelector('.spark'),a.trend,a.status==='Sold out'&&!a.selfReported?'#4b5563':'#4ade80');
  });
}
document.getElementById('artistTable').addEventListener('click',e=>{
  const star=e.target.closest('.star-btn');if(star){toggleWatch(+star.dataset.id);return;}
  const ai=e.target.closest('.ai-btn');if(ai){openAI(+ai.dataset.id);}
});

/* =========================================================
   MODALS BASE
========================================================= */
function openModal(id){document.getElementById(id).classList.add('open');}
function closeModal(id){document.getElementById(id).classList.remove('open');}
document.querySelectorAll('[data-close]').forEach(b=>b.addEventListener('click',()=>closeModal(b.dataset.close)));
document.querySelectorAll('.modal-backdrop').forEach(m=>m.addEventListener('click',e=>{if(e.target===m)m.classList.remove('open');}));

/* =========================================================
   PROFILE
========================================================= */
function openProfile(){
  const lvl=getLevel(fan.xp);
  document.getElementById('profLevel').textContent=lvl.level;
  document.getElementById('profInstinct').textContent=fan.instinct.toFixed(1);
  document.getElementById('profBadges').textContent=badges.filter(b=>b.earned).length;
  const row=document.getElementById('profBadgeRow');row.innerHTML='';
  badges.forEach(b=>{const s=document.createElement('span');s.className='prof-badge'+(b.earned?'':' locked');s.innerHTML=icons[b.icon];s.title=b.name;row.appendChild(s);});
  document.getElementById('qrImg').src='https://api.qrserver.com/v1/create-qr-code/?size=120x120&bgcolor=0f0f0f&color=4ade80&data='+encodeURIComponent('https://ugmarket.xyz/r/chioma');
  openModal('profileModal');
}
document.getElementById('openProfileBtn').addEventListener('click',openProfile);
document.getElementById('mProfile').addEventListener('click',openProfile);
document.getElementById('copyRefBtn').addEventListener('click',async()=>{
  try{await navigator.clipboard.writeText('https://ugmarket.xyz/r/chioma');toast('Referral link copied','xp','xp');}
  catch(e){toast('Copy failed','info','info');}
});
document.getElementById('profileShare').addEventListener('click',async()=>{
  const text='Follow my UG Market demo profile — @chioma, Instinct 78.4. ugmarket.xyz/r/chioma';
  try{
    if(navigator.share){await navigator.share({title:'UG Market profile',text});toast('Profile shared','xp','xp');}
    else{await navigator.clipboard.writeText(text);toast('Profile link copied','xp','xp');}
  }catch(e){toast('Sharing cancelled','info','info');}
});

/* =========================================================
   LABEL VIEW
========================================================= */
let labelActive=0;
function openLabelView(){
  const wrap=document.getElementById('labelPills');
  if(!wrap.children.length){
    demoRoster.forEach((a,i)=>{
      const b=document.createElement('button');b.className='pill'+(i===0?' active':'');b.textContent=a.name.toUpperCase();
      b.addEventListener('click',()=>{wrap.querySelectorAll('.pill').forEach(p=>p.classList.remove('active'));b.classList.add('active');renderLabel(i);});
      wrap.appendChild(b);
    });
  }
  openModal('labelModal');
  renderLabel(labelActive);
}
function renderLabel(i){
  labelActive=i;
  const a=demoRoster[i];
  document.getElementById('labelName').textContent=a.name;
  document.getElementById('labelGenre').textContent=a.genre+' · '+a.location;
  document.getElementById('labelImg').textContent=initials(a.name);
  document.getElementById('labelSource').textContent='SYNTHETIC DEMO PROFILE · PLACEHOLDER ID '+a.spotifyId+' · NOT REAL STREAMING DATA';
  const first=a.history[0],last=a.history[a.history.length-1];
  const growthPct=first[1]>0?((last[1]-first[1])/first[1]*100):null;
  const growthTxt=a.history.length<2?'—':(growthPct>=1000?Math.round(last[1]/first[1])+'×':(growthPct>=0?'+':'')+growthPct.toFixed(1)+'%');
  const growthLabel=a.history.length<2?'Single synthetic demo point':`Since ${monthLabel(first[0])} (synthetic demo)`;
  const streams=a.topStreams>=1e6?(a.topStreams/1e6).toFixed(1)+'M':a.topStreams.toLocaleString();
  document.getElementById('labelStats').innerHTML=`
    <div class="label-stat"><div class="label-stat-label">Monthly listeners</div><div class="label-stat-val">${a.listeners.toLocaleString()}</div></div>
    <div class="label-stat"><div class="label-stat-label">Followers</div><div class="label-stat-val">${a.followers.toLocaleString()}</div></div>
    <div class="label-stat"><div class="label-stat-label">Growth (demo)</div><div class="label-stat-val green" title="${esc(growthLabel)}">${growthTxt}</div></div>
    <div class="label-stat"><div class="label-stat-label">Top track streams</div><div class="label-stat-val">${streams}</div></div>`;
  document.getElementById('labelTrack').innerHTML=`Synthetic demo top track: <b>${esc(a.topTrack)}</b> · ${a.topStreams.toLocaleString()} simulated streams · fictional catalog`;
  document.getElementById('labelMilestones').innerHTML=a.milestones.map(m=>`<div class="label-ms"><span><b>${esc(m.label)}</b> — ${esc(m.date)}</span><span>${esc(m.delta)}</span></div>`).join('');
  if(!window.Chart)return;
  if(labelChart)labelChart.destroy();
  const pts=a.history.map(h=>({x:Date.parse(h[0]+'T00:00:00'),y:h[1]}));
  const pad=Math.max(86400000,(pts[pts.length-1].x-pts[0].x)*.04);
  labelChart=new Chart(document.getElementById('labelChart'),{
    type:'line',
    data:{labels:[],datasets:[{data:pts,borderColor:'#4ade80',backgroundColor:'rgba(74,222,128,.06)',borderWidth:1.5,pointRadius:pts.length===1?3:2,pointBackgroundColor:'#4ade80',pointBorderColor:'#090909',pointBorderWidth:1,fill:true,tension:.25,spanGaps:true}]},
    options:{responsive:true,maintainAspectRatio:false,animation:false,
      plugins:{legend:{display:false},tooltip:{...tooltipStyle,callbacks:{title:items=>items.length?shortDate(items[0].parsed.x)+' (synthetic demo)':'',label:c=>c.parsed.y.toLocaleString()+' synthetic listeners'}}},
      scales:{
        x:{...baseScales.x,min:pts[0].x-pad,max:pts[pts.length-1].x+pad,ticks:{...baseScales.x.ticks,callback:shortDate}},
        y:{...baseScales.y,suggestedMax:niceCeil(Math.max(...a.history.map(h=>h[1]))),ticks:{...baseScales.y.ticks,maxTicksLimit:5,callback:v=>v>=1e6?(v/1e6)+'M':v>=1e3?(v/1e3)+'k':v}}
      }}
  });
}
document.getElementById('openLabelView').addEventListener('click',openLabelView);

/* =========================================================
   AI SUMMARY (SYNTHETIC DEMO READS)
========================================================= */
const aiText={
  1:'<b>KolaVibe</b> is a <b>fictional synthetic demo profile</b> representing the largest audience in this placeholder index at 412,800 monthly listeners, up <b>+390.3%</b> from a simulated 84,200 baseline in Sep 2025. Fictional track <b>“Third Mainland Echo”</b> carries 3.42M simulated streams, with 38,400 synthetic followers (9.3 per 100 listeners). All metrics and funding figures here are synthetic demo values.',
  2:'<b>Zuri Echo</b> is a <b>fictional synthetic demo profile</b> modelling the highest growth multiple in this index: 358,400 monthly listeners versus a 2,400 synthetic baseline in Jan 2025 (<b>149×</b>). Based in Abuja with an Alté / Synth-R&amp;B tag, the profile carries the highest synthetic follower count (61,200; 17.1 per 100 listeners) and simulated breakout track <b>“Harmattan Static”</b>. All figures are synthetic demo data.',
  3:'<b>OluwaSynth</b> is a <b>fictional synthetic demo profile</b> illustrating Lagos Afro-electronic / Cyber-phunk discovery at 294,600 monthly listeners and 29,800 followers. The five-point synthetic curve rises <b>25×</b> from 11,800 in May 2025, anchored by fictional single <b>“Ikeja Circuit”</b> (2.76M simulated streams). All metrics shown are synthetic demo placeholders.',
  4:'<b>Teniola Dusk</b> is a <b>fictional synthetic demo profile</b> set in Ibadan’s Alté / Soul-rap lane with 226,100 monthly listeners and 24,900 followers (11.0 per 100 listeners). Across four synthetic data points since Apr 2025, reach grows <b>36×</b> alongside fictional track <b>“Bodija Rain”</b>. All numbers are synthetic demo data, not live streaming telemetry.',
  5:'<b>Boma Static</b> is a <b>fictional synthetic demo profile</b> from Port Harcourt (Street-hop / Afro-grime) with 189,500 monthly listeners and 15,200 followers. Only a <b>single synthetic point</b> exists, demonstrating how UG Market suppresses growth and momentum scores until comparable snapshots are logged. All metrics are synthetic placeholders.',
  6:'<b>Nadia Alté</b> is a <b>fictional synthetic demo profile</b> in Benin City blending Alté and indie Afro-pop at 148,200 monthly listeners and 21,400 followers (14.4 per 100 listeners). The four-point synthetic curve rises <b>+901.4%</b> from Aug 2025 behind fictional EP <b>“Bronze Hour”</b>. All figures are synthetic demo data.',
  7:'<b>Seyi Drift</b> is a <b>fictional synthetic demo profile</b> representing Enugu’s Amapiano-trap and street-hop scene at 112,400 monthly listeners and 11,800 followers. The simulated trajectory climbs <b>+504.3%</b> since Nov 2025 behind fictional club track <b>“Coal City Nightline”</b>. All figures are synthetic demo placeholders.',
  8:'<b>Dami Pulse</b> is a <b>fictional synthetic demo profile</b> modelling an early-stage Abeokuta experimental rap act under 100K reach (43,400 monthly listeners, 7,900 followers). At <b>18.2 followers per 100 listeners</b> and +27.3% over recent synthetic points behind <b>“Olumo Tape 04”</b>, this illustrates high-engagement early discovery in the demo UI.'
};
function liveAiText(a){
  return `<b>${esc(a.name)}</b> was approved through the UG Market intake review queue. The listed monthly listeners (<b>${a.listeners.toLocaleString()}</b>) are <b>self-reported</b> and not yet independently verified. Only one snapshot exists, so there is no growth or momentum reading yet. Funding is not simulated for intake artists.`;
}
function openAI(id){
  const a=artists.find(x=>x.id===id);
  document.getElementById('aiTitle').textContent=a.name;
  document.getElementById('aiSub').textContent=a.genre+' · '+a.location+' · '+(a.selfReported?'self-reported via backend intake':'synthetic demo data');
  document.getElementById('aiBody').innerHTML=aiText[id]||liveAiText(a);
  document.getElementById('aiMetrics').innerHTML=`
    <div class="ai-metric"><div class="ai-metric-label">${a.selfReported?'Listeners (self-reported)':'Listeners (demo)'}</div><div class="ai-metric-val">${a.listeners.toLocaleString()}</div></div>
    <div class="ai-metric"><div class="ai-metric-label">${a.selfReported?'Followers':'Followers (demo)'}</div><div class="ai-metric-val">${a.followers.toLocaleString()}</div></div>
    <div class="ai-metric"><div class="ai-metric-label">${a.selfReported?'Momentum':'Momentum (demo)'}</div><div class="ai-metric-val">${a.selfReported?'—':a.metrics[4]+'/100'}</div></div>`;
  openModal('aiModal');
}

/* =========================================================
   SHORTCUTS
========================================================= */
function openShortcuts(){openModal('shortcutsModal');}

/* =========================================================
   COMMAND PALETTE
========================================================= */
let cmdItems=[],cmdActive=0;
function getCommands(){
  const base=[
    {group:'Navigate',label:'Go to homebase',action:()=>go('homebase')},
    {group:'Navigate',label:'Go to growth comparison',action:()=>go('growth')},
    {group:'Navigate',label:'Go to live market',action:()=>go('market')},
    {group:'Navigate',label:'Go to fan rewards',action:()=>go('rewards')},
    {group:'Navigate',label:'Go to artist index',action:()=>go('index')},
    {group:'Actions',label:'Check in (+5 XP)',hint:'C',action:doCheckIn},
    {group:'Actions',label:'Open public profile',hint:'P',action:openProfile},
    {group:'Actions',label:'Open label view',hint:'L',action:openLabelView},
    {group:'Actions',label:'Toggle compare mode',action:toggleComparePanel},
    {group:'Actions',label:'Export growth chart',action:()=>document.getElementById('exportBtn').click()},
    {group:'Actions',label:'Keyboard shortcuts',hint:'?',action:openShortcuts}
  ];
  artists.forEach(a=>base.push({group:'Artists',label:`${a.name} — ${a.location}`,hint:'AI read',action:()=>openAI(a.id)}));
  return base;
}
function renderCmdk(){
  const input=document.getElementById('cmdkInput');
  const q=input.value.trim().toLowerCase();
  let cmds=getCommands();
  if(q.includes('fast')||q.includes('grow'))cmds=[{group:'Answer',label:'Highest synthetic growth — Zuri Echo (149× in demo curve)',action:()=>openAI(2)},...cmds];
  if(q.includes('big')||q.includes('large'))cmds=[{group:'Answer',label:'Largest synthetic audience — KolaVibe (412,800 demo listeners)',action:()=>openAI(1)},...cmds];
  const filtered=q?cmds.filter(c=>c.label.toLowerCase().includes(q)):cmds;
  cmdItems=filtered.slice(0,40);
  if(cmdActive>=cmdItems.length)cmdActive=Math.max(0,cmdItems.length-1);
  const list=document.getElementById('cmdkList');
  if(!cmdItems.length){list.innerHTML='<div class="cmdk-empty">No results. Try “growth”, “profile”, or a demo artist name.</div>';return;}
  let html='',last='';
  cmdItems.forEach((c,i)=>{
    if(c.group!==last){html+=`<div class="cmdk-group">${c.group}</div>`;last=c.group;}
    html+=`<div class="cmdk-item${i===cmdActive?' active':''}" data-i="${i}"><span>${esc(c.label)}</span><span class="cmdk-hint">${c.hint||''}</span></div>`;
  });
  list.innerHTML=html;
  list.querySelectorAll('.cmdk-item').forEach(el=>{
    el.addEventListener('mouseenter',()=>{cmdActive=+el.dataset.i;highlightCmd();});
    el.addEventListener('click',()=>{const c=cmdItems[+el.dataset.i];closeCmdk();c.action();});
  });
}
function highlightCmd(){document.querySelectorAll('.cmdk-item').forEach((el,i)=>el.classList.toggle('active',i===cmdActive));}
function openCmdk(){document.getElementById('cmdk').classList.add('open');const i=document.getElementById('cmdkInput');i.value='';cmdActive=0;renderCmdk();setTimeout(()=>i.focus(),30);}
function closeCmdk(){document.getElementById('cmdk').classList.remove('open');}
function toggleCmdk(){document.getElementById('cmdk').classList.contains('open')?closeCmdk():openCmdk();}
document.getElementById('cmdk').addEventListener('click',e=>{if(e.target.id==='cmdk')closeCmdk();});
document.getElementById('cmdkInput').addEventListener('input',()=>{cmdActive=0;renderCmdk();});
document.getElementById('cmdkInput').addEventListener('keydown',e=>{
  if(e.key==='ArrowDown'){e.preventDefault();cmdActive=Math.min(cmdItems.length-1,cmdActive+1);highlightCmd();}
  else if(e.key==='ArrowUp'){e.preventDefault();cmdActive=Math.max(0,cmdActive-1);highlightCmd();}
  else if(e.key==='Enter'){e.preventDefault();const c=cmdItems[cmdActive];if(c){closeCmdk();c.action();}}
  else if(e.key==='Escape')closeCmdk();
});
document.getElementById('searchBtn').addEventListener('click',openCmdk);

/* =========================================================
   KEYBOARD
========================================================= */
document.addEventListener('keydown',e=>{
  const typing=/input|textarea/i.test(document.activeElement.tagName);
  if((e.metaKey||e.ctrlKey)&&e.key.toLowerCase()==='k'){e.preventDefault();toggleCmdk();return;}
  if(e.key==='Escape'){document.querySelectorAll('.modal-backdrop.open').forEach(m=>m.classList.remove('open'));closeCmdk();return;}
  if(typing)return;
  if(e.key==='/'){e.preventDefault();openCmdk();}
  else if(e.key==='?'){openShortcuts();}
  else if(e.key.toLowerCase()==='c'){doCheckIn();}
  else if(e.key.toLowerCase()==='p'){openProfile();}
  else if(e.key.toLowerCase()==='l'){openLabelView();}
});

/* =========================================================
   MOBILE NAV
========================================================= */
document.querySelectorAll('[data-goto]').forEach(b=>b.addEventListener('click',()=>go(b.dataset.goto)));

/* =========================================================
   CLOCKS + LIVE TICK
========================================================= */
function clock(){
  document.getElementById('syncClock').textContent='synthetic demo — 0 verified';
  const asof=document.getElementById('asofAgo');
  if(asof)asof.textContent=relTime(lastSync);
  updateFeedTimes();
}
clock();setInterval(clock,1000);

setInterval(()=>{
  lastSync=Date.now();
  if(Math.random()<.35){
    const u=['Tobi_00','Adaeze','SoundDigga','PH_Listener','LagosFan'][Math.floor(Math.random()*5)];
    const funded=artists.filter(hasDemoFunding);const b=funded[Math.floor(Math.random()*funded.length)];
    addFeed('buy',`<b>${esc(u)}</b> backed ${esc(b.name)} (demo)`);
  }
},9000);

/* =========================================================
   COUNTERS
========================================================= */
function animateCounter(el){
  const target=+el.dataset.target,duration=1400,start=performance.now();
  (function frame(now){
    const p=Math.min((now-start)/duration,1),e=1-Math.pow(1-p,3);
    el.textContent=Math.floor(target*e).toLocaleString();
    if(p<1)requestAnimationFrame(frame);else el.textContent=target.toLocaleString();
  })(start);
}
const co=new IntersectionObserver(es=>{es.forEach(en=>{if(en.isIntersecting){animateCounter(en.target);co.unobserve(en.target);}});},{threshold:.5});
document.querySelectorAll('.counter').forEach(c=>co.observe(c));

/* =========================================================
   TICKERS
========================================================= */
const tt=document.getElementById('tickerTrack');tt.innerHTML+=tt.innerHTML;
const nt=document.getElementById('newsTrack');if(nt)nt.innerHTML+=nt.innerHTML;

/* =========================================================
   INIT
========================================================= */
renderFanStrip();
renderBadges();
renderLeaderboard('weekly');
renderFeed();
renderPF('holdings');
renderTable();
setTimeout(loadChartJS,300);

})();
