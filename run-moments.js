/* In-world visual transitions. No effect on the simulation, inventory or save. */
(function(root){
'use strict';
let current=null,sequence=0,clearTimer,floating=null;
function refresh(scene){
 current=scene;const wrap=document.getElementById('marketWrap'),head=wrap?.querySelector('.marketHead');if(!head)return;let frame=document.getElementById('run-moment');
 if(!frame){frame=document.createElement('figure');frame.id='run-moment';frame.className='run-moment';frame.innerHTML='<img alt=""><figcaption class="run-place"></figcaption><div class="run-moment-feedback" aria-live="polite"></div>';head.before(frame)}
 frame.hidden=!!scene.cab;const img=frame.querySelector('img');if(img.getAttribute('src')!==scene.art){img.setAttribute('src',scene.art);img.alt=scene.city+' street scene';frame.classList.remove('arrived');void frame.offsetWidth;frame.classList.add('arrived')}
 frame.querySelector('figcaption').textContent=scene.city+' · Day '+scene.day;
}
function trade(event){
 if(!current||document.querySelector('.overlay'))return;const frame=event.cab?document.querySelector('.cab-frame'):document.getElementById('run-moment');if(!frame)return;
 let feedback=frame.querySelector('.run-moment-feedback');if(!feedback){feedback=document.createElement('div');feedback.className='run-moment-feedback';feedback.setAttribute('aria-live','polite');frame.append(feedback)}
 feedback.replaceChildren();let bills=document.createElement('div');bills.className='moment-bills '+(event.type==='buy'?'outgoing':'incoming');bills.setAttribute('aria-hidden','true');for(let i=0;i<3;i++){let b=document.createElement('i');b.style.setProperty('--i',i);b.textContent='$';bills.append(b)}
 let receipt=document.createElement('div');receipt.className='moment-receipt';const line=document.createElement('strong');line.textContent=(event.type==='buy'?'BOUGHT':'SOLD')+' · '+event.units+' × '+event.name;const paid=document.createElement('b');paid.textContent=(event.type==='buy'?'−':'+')+'$'+event.amount.toLocaleString('en-US');paid.className=event.type==='buy'?'spent':'earned';const balance=document.createElement('small');balance.textContent='Cash $'+event.cash.toLocaleString('en-US');receipt.append(line,paid,balance);if(event.net){const p=document.createElement('small');p.textContent=event.net;receipt.append(p)}
 feedback.append(bills,receipt);
 if(floating){floating.remove();floating=null;}
 const rect=frame.getBoundingClientRect();
 if(rect.height>0&&(rect.top<36||rect.bottom>window.innerHeight-70)){
   floating=document.createElement('figure');floating.className='run-moment floating-moment';floating.setAttribute('aria-hidden','true');
   const img=document.createElement('img');img.src=frame.querySelector('img').src;img.alt='';
   const copy=feedback.cloneNode(true);copy.classList.add('active');floating.append(img,copy);document.body.append(floating);
 }
 feedback.classList.remove('active');void feedback.offsetWidth;feedback.classList.add('active');clearTimeout(clearTimer);const id=++sequence;clearTimer=setTimeout(()=>{if(id===sequence){feedback.classList.remove('active');feedback.replaceChildren();if(floating){floating.remove();floating=null;}}},3000);
 // One short physical cash clink, not new music.
 if(!event.cab||!root.GameFoley?.state().muted)root.GameFoley?.chips(2);
}
root.RunMoment={refresh,trade};
})(window);
