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
function esc(v){return String(v??'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));}
function safeImageUrl(u){return (typeof u==='string'&&/^https:\/\/i\.scdn\.co\//.test(u))?u:'';}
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
const artists=[
  {id:1,name:'scottyolorin',location:'Nigeria',genre:'Hip-hop · Street-hop',listeners:810577,followers:64188,topTrack:'GLACIER GIRL',topStreams:8716528,raised:136000,sharesTotal:1000,sharesSold:680,metrics:[100,34,33,28,19],status:'Active',price:200,
   history:[['2025-12-04',222400],['2026-10-11',662600],['2026-12-03',810577]],
   milestones:[{label:'Debut mixtape “OLORIN PACK”',date:'Mar 2026',delta:'The FADER'},{label:'“GLACIER GIRL” becomes the scene’s definitive 2026 song',date:'2026',delta:'The FADER'},{label:'Crossed 800,000 monthly listeners',date:'Dec 2026',delta:'Spotify snapshot'}],
   spotifyId:'3CyKLwlqtYmQxNt4cWflKx',image:'https://i.scdn.co/image/ab6761610000e5ebd2f15ec28e3f9abe7933da50',spotifyUrl:'https://open.spotify.com/artist/3CyKLwlqtYmQxNt4cWflKx'},
  {id:2,name:'Egertton',location:'Benin City',genre:'Afrobeats · Punk-rap',listeners:345955,followers:20608,topTrack:'MOLADE',topStreams:2089913,raised:63000,sharesTotal:900,sharesSold:420,metrics:[43,11,25,7,0],status:'Active',price:150,
   history:[['2026-12-03',345955]],
   milestones:[{label:'Debut project “KARNAGE”',date:'2025',delta:'The FADER'},{label:'Co-sign from Alté icon Cruel Santino',date:'2025',delta:'The FADER'},{label:'Self-titled mixtape “EGERTTON”',date:'2026',delta:'The FADER'}],
   spotifyId:'4Hz1UttsadDCW4xA41XKoV',image:'https://i.scdn.co/image/ab6761610000e5eb18bde92e1943afe5484189cf',spotifyUrl:'https://open.spotify.com/artist/4Hz1UttsadDCW4xA41XKoV'},
  {id:3,name:'Monochrome',location:'Abuja',genre:'Afrobeat · Trap · Amapiano',listeners:471524,followers:44658,topTrack:'HOW FAR',topStreams:31289273,raised:122000,sharesTotal:1000,sharesSold:610,metrics:[58,24,39,100,94],status:'Active',price:200,
   history:[['2025-01-27',887],['2026-12-03',471524]],
   milestones:[{label:'“We 2 Fly” with S1orDie',date:'2026',delta:'The FADER'},{label:'“HOW FAR” with NO11 becomes an Abuja anthem',date:'2026',delta:'The FADER'},{label:'Crossed 400,000 monthly listeners',date:'Dec 2026',delta:'Spotify snapshot'}],
   spotifyId:'5CuyARGesDksvuWHiMQdX2',image:'https://i.scdn.co/image/ab6761610000e5ebcd63dc0c333b36d062bb6cd4',spotifyUrl:'https://open.spotify.com/artist/5CuyARGesDksvuWHiMQdX2'},
  {id:4,name:'Kobilou',location:'Lagos',genre:'Afrobeats · Afro-fusion',listeners:473899,followers:53680,topTrack:'GLACIER GIRL',topStreams:8716528,raised:81000,sharesTotal:900,sharesSold:540,metrics:[58,29,47,28,83],status:'Active',price:150,
   history:[['2024-06-25',1900],['2026-02-22',171600],['2026-07-01',244100],['2026-12-03',473899]],
   milestones:[{label:'“Kobilou Kilobizzy” EP with Mavo',date:'2024',delta:'The FADER'},{label:'Debut solo project “Pretty Girls Love Lou”',date:'2025',delta:'The FADER'},{label:'Verse on “GLACIER GIRL”',date:'2026',delta:'The FADER'}],
   spotifyId:'2DL38TZNK8x8hxvnxNkQB5',image:'https://i.scdn.co/image/ab6761610000e5eba5cc4e33e731174780247105',spotifyUrl:'https://open.spotify.com/artist/2DL38TZNK8x8hxvnxNkQB5'},
  {id:5,name:'Luwa.Mp4',location:'Ibadan',genre:'Cyber-Phunk · Hip-hop',listeners:54413,followers:9087,topTrack:'CYK BADDIE',topStreams:1344409,raised:26000,sharesTotal:1200,sharesSold:260,metrics:[7,5,69,4,2],status:'Active',price:100,
   history:[['2026-11-05',47435],['2026-11-20',50231],['2026-12-03',54413]],
   milestones:[{label:'Debut album “punkstA*”',date:'2025',delta:'The FADER'},{label:'“PS Specimen” project',date:'2026',delta:'The FADER'},{label:'“YoungRiot!” EP',date:'2026',delta:'Spotify'}],
   spotifyId:'6CS6NjMmo93ligNiiZ97LZ',image:'https://i.scdn.co/image/ab6761610000e5eb0d66bf6883bb4b0cb1e70647',spotifyUrl:'https://open.spotify.com/artist/6CS6NjMmo93ligNiiZ97LZ'},
  {id:6,name:'Zaylevelten',location:'Nigeria',genre:'Hip-hop · Street rap',listeners:778497,followers:187478,topTrack:'Wuse Tu',topStreams:17634781,raised:200000,sharesTotal:800,sharesSold:800,metrics:[96,100,100,56,100],status:'Sold out',price:250,
   history:[['2024-06-29',1000],['2025-10-02',68900],['2025-11-15',179900],['2025-12-04',441000],['2026-02-16',725200],['2026-07-29',674700],['2026-10-03',716100],['2026-11-26',737700],['2026-12-02',769900],['2026-12-03',778497]],
   milestones:[{label:'Breakthrough mixtape “Guide Pass”',date:'2025',delta:'The FADER'},{label:'Crossed 700,000 monthly listeners',date:'Feb 2026',delta:'Wayback snapshot'},{label:'“Guap Up” album',date:'2026',delta:'Spotify'}],
   spotifyId:'6eEW31SqGa8zKe3ibfTCdH',image:'https://i.scdn.co/image/ab6761610000e5eb8cb6f41a7b13a707841505ba',spotifyUrl:'https://open.spotify.com/artist/6eEW31SqGa8zKe3ibfTCdH'},
  {id:7,name:'DaveTheOracle',location:'Nigeria',genre:'Hip-hop · Melodic rap',listeners:587554,followers:20700,topTrack:'GLACIER GIRL',topStreams:8716528,raised:100000,sharesTotal:900,sharesSold:500,metrics:[72,11,15,28,85],status:'Active',price:200,
   history:[['2025-11-24',2100],['2026-12-03',587554]],
   milestones:[{label:'Featured on “GLACIER GIRL”',date:'2026',delta:'The FADER'},{label:'“E DEY MY HEAD !” album',date:'2026',delta:'Spotify'},{label:'Crossed 500,000 monthly listeners',date:'Dec 2026',delta:'Spotify snapshot'}],
   spotifyId:'5KbCVC6DvprtEp30AA093z',image:'https://i.scdn.co/image/ab6761610000e5ebea5f4b436a2e60b521f49c0c',spotifyUrl:'https://open.spotify.com/artist/5KbCVC6DvprtEp30AA093z'},
  {id:8,name:'WAVE$TAR',location:'Nigeria',genre:'Alternative rap · Street-hop',listeners:730620,followers:77487,topTrack:'Escaladizzy',topStreams:27688151,raised:128000,sharesTotal:1000,sharesSold:640,metrics:[90,41,44,88,70],status:'Active',price:200,
   history:[['2025-02-16',6900],['2025-06-14',145700],['2026-03-07',682000],['2026-10-19',545200],['2026-11-13',708000],['2026-12-03',730620]],
   milestones:[{label:'“Escaladizzy” album',date:'2025',delta:'Spotify'},{label:'“Swagstar” album',date:'2026',delta:'Spotify'},{label:'Crossed 700,000 monthly listeners',date:'Nov 2026',delta:'Wayback snapshot'}],
   spotifyId:'35l6bXa97M4hhvQ3e058PZ',image:'https://i.scdn.co/image/ab6761610000e5eb7d34e50e32f6894e29414e4f',spotifyUrl:'https://open.spotify.com/artist/35l6bXa97M4hhvQ3e058PZ'}
];
artists.forEach(a=>{a.trend=a.history.map(h=>h[1]);a.trendDates=a.history.map(h=>h[0]);});
artists.sort((a,b)=>b.listeners-a.listeners);

/* Backend link: artists approved through the intake review queue appear live. */
await mergeBackendArtists();

/* Radar scores and charts are computed for the verified Spotify snapshot roster only. */
const verifiedArtists=artists.filter(a=>!a.selfReported);
verifiedArtists.forEach(a=>{
  const h=a.history,last=h[h.length-1],first=h[0];
  a.growthMultiple=h.length>1?last[1]/first[1]:1;
  const prev=h.length>1?h[h.length-2]:null;
  const days=prev?Math.max(1,(Date.parse(last[0]+'T00:00:00')-Date.parse(prev[0]+'T00:00:00'))/86400000):0;
  a.lastRate=prev?Math.pow(last[1]/prev[1],1/days)-1:0;
});
const maxReach=Math.max(...verifiedArtists.map(a=>a.listeners));
const maxFollowers=Math.max(...verifiedArtists.map(a=>a.followers));
const maxEngagement=Math.max(...verifiedArtists.map(a=>a.followers/a.listeners));
const maxBreakout=Math.log(Math.max(...verifiedArtists.map(a=>a.growthMultiple)));
const maxMomentum=Math.max(...verifiedArtists.map(a=>a.lastRate));
verifiedArtists.forEach(a=>{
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
  {id:'first-believer',name:'First Believer',desc:'Backed an artist within 7 days of listing.',icon:'star',earned:{artist:'scottyolorin',date:'12 Nov 2026'}},
  {id:'early-ear',name:'Early Ear',desc:'Backed an artist under 100,000 monthly listeners.',icon:'wave',earned:{artist:'Luwa.Mp4',date:'03 Oct 2026'}},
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
  {artistId:5,shares:10,entry:100,date:'03 Oct 2026',delta:14.7}
];
let watchlist=[5];
let currentPFTab='holdings';

let feed=[
  {type:'buy',text:'<b>Tobi_00</b> backed scottyolorin',ts:Date.now()-2*60000},
  {type:'milestone',text:'<b>Kobilou</b> latest snapshot: 473,899 monthly listeners',ts:Date.now()-14*60000},
  {type:'badge',text:'<b>Adaeze</b> earned Tastemaker',ts:Date.now()-42*60000},
  {type:'buy',text:'<b>SoundDigga</b> backed Monochrome',ts:Date.now()-65*60000},
  {type:'milestone',text:'<b>Zaylevelten</b> listing sold out',ts:Date.now()-120*60000}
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
    else if(b.progress!==undefined){const pct=Math.min(100,b.progress/b.target*100);extra=`<span class="badge-eta">${b.progress}/${b.target} ${b.id==='diamond-hands'?'days held':b.id==='tastemaker'?'artists':b.id==='connector'?'referrals':'verified'}</span><div class="badge-progress"><i></i></div>`;}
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
  document.getElementById('acArtist').textContent='Backed '+b.earned.artist;
  document.getElementById('acDate').textContent=b.earned.date.toUpperCase();
  openModal('achievementModal');
}
document.getElementById('acShare').addEventListener('click',async()=>{
  if(!activeBadge)return;
  const text=`I earned the “${activeBadge.name}” badge in the UG MARKET demo, a concept for backing underground Nigerian artists. ugmarket.xyz`;
  try{
    if(navigator.share){await navigator.share({title:'UG MARKET achievement',text});toast('Achievement shared','xp','xp');}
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
  const all=[...new Set(verifiedArtists.flatMap(a=>a.history.map(h=>h[0])))].sort();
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
            title:items=>items.length?shortDate(items[0].parsed.x):'',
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
  const shown=compareIds.length===2?verifiedArtists.filter(a=>compareIds.includes(a.id)):verifiedArtists;
  const dates=snapshotDates(),dateSet=new Set(dates);
  const datasets=shown.map(a=>{
    let pts=a.history
      .filter(h=>dateSet.has(h[0]))
      .map(h=>({x:Date.parse(h[0]+'T00:00:00'),y:h[1]}));
    if(compareIds.length===2&&pts.length){
      const first=pts[0].y;
      pts=pts.map(p=>({x:p.x,y:+(p.y/first*100).toFixed(1)}));
    }
    const color=growthColors[verifiedArtists.indexOf(a)];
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
verifiedArtists.forEach(a=>{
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
  link.download='ugmarket-growth.png';link.href=growthChart.toBase64Image();link.click();
  toast('Chart exported as PNG','xp','xp');
});

const radarLabels=['Reach','Followers','Engagement','Breakout','Momentum'];
function buildRadar(i){
  if(!window.Chart)return;
  const a=verifiedArtists[i];if(radarChart)radarChart.destroy();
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
verifiedArtists.forEach((a,i)=>{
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
      const value=h.shares*h.entry*(1+h.delta/100);
      return `<div class="pf-row"><span class="pf-avatar">${esc(a.name.charAt(0))}</span><span class="pf-main"><span class="pf-name">${esc(a.name)}</span><span class="pf-meta">${h.shares} shares · ${h.date} · demo</span></span><canvas class="pf-spark" width="56" height="20" data-id="${a.id}"></canvas><span class="pf-val"><span class="pf-amount">${money(value)}</span><span class="pf-delta">+${h.delta}%</span></span></div>`;
    }).join('');
    body.querySelectorAll('.pf-spark').forEach(c=>drawSpark(c,artists.find(a=>a.id===+c.dataset.id).trend,'#4ade80'));
  }else{
    if(!watchlist.length){body.innerHTML='<div class="pf-empty">Watchlist empty. Tap the star beside any artist in the index.</div>';return;}
    body.innerHTML=watchlist.map(id=>{
      const a=artists.find(x=>x.id===id);
      return `<div class="pf-row"><span class="pf-avatar">${esc(a.name.charAt(0))}</span><span class="pf-main"><span class="pf-name">${esc(a.name)}</span><span class="pf-meta">${esc(a.location)} · ${a.listeners.toLocaleString()} monthly listeners</span></span><button class="icon-btn unwatch" data-id="${a.id}" title="Remove from watchlist">★</button></div>`;
    }).join('');
    body.querySelectorAll('.unwatch').forEach(b=>b.addEventListener('click',()=>toggleWatch(+b.dataset.id)));
  }
}
document.querySelectorAll('#pfTabs .pf-tab').forEach(t=>t.addEventListener('click',()=>renderPF(t.dataset.tab)));

function toggleWatch(id){
  const a=artists.find(x=>x.id===id);
  if(watchlist.includes(id)){watchlist=watchlist.filter(x=>x!==id);toast('Removed '+a.name+' from watchlist','info','info');}
  else{watchlist.push(id);toast('Watching '+a.name+(a.selfReported?' — self-reported via backend intake':' — latest Spotify snapshot 3 Dec 2026'),'xp','xp');}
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
    const img=a.image?`<img class="t-avatar" src="${esc(a.image)}" alt="" loading="lazy">`:`<span class="t-avatar t-initial" aria-hidden="true">${esc(a.name.charAt(0).toUpperCase())}</span>`;
    const flag=a.selfReported?'<span class="sr-flag">self-reported</span>':'';
    const listenersTitle=a.selfReported?'Self-reported monthly listeners · not independently verified':`Spotify monthly listeners · ${esc(isoDateText(a.metricsDate)||'3 Dec 2026')}`;
    const funding=hasDemoFunding(a);
    const fundingCell=funding?`<td class="num" title="Simulated demo value">₦${a.raised.toLocaleString()}</td><td class="num" title="Simulated demo value">${left}</td>`:'<td class="num muted" title="No funding data — funding is simulated for the seeded demo roster only">—</td><td class="num muted" title="No funding data — funding is simulated for the seeded demo roster only">—</td>';
    tr.innerHTML=`
      <td><span class="artist-cell">
        <button class="icon-btn star-btn ${watchlist.includes(a.id)?'active':''}" data-id="${a.id}" title="Watch artist">★</button>
        ${img}
        <span><span class="t-name-row"><span class="t-artist">${esc(a.name)}</span><a class="t-src" href="${esc(a.spotifyUrl)}" target="_blank" rel="noopener" title="Spotify source">↗</a></span><span class="t-genre">${esc(a.genre)}${flag}</span></span>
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
  const text='Follow my underground artist portfolio on UG MARKET — @chioma, Instinct 78.4. ugmarket.xyz/r/chioma';
  try{
    if(navigator.share){await navigator.share({title:'UG MARKET profile',text});toast('Profile shared','xp','xp');}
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
    verifiedArtists.forEach((a,i)=>{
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
  const a=verifiedArtists[i];
  document.getElementById('labelName').textContent=a.name;
  document.getElementById('labelGenre').textContent=a.genre+' · '+a.location;
  document.getElementById('labelSpotify').href=a.spotifyUrl;
  const img=document.getElementById('labelImg');
  img.style.display='';img.src=a.image;img.alt=a.name;
  img.onerror=()=>{img.style.display='none';};
  const first=a.history[0],last=a.history[a.history.length-1];
  const growthPct=first[1]>0?((last[1]-first[1])/first[1]*100):null;
  const growthTxt=a.history.length<2?'—':(growthPct>=1000?Math.round(last[1]/first[1])+'×':(growthPct>=0?'+':'')+growthPct.toFixed(1)+'%');
  const growthLabel=a.history.length<2?'Single verified snapshot':`Since ${monthLabel(first[0])}`;
  const streams=a.topStreams>=1e6?(a.topStreams/1e6).toFixed(1)+'M':a.topStreams.toLocaleString();
  document.getElementById('labelStats').innerHTML=`
    <div class="label-stat"><div class="label-stat-label">Monthly listeners</div><div class="label-stat-val">${a.listeners.toLocaleString()}</div></div>
    <div class="label-stat"><div class="label-stat-label">Followers</div><div class="label-stat-val">${a.followers.toLocaleString()}</div></div>
    <div class="label-stat"><div class="label-stat-label">Growth</div><div class="label-stat-val green" title="${growthLabel}">${growthTxt}</div></div>
    <div class="label-stat"><div class="label-stat-label">Top track streams</div><div class="label-stat-val">${streams}</div></div>`;
  document.getElementById('labelTrack').innerHTML=`Top track: <b>${esc(a.topTrack)}</b> · ${a.topStreams.toLocaleString()} Spotify streams · captured 3 Dec 2026`;
  document.getElementById('labelMilestones').innerHTML=a.milestones.map(m=>`<div class="label-ms"><span><b>${m.label}</b> — ${m.date}</span><span>${m.delta}</span></div>`).join('');
  if(!window.Chart)return;
  if(labelChart)labelChart.destroy();
  const pts=a.history.map(h=>({x:Date.parse(h[0]+'T00:00:00'),y:h[1]}));
  const pad=Math.max(86400000,(pts[pts.length-1].x-pts[0].x)*.04);
  labelChart=new Chart(document.getElementById('labelChart'),{
    type:'line',
    data:{labels:[],datasets:[{data:pts,borderColor:'#4ade80',backgroundColor:'rgba(74,222,128,.06)',borderWidth:1.5,pointRadius:pts.length===1?3:2,pointBackgroundColor:'#4ade80',pointBorderColor:'#090909',pointBorderWidth:1,fill:true,tension:.25,spanGaps:true}]},
    options:{responsive:true,maintainAspectRatio:false,animation:false,
      plugins:{legend:{display:false},tooltip:{...tooltipStyle,callbacks:{title:items=>items.length?shortDate(items[0].parsed.x):'',label:c=>c.parsed.y.toLocaleString()+' monthly listeners'}}},
      scales:{
        x:{...baseScales.x,min:pts[0].x-pad,max:pts[pts.length-1].x+pad,ticks:{...baseScales.x.ticks,callback:shortDate}},
        y:{...baseScales.y,suggestedMax:niceCeil(Math.max(...a.history.map(h=>h[1]))),ticks:{...baseScales.y.ticks,maxTicksLimit:5,callback:v=>v>=1e6?(v/1e6)+'M':v>=1e3?(v/1e3)+'k':v}}
      }}
  });
}
document.getElementById('openLabelView').addEventListener('click',openLabelView);

/* =========================================================
   AI SUMMARY
========================================================= */
const aiText={
  1:'scottyolorin is the <b>largest audience in this index</b> at 810,577 monthly listeners, up <b>+264%</b> from the 222,400 captured in Dec 2025. <b>“GLACIER GIRL”</b> with DaveTheOracle and Kobilou is the record The FADER calls the scene’s definitive 2026 song. Followers (64,188) equal 7.9 per 100 listeners. Funding is simulated in this demo; the streaming figures are not.',
  2:'Egertton carries <b>Benin City’s rage</b> into a punk-rap sound he calls <b>incantation music</b>. Spotify shows 345,955 monthly listeners and 20,608 followers. Only one verified snapshot exists, so growth is not chartable yet. The FADER highlights debut project <b>KARNAGE</b> and a co-sign from <b>Cruel Santino</b>. Watch for the next archived snapshot.',
  3:'Monochrome is the <b>Abuja connector</b>: 471,524 monthly listeners, 44,658 followers, and a trap/amapiano/R&amp;B palette. Verified snapshots show <b>887 listeners in Jan 2025</b>, a <b>532×</b> rise. The NO11 collaboration <b>“HOW FAR”</b> became a runaway Abuja anthem in 2026. Momentum is historical, not a forecast.',
  4:'Kobilou pairs a <b>Lagos afro-fusion</b> sound with a dentistry degree at Afe Babalola University. He has <b>473,899 monthly listeners</b>, up from 1.9K in Jun 2024 and 171.6K in Feb 2026. His verse on <b>“GLACIER GIRL”</b> and debut solo project <b>“Pretty Girls Love Lou”</b> anchor the story. Four verified snapshots support the trend.',
  5:'Luwa.Mp4 is the <b>Ibadan experimentalist</b> building <b>Cyber-Phunk</b> from punk, hyperpop and trap. At 54,413 monthly listeners he is the smallest audience in this index, but Music Metrics Vault shows <b>+14.7%</b> over the last 28 days. The FADER points to <b>punkstA*</b> and <b>PS Specimen</b> as his defining projects. Early-stage, high-variance profile.',
  6:'Zaylevelten has the <b>highest verified growth multiple</b> here: 778,497 monthly listeners versus 1,000 in Jun 2024, roughly <b>778×</b>. The FADER credits the <b>“Guide Pass”</b> mixtape with soundtracking the underground’s ascent. Followers (187,478) are the highest in the index, and engagement is 24.1 per 100 listeners. Momentum is historical, not a forecast.',
  7:'DaveTheOracle moved from <b>2,100 monthly listeners in Nov 2025</b> to <b>587,554</b> today, about <b>280×</b>. He is one of the three voices on <b>“GLACIER GIRL”</b>. Followers (20,700) lag the listener base, so the next signal to watch is conversion rather than raw reach. The 2025 baseline is a single archived snapshot.',
  8:'WAVE$TAR pairs <b>alternative rap</b> with street-fashion imagery and a catalog led by <b>“Escaladizzy”</b> at 27.7M Spotify streams. Monthly listeners stand at 730,620, up from 6,900 in Feb 2025 and 545,200 in Oct 2026. The path has been volatile, including 682K in Mar 2026, so the current <b>+34% rebound</b> is the signal to verify next.'
};
function liveAiText(a){
  return `<b>${esc(a.name)}</b> was approved through the UG MARKET intake review queue. The listed monthly listeners (<b>${a.listeners.toLocaleString()}</b>) are <b>self-reported</b> and not yet independently verified. Only one snapshot exists, so there is no growth or momentum reading yet. Funding is not simulated for intake artists.`;
}
function openAI(id){
  const a=artists.find(x=>x.id===id);
  document.getElementById('aiTitle').textContent=a.name;
  document.getElementById('aiSub').textContent=a.genre+' · '+a.location+' · '+(a.selfReported?'self-reported via backend intake':'Spotify snapshot 3 Dec 2026');
  document.getElementById('aiBody').innerHTML=aiText[id]||liveAiText(a);
  document.getElementById('aiMetrics').innerHTML=`
    <div class="ai-metric"><div class="ai-metric-label">Listeners</div><div class="ai-metric-val">${a.listeners.toLocaleString()}</div></div>
    <div class="ai-metric"><div class="ai-metric-label">Followers</div><div class="ai-metric-val">${a.followers.toLocaleString()}</div></div>
    <div class="ai-metric"><div class="ai-metric-label">Momentum</div><div class="ai-metric-val">${a.selfReported?'—':a.metrics[4]+'/100'}</div></div>`;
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
  if(q.includes('fast')||q.includes('grow'))cmds=[{group:'Answer',label:'Highest verified growth — Zaylevelten (778× since Jun 2024)',action:()=>openAI(6)},...cmds];
  if(q.includes('big')||q.includes('large'))cmds=[{group:'Answer',label:'Largest audience — scottyolorin (810,577 monthly listeners)',action:()=>openAI(1)},...cmds];
  const filtered=q?cmds.filter(c=>c.label.toLowerCase().includes(q)):cmds;
  cmdItems=filtered.slice(0,40);
  if(cmdActive>=cmdItems.length)cmdActive=Math.max(0,cmdItems.length-1);
  const list=document.getElementById('cmdkList');
  if(!cmdItems.length){list.innerHTML='<div class="cmdk-empty">No results. Try “growth”, “profile”, or an artist name.</div>';return;}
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
  document.getElementById('syncClock').textContent='Spotify snapshot — 3 Dec 2026';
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
    addFeed('buy',`<b>${esc(u)}</b> backed ${esc(b.name)}`);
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
