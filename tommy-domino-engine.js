(function(global){
'use strict';
const pip=t=>t[0]+t[1], id=t=>Math.min(...t)+'-'+Math.max(...t);
function deck(){const result=[];for(let a=0;a<=6;a++)for(let b=a;b<=6;b++)result.push([a,b]);return result}
function shuffle(random=Math.random){const d=deck();for(let i=d.length-1;i>0;i--){const j=Math.floor(random()*(i+1));[d[i],d[j]]=[d[j],d[i]]}return d}
const scoreHand=hand=>hand.reduce((n,t)=>n+pip(t),0);
function start(scores=[0,0],random=Math.random){
 const d=shuffle(random),s={hands:[d.splice(0,7),d.splice(0,7)],yard:d,chain:[],turn:0,passes:0,done:false,winner:null,reason:'',points:0,scores:scores.slice(),last:null,draws:0};
 const candidates=s.hands.flatMap((h,p)=>h.map((tile,i)=>({tile,i,p,rank:tile[0]===tile[1]?100+pip(tile):pip(tile)})));
 const first=candidates.sort((a,b)=>b.rank-a.rank||b.tile[1]-a.tile[1])[0];
 s.turn=first.p;play(s,first.i,'right');return s;
}
function ends(s){return s.chain.length?[s.chain[0].tile[0],s.chain.at(-1).tile[1]]:[]}
function sides(s,t){if(!s.chain.length)return ['right'];const [l,r]=ends(s),out=[];if(t.includes(l))out.push('left');if(t.includes(r))out.push('right');return out}
function legal(s,p=s.turn){return s.hands[p].flatMap((t,i)=>sides(s,t).map(side=>({i,side,tile:t})));}
function finish(s,reason){
 if(s.done)return false;const totals=s.hands.map(scoreHand);s.done=true;s.reason=reason;
 s.winner=totals[0]===totals[1]?null:(totals[0]<totals[1]?0:1);
 if(reason==='domino')s.winner=s.hands[0].length===0?0:1;
 if(s.winner!==null){s.points=reason==='domino'?totals[1-s.winner]:Math.abs(totals[0]-totals[1]);s.scores[s.winner]+=s.points;}return true;
}
function play(s,i,side){
 if(s.done||!Number.isInteger(i)||!s.hands[s.turn]?.[i])return false;const p=s.turn,t=s.hands[p][i],valid=sides(s,t);if(!valid.includes(side))return false;
 let pair=t.slice();if(s.chain.length){const [l,r]=ends(s);if(side==='left'&&pair[1]!==l||side==='right'&&pair[0]!==r)pair.reverse();}
 const item={tile:pair,id:id(t),owner:p};s.hands[p].splice(i,1);if(side==='left')s.chain.unshift(item);else s.chain.push(item);s.last={id:item.id,owner:p,type:'play',side,tile:pair};s.passes=0;s.draws=0;
 if(s.hands[p].length===0)finish(s,'domino');else s.turn=1-p;return true;
}
function draw(s){if(s.done||legal(s).length||!s.yard.length)return false;const t=s.yard.pop();s.hands[s.turn].push(t);s.last={owner:s.turn,type:'draw'};s.draws++;return true}
function pass(s){if(s.done||s.yard.length||legal(s).length)return false;const p=s.turn;s.last={owner:p,type:'pass'};s.passes++;s.draws=0;if(s.passes===2)finish(s,'blocked');else s.turn=1-p;return true}
function ai(s){if(s.done||s.turn!==1)return null;const options=legal(s);if(!options.length)return {type:s.yard.length?'draw':'pass'};const end=ends(s);
 function value(o){const otherEnd=o.side==='left'?o.tile[0]===end[0]?o.tile[1]:o.tile[0]:o.tile[0]===end[1]?o.tile[1]:o.tile[0];const remaining=s.hands[1].filter((_,i)=>i!==o.i);return pip(o.tile)*2+remaining.filter(t=>t.includes(otherEnd)).length*3+(o.tile[0]===o.tile[1]?1:0)}
 options.sort((a,b)=>value(b)-value(a));return {type:'play',...options[0]}}
function act(s,a){if(!a)return false;return a.type==='play'?play(s,a.i,a.side):a.type==='draw'?draw(s):a.type==='pass'?pass(s):false}
const E={deck,id,pip,scoreHand,start,ends,sides,legal,play,draw,pass,ai,act};global.TommyDomino=E;if(typeof module==='object')module.exports=E;
})(typeof window!=='undefined'?window:globalThis);
