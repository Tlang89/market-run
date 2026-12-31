/* Physically separate cards travel on the felt. Cards are presentation-only; Hold'em owns all hands and money. */
(function(root){
'use strict';
let activeHand=0,lastResult='',pending=[],muckTimer=null;
const reduced=()=>root.matchMedia?.('(prefers-reduced-motion: reduce)').matches===true;
function layer(){return document.getElementById('feltMotion')}
function scene(){return document.querySelector('.scene')}
function finish(){for(const x of pending){clearTimeout(x.timer);x.node.remove();if(!x.permanent)x.target.classList.remove('felt-hidden')}pending=[]}
function geometry(target){const b=scene().getBoundingClientRect(),t=target.getBoundingClientRect();if(!t.width||!t.height||!b.width)return null;return {x:t.left-b.left,y:t.top-b.top,w:t.width,h:t.height,dx:b.width*.477-t.width*.5-(t.left-b.left),dy:b.height*.267-t.height*.5-(t.top-b.top)}}
function slide(target,delay,kind='deal',spin=12,faceDown=true,permanent=false){
 if(!target||!layer()||reduced())return;const g=geometry(target);if(!g)return;
 let card=target.cloneNode(true);card.removeAttribute('id');card.removeAttribute('aria-label');card.removeAttribute('role');card.classList.remove('hole-deal','newly-dealt','felt-hidden');card.classList.add('felt-flight',kind==='muck'?'felt-toss':'felt-deal');if(faceDown){card.className='card back felt-flight '+(kind==='muck'?'felt-toss':'felt-deal');card.innerHTML='<span>PU$HER</span>'}
 card.style.cssText='';for(const [k,v] of Object.entries({left:g.x+'px',top:g.y+'px',width:g.w+'px',height:g.h+'px','--dx':g.dx+'px','--dy':g.dy+'px','--spin':spin+'deg','--drift':(spin>0?10:-10)+'px','--delay':delay+'ms'}))card.style.setProperty(k,v);card.setAttribute('aria-hidden','true');target.classList.add('felt-hidden');layer().append(card);
 const item={node:card,target,permanent,timer:null};pending.push(item);item.timer=setTimeout(()=>{card.remove();if(!permanent)target.classList.remove('felt-hidden');pending=pending.filter(p=>p!==item)},delay+830);
}
function deal(table,fresh,previousBoard){
 if(!table||!layer()||reduced())return;if(fresh){activeHand=table.handNo;lastResult='';clearTimeout(muckTimer);finish()}
 const you=Array.from(document.querySelectorAll('#hand .card')),her=Array.from(document.querySelectorAll('#opponent .card')),board=Array.from(document.querySelectorAll('#board .card'));let delay=0;
 if(fresh){const first=table.button===0?you:her,second=table.button===0?her:you;
   for(let i=0;i<2;i++){slide(first[i],delay,'deal',i?-23:24,true);delay+=155;slide(second[i],delay,'deal',i?14:-20,true);delay+=155;}
 }
 let start=fresh?0:previousBoard;
 for(let i=start;i<table.board.length;i++){slide(board[i],delay,'deal',i%2?-15:19,true);delay+=155}
}
function muckCurrent(who,faceDown=true){const list=Array.from(document.querySelectorAll(who===0?'#hand .card':'#opponent .card'));for(let i=0;i<list.length;i++){slide(list[i],i*120,'muck',i?-25:20,faceDown,true)}}
function settle(table){if(!table?.done||!table.result)return;const key=table.handNo+':'+table.result.winner+':'+table.result.reason;if(key===lastResult)return;lastResult=key;if(table.result.winner===-1)return;const loser=1-table.result.winner,handNo=table.handNo;
 // Your own fold has already used the live toss. The other player or a showdown loser gets a separate muck.
 if(table.result.reason==='fold'&&loser===0)return;
 clearTimeout(muckTimer);muckTimer=setTimeout(()=>{if(activeHand===handNo)muckCurrent(loser,table.result.reason==='fold')},table.result.reason==='showdown'?2100:125);
}
root.FeltMotion={deal,settle,muckCurrent,finish}
})(window);
