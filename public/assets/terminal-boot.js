/* =========================================================
   BOOT — runs first, never waits for CDN
========================================================= */
const bootEl=document.getElementById('boot'),bootBar=document.getElementById('bootBar'),bootStatus=document.getElementById('bootStatus');
const bootMsgs=['LOADING SYNTHETIC DEMO','PREPARING DEMO CHARTS','INITIALISING UG MARKET'];
let bootIndex=0;
const bootTimer=setInterval(()=>{
  bootIndex++;
  bootBar.style.width=Math.min(100,bootIndex*34)+'%';
  if(bootIndex<bootMsgs.length)bootStatus.textContent=bootMsgs[bootIndex];
},300);
function finishBoot(){
  clearInterval(bootTimer);
  bootBar.style.width='100%';
  bootStatus.textContent='READY';
  setTimeout(()=>bootEl.classList.add('done'),380);
}
window.addEventListener('load',finishBoot);
setTimeout(finishBoot,1500);
setTimeout(finishBoot,3500);
