(function(g){
'use strict';const IDS=['donnie','perrkey','cake','tommy','rico','comedian'],ROUNDS=10,TARGET_SCORE=750;
function shuffled(rng=Math.random){const a=IDS.slice();for(let i=a.length-1;i>0;i--){const j=Math.floor(rng()*(i+1));[a[i],a[j]]=[a[j],a[i]]}return a}
function start(rng=Math.random){return {round:0,score:0,hits:0,misses:0,wrong:0,streak:0,done:false,choice:null,cards:[],target:null,history:[],deck:shuffled(rng)}}
function next(s,rng=Math.random){if(s.done||s.round>=ROUNDS)return false;if(s.round!==s.history.length)return false;s.round++;const a=shuffled(rng);const target=s.deck[(s.round-1)%s.deck.length];const choices=[target,...a.filter(x=>x!==target).slice(0,s.round>=6?4:3)];for(let i=choices.length-1;i>0;i--){const j=Math.floor(rng()*(i+1));[choices[i],choices[j]]=[choices[j],choices[i]]}s.target=target;s.cards=choices;s.choice=null;return true}
function aim(s,i){if(s.done||s.round===s.history.length||!Number.isInteger(i)||i<0||i>=s.cards.length)return false;s.choice=i;return true}
function fire(s,elapsed=0,timeout=false){if(s.done||s.round===s.history.length||!timeout&&s.choice===null)return null;const hit=!timeout&&s.cards[s.choice]===s.target;let kind,delta;if(hit){s.hits++;s.streak++;kind='hit';delta=100+(elapsed<1800?20:0)+(s.streak>=3?20:0)}else if(timeout){s.misses++;s.streak=0;kind='miss';delta=-25}else{s.wrong++;s.streak=0;kind='wrong';delta=-50}s.score=Math.max(0,s.score+delta);const result={kind,delta,choice:s.choice,target:s.target,round:s.round,score:s.score};s.history.push(result);s.done=s.round>=ROUNDS;return result}
function chooseLoss(cash,inventory,rng=Math.random,blockOwner=false){
 const eligible=Object.entries(inventory||{}).filter(([name,n])=>name!=='Million Dollar Mixtape'&&Number.isSafeInteger(n)&&n>0).map(([name])=>name);
 cash=Math.max(0,Math.floor(Number(cash)||0));
 if(eligible.length&&(!cash||rng()<.5))return {kind:'item',name:eligible[Math.floor(rng()*eligible.length)],amount:1};
 if(cash)return {kind:'cash',amount:Math.min(cash,blockOwner?100+Math.floor(rng()*151):25+Math.floor(rng()*76))};
 return {kind:'none',amount:0};
}
const E={IDS,ROUNDS,TARGET_SCORE,start,next,aim,fire,chooseLoss};g.EddyGallery=E;if(typeof module==='object')module.exports=E;
})(typeof window!=='undefined'?window:globalThis);
