/* Original photographic chip-pushing hand, composited independently over the felt. */
(function(root){
'use strict';
let active=0;
function move(move,delay=0){
 if(!['you','pot'].includes(move.from)||!['you','pot'].includes(move.to)||move.from===move.to||!move.amount)return false;
 if(root.matchMedia?.('(prefers-reduced-motion: reduce)').matches)return false;
 const room=document.querySelector('.scene'),layer=document.getElementById('chipHandsMotion');if(!room||!layer)return false;
 const payout=move.to==='you',pair=document.createElement('div');pair.className='chip-hand-pair '+(payout?'collect':'push');pair.style.setProperty('--hand-delay',delay+'ms');pair.setAttribute('aria-hidden','true');
 for(const kind of ['carrying','empty']){const im=document.createElement('img');im.className='chip-hand '+kind;im.src='perrkey-chip-hand.webp';im.alt='';pair.append(im)}
 layer.append(pair);active++;room.classList.add('chip-hand-active');
 setTimeout(()=>root.GameFoley?.chips(Math.min(4,1+Math.floor(Math.log10(Math.max(1,move.amount))))),delay+(payout?330:340));
 setTimeout(()=>{pair.remove();active=Math.max(0,active-1);if(!active)room.classList.remove('chip-hand-active')},delay+1160);
 return true;
}
root.ChipHands={move};
})(window);
