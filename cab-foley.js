/* Cabin sound is scoped to the visible cab stop. It never changes money or the market. */
(function(){
'use strict';
let muted=false,scheduled=false;
function inCab(){const cab=document.querySelector('.cab-tip');return !!cab&&!cab.closest('[hidden]')&&!document.querySelector('.overlay')&&!document.hidden;}
function update(){scheduled=false;const active=inCab();GameFoley.cab(active);const b=document.getElementById('cab-sound-toggle');if(b){const label=muted?'SOUND OFF':'SOUND ON';if(b.textContent!==label)b.textContent=label;b.setAttribute('aria-pressed',String(!muted));}}
function request(){if(!scheduled){scheduled=true;queueMicrotask(update)}}
document.addEventListener('click',e=>{const b=e.target.closest('button');if(!b)return;if(b.id==='cab-sound-toggle'){muted=!muted;GameFoley.setMuted(muted);update();return}if(b.closest('.cab-tip')||b.textContent.toLowerCase().includes('cab')||b.id==='cab-arrival'){GameFoley.unlock();request()}},true);
new MutationObserver(request).observe(document.body,{childList:true,subtree:true,attributes:true,attributeFilter:['hidden','class','style']});
document.addEventListener('visibilitychange',update);
window.CabAudioTest={visible:inCab,update,state:GameFoley.state};
update();
})();
