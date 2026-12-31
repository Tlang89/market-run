(() => {
'use strict';const E=window.TommyDomino,$=id=>document.getElementById(id),TARGET=100,storageKey='market_tommy_domino_practice_v1';
const live=document.body.dataset.mode==='live';let bridge=null,session=null;try{if(live)bridge=window.parent.marketTommyDominoBridge}catch{};if(live&&!bridge)return;
let s=null,picked=null,epoch=0,sound=true,timer=0,audio=null,lastRendered='',drag=null,dropOrigin=null,suppressClickUntil=0,speech='“Seven each. Make your move.”';
const dots={0:[],1:[4],2:[0,8],3:[0,4,8],4:[0,2,6,8],5:[0,2,4,6,8],6:[0,2,3,5,6,8]};
function tileHalf(n){const half=document.createElement('span');half.className='half';for(const d of dots[n]){const p=document.createElement('i');p.className='pip';p.style.gridRow=String(Math.floor(d/3)+1);p.style.gridColumn=String(d%3+1);half.append(p)}return half}
function tile(t,mode,button=false){const el=document.createElement(button?'button':'div');el.className='domino '+mode;el.setAttribute('aria-label',t[0]+'–'+t[1]);if(button)el.type='button';el.append(tileHalf(t[0]),tileHalf(t[1]));return el}
function load(){try{const raw=JSON.parse(localStorage.getItem(storageKey));if(!raw||!Array.isArray(raw.hands)||raw.hands.length!==2||!Array.isArray(raw.yard)||!Array.isArray(raw.chain)||![0,1].includes(raw.turn)||!Array.isArray(raw.scores)||raw.scores.length!==2)return null;const all=[...raw.hands[0],...raw.hands[1],...raw.yard,...raw.chain.map(x=>x.tile)];if(all.length!==28||all.some(t=>!Array.isArray(t)||t.length!==2||t.some(n=>!Number.isInteger(n)||n<0||n>6))||new Set(all.map(E.id)).size!==28)return null;return raw}catch{return null}}
function save(){if(live)return;try{localStorage.setItem(storageKey,JSON.stringify(s))}catch{}}
function slam(){if(!sound)return;try{audio||=new(window.AudioContext||window.webkitAudioContext)();audio.resume?.();const t=audio.currentTime,o=audio.createOscillator(),g=audio.createGain();o.type='triangle';o.frequency.setValueAtTime(420,t);o.frequency.exponentialRampToValueAtTime(90,t+.07);g.gain.setValueAtTime(.14,t);g.gain.exponentialRampToValueAtTime(.001,t+.09);o.connect(g);g.connect(audio.destination);o.start(t);o.stop(t+.1);const b=audio.createBuffer(1,Math.floor(audio.sampleRate*.07),audio.sampleRate);const d=b.getChannelData(0);for(let i=0;i<d.length;i++)d[i]=(Math.random()*2-1)*Math.exp(-i/(audio.sampleRate*.011));const n=audio.createBufferSource(),v=audio.createGain();n.buffer=b;v.gain.value=.13;n.connect(v);v.connect(audio.destination);n.start(t)}catch{}}
function setSpeech(line){speech=line;$('speech').textContent=line}
function render(){
 if(!s)return;
 if(live){$('begin-match').hidden=true;$('leave-match').hidden=false;$('leave-match').textContent=session?.done?'Return to Market Run':'Leave match · forfeit $100';$('leave-match').disabled=false;}
 $('you-score').textContent=s.scores[0];$('tommy-score').textContent=s.scores[1];$('rival-count').textContent=s.hands[1].length+' tiles';$('rack-count').textContent=s.hands[0].length+' tiles';$('yard').textContent=s.yard.length;$('speech').textContent=speech;
 $('backs').replaceChildren(...s.hands[1].map(()=>{const x=document.createElement('i');x.className='backtile';return x}));
 const ends=E.ends(s),turn=!s.done&&s.turn===0,moves=turn?E.legal(s,0):[];$('left-value').textContent=ends[0]??'–';$('right-value').textContent=ends[1]??'–';
 const selected=picked===null?[]:E.sides(s,s.hands[0][picked]||[]);
 $('left').disabled=!turn||!selected.includes('left');$('right').disabled=!turn||!selected.includes('right');
 $('status').textContent=s.done?s.winner===null?'BLOCKED · DRAW':s.winner===0?'YOU WIN':'TOMMY WINS':turn?'YOUR MOVE':'TOMMY’S MOVE';
 const chain=$('chain'),left=$('left'),right=$('right');chain.replaceChildren();
 const entries=[{end:left},...s.chain,{end:right}],per=Math.max(4,Math.min(8,Math.floor((chain.clientWidth||350)/65)));
 for(let i=0;i<entries.length;i+=per){
  const row=document.createElement('div'),reverse=Math.floor(i/per)%2===1;row.className='board-row'+(reverse?' reverse':'');
  for(const c of entries.slice(i,i+per)){
   if(c.end){row.append(c.end);continue;}
   const d=tile(reverse?c.tile.slice().reverse():c.tile,'horizontal');d.dataset.tileId=c.id;d.setAttribute('aria-label',c.tile[0]+'–'+c.tile[1]);d.style.setProperty('--tilt',((Number(c.id.split('-')[0])*7+Number(c.id.split('-')[1])*3)%5-2)+'deg');if(c===s.chain[0])d.dataset.first='true';if(c===s.chain.at(-1))d.dataset.last='true';
   if(s.last?.type==='play'&&s.last.id===c.id&&lastRendered!==c.id){d.classList.add('just-played');d.style.setProperty('--slide-x',s.last.owner===0?'18px':'-18px');d.style.setProperty('--slide-y',s.last.owner===0?'85px':'-60px');}
   row.append(d)
  }
  chain.append(row)
 }
 if(dropOrigin&&s.last?.type==='play'){const target=chain.querySelector('[data-tile-id="'+s.last.id+'"]');if(target){const r=target.getBoundingClientRect();target.style.setProperty('--slide-x',(dropOrigin.x-r.left-r.width/2)+'px');target.style.setProperty('--slide-y',(dropOrigin.y-r.top-r.height/2)+'px')}dropOrigin=null}
 if(s.last?.type==='play')lastRendered=s.last.id;
 const rack=$('rack');rack.replaceChildren();s.hands[0].forEach((t,i)=>{
  const d=tile(t,'vertical',true),valid=turn&&moves.some(m=>m.i===i);d.dataset.index=String(i);d.dataset.playable=String(valid);d.disabled=!turn;d.classList.toggle('playable',valid);d.classList.toggle('selected',picked===i);d.setAttribute('aria-pressed',String(picked===i));d.setAttribute('aria-label',t[0]+'–'+t[1]+(valid?', playable':', not currently playable'));d.onclick=()=>{if(performance.now()>=suppressClickUntil&&valid)choose(i)};d.addEventListener('pointerdown',e=>beginDrag(e,i,d));rack.append(d)
 });
 $('draw').disabled=!turn||moves.length>0||s.yard.length===0;$('pass').disabled=!turn||moves.length>0||s.yard.length>0;
 $('next').hidden=!s.done||(live&&session?.done);
 if(s.done){const match=Math.max(...s.scores)>=TARGET;$('next').textContent=match?'NEW MATCH':'NEXT HAND';$('hint').textContent=(s.winner===null?'Blocked tie. No points.':(s.winner===0?'You earn ':'Tommy earns ')+s.points+' points.')+(match?' '+(s.scores[0]>=TARGET?'You won the match.':'Tommy won the match.'):'');}
 else $('hint').textContent=turn?(picked!==null?'Choose or drag to a matching end.':moves.length?'Drag a lit tile to an open end, or tap it.':s.yard.length?'No match. Draw a tile.':'No match and no tiles left. Pass.'):'Tommy is thinking…';
 save();
}
function commit(action){
 if(live){
  const next=bridge.act(session?.revision,action);if(!next){$('hint').textContent='Unable to save that move. Try again.';return false;}
  session=next;s=next.state;return true;
 }
 if(action.type==='ai')return E.act(s,E.ai(s));
 if(action.type==='reorder'){const hand=s.hands[0];const [t]=hand.splice(action.from,1);hand.splice(action.to,0,t);return true;}
 return E.act(s,action);
}
function afterMove(){picked=null;if(s.last.type==='play'){slam();setSpeech(s.last.owner===1?'“There it is.”':'“I see you.”')}else if(s.last.type==='draw'&&s.last.owner===1)setSpeech('“Let me see what’s left.”');else if(s.last.type==='pass'&&s.last.owner===1)setSpeech('“Pass.”');if(s.done)setSpeech(s.winner===0?'“You got me this time.”':s.winner===1?'“Domino.”':'“Nobody gets out.”');render();plan()}
function beginDrag(e,index,el){
 if(s.done||s.turn!==0||drag||e.button>0)return;
 const r=el.getBoundingClientRect();
 drag={index,el,pointer:e.pointerId,startX:e.clientX,startY:e.clientY,width:r.width,height:r.height,moved:false,ghost:null,valid:E.sides(s,s.hands[0][index])};
 try{el.setPointerCapture(e.pointerId)}catch{}
}
function sideAt(x,y,valid){
 const node=document.elementFromPoint?.(x,y);
 const marker=node?.closest?.('[data-end]');if(marker)return valid.includes(marker.dataset.end)?marker.dataset.end:null;
 const actual=node?.closest?.('[data-tile-id]');if(actual){if(actual.dataset.first&&!actual.dataset.last)return valid.includes('left')?'left':null;if(actual.dataset.last&&!actual.dataset.first)return valid.includes('right')?'right':null;}
 const rect=$('chain').getBoundingClientRect();if(x<rect.left||x>rect.right||y<rect.top||y>rect.bottom)return null;
 if(valid.length===1)return valid[0];if(valid.length===2){const a=$('left').getBoundingClientRect(),b=$('right').getBoundingClientRect(),dist=r=>Math.hypot(x-r.left-r.width/2,y-r.top-r.height/2);return dist(a)<=dist(b)?'left':'right'}return null;
}
function dragMove(e){
 if(!drag||e.pointerId!==drag.pointer)return;
 if(!drag.moved&&Math.hypot(e.clientX-drag.startX,e.clientY-drag.startY)<7)return;
 e.preventDefault();
 if(!drag.moved){drag.moved=true;drag.ghost=drag.el.cloneNode(true);drag.ghost.removeAttribute('id');drag.ghost.classList.add('tile-ghost');drag.ghost.disabled=false;drag.ghost.style.width=drag.width+'px';drag.ghost.style.height=drag.height+'px';drag.el.classList.add('drag-origin');document.body.append(drag.ghost);document.body.classList.add('dragging-domino');for(const side of drag.valid)$(side).classList.add('drop-ready');}
 drag.ghost.style.left=e.clientX+'px';drag.ghost.style.top=e.clientY+'px';
 const side=sideAt(e.clientX,e.clientY,drag.valid);for(const n of ['left','right'])$(n).classList.toggle('drop-over',n===side);
}
function finishDrag(e,cancel=false){
 if(!drag||e.pointerId!==drag.pointer)return;
 const d=drag;drag=null;try{d.el.releasePointerCapture(e.pointerId)}catch{}
 if(!d.moved)return;
 e.preventDefault();suppressClickUntil=performance.now()+450;d.el.classList.remove('drag-origin');d.ghost?.remove();document.body.classList.remove('dragging-domino');for(const n of ['left','right'])$(n).classList.remove('drop-ready','drop-over');
 if(cancel||s.done||s.turn!==0)return;
 const x=e.clientX,y=e.clientY,side=sideAt(x,y,d.valid);
 if(side&&commit({type:'play',i:d.index,side})){dropOrigin={x,y};afterMove();return}
 const target=document.elementFromPoint?.(x,y)?.closest?.('#rack [data-index]');
 if(target){const dest=Number(target.dataset.index);if(Number.isInteger(dest)&&dest!==d.index){if(commit({type:'reorder',from:d.index,to:dest})){picked=null;render();return}}}
 $('hint').textContent=d.valid.length?'That tile needs to match an open end.':'That tile does not match either end. Move it around your rack.';
}
document.addEventListener('pointermove',dragMove,{passive:false});document.addEventListener('pointerup',e=>finishDrag(e),{passive:false});document.addEventListener('pointercancel',e=>finishDrag(e,true),{passive:false});
function choose(i){if(s.done||s.turn!==0||!s.hands[0][i])return;const sides=E.sides(s,s.hands[0][i]);if(sides.length===1){if(commit({type:'play',i,side:sides[0]}))afterMove()}else if(sides.length===2){picked=picked===i?null:i;render()}}
function playEnd(side){if(picked!==null&&!s.done&&s.turn===0&&commit({type:'play',i:picked,side}))afterMove()}
function plan(){clearTimeout(timer);if(!s||s.done||s.turn!==1||live&&session?.done)return;const token=epoch;timer=setTimeout(()=>{if(epoch!==token||s.done||s.turn!==1)return;if(commit({type:'ai'}))afterMove()},s.last?.type==='draw'?450:850)}
function newHand(scores){epoch++;clearTimeout(timer);if(live){if(!commit({type:'next'}))return;}else s=E.start(scores);picked=null;lastRendered='';setSpeech(s.last.owner===0?'“Your double opens.”':'“I’ll open this one.”');render();plan()}
$('left').onclick=()=>playEnd('left');$('right').onclick=()=>playEnd('right');$('draw').onclick=()=>{if(s.turn===0&&commit({type:'draw'}))afterMove()};$('pass').onclick=()=>{if(s.turn===0&&commit({type:'pass'}))afterMove()};
$('next').onclick=()=>{if(s?.done)newHand(Math.max(...s.scores)>=TARGET?[0,0]:s.scores)};$('help').onclick=()=>$('instructions').showModal();$('help-close').onclick=()=>$('instructions').close();$('sound').onclick=()=>{sound=!sound;$('sound').textContent=sound?'SOUND ON':'SOUND OFF';$('sound').setAttribute('aria-pressed',String(sound));$('sound').setAttribute('aria-label',sound?'Sound on':'Sound off');if(sound)slam()};
window.addEventListener('resize',()=>render());document.addEventListener('visibilitychange',()=>{if(document.hidden){clearTimeout(timer);save()}else if(s)plan()});
if(live){
 session=bridge.resume();if(!session)return;
 $('leave-match').hidden=false;$('leave-match').onclick=()=>{if(session.started&&!session.done&&!confirm('Leave and forfeit the $100 game cash stake? Your match is saved if you close the app instead.'))return;bridge.leave(session.started&&!session.done)};
 if(session.started){s=session.state;render();if(!session.done)plan()}
 else{
  $('begin-match').hidden=false;$('begin-match').onclick=()=>{const result=bridge.begin();if(!result){$('hint').textContent='Unable to start this match. No game cash was deducted.';return}session=result;s=result.state;setSpeech(s.last.owner===0?'“Your double opens.”':'“I’ll open this one.”');render();plan()};
  $('status').textContent='SIT AT TOMMY’S TABLE';$('hint').textContent='$100 fictional game cash per match. First to 100 points wins. Progress saves automatically.';$('draw').disabled=true;$('pass').disabled=true;$('left').disabled=true;$('right').disabled=true;$('rival-count').textContent='Ready to deal';$('rack-count').textContent='';$('speech').textContent='“Let’s see what you’ve got.”';
 }
}else{s=load();if(s){render();plan()}else newHand([0,0]);}

})();
