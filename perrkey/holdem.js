(function(root){
'use strict';
const SUITS=['♠','♥','♦','♣'], NAMES=['High card','Pair','Two pair','Three of a kind','Straight','Flush','Full house','Four of a kind','Straight flush'], STREETS=['Preflop','Flop','Turn','River'];
const compare=(a,b)=>{for(let i=0;i<Math.max(a.length,b.length);i++){let n=(a[i]||0)-(b[i]||0);if(n)return Math.sign(n)}return 0};
function rank5(hand){const r=hand.map(c=>c.r).sort((a,b)=>b-a),flush=hand.every(c=>c.s===hand[0].s),u=[...new Set(r)],straight=u.length===5&&(r[0]-r[4]===4?r[0]:r.join(',')==='14,5,4,3,2'?5:0),g=u.map(n=>[n,r.filter(v=>v===n).length]).sort((a,b)=>b[1]-a[1]||b[0]-a[0]);if(flush&&straight)return[8,straight];if(g[0][1]===4)return[7,g[0][0],g[1][0]];if(g[0][1]===3&&g[1][1]===2)return[6,g[0][0],g[1][0]];if(flush)return[5,...r];if(straight)return[4,straight];if(g[0][1]===3)return[3,...g.map(x=>x[0])];if(g[0][1]===2&&g[1][1]===2)return[2,...g.map(x=>x[0])];if(g[0][1]===2)return[1,...g.map(x=>x[0])];return[0,...r]}
function best(cards){let out=null;function choose(i,hand){if(hand.length===5){let rank=rank5(hand);if(!out||compare(rank,out)>0)out=rank;return}for(let j=i;j<=cards.length-(5-hand.length);j++)choose(j+1,[...hand,cards[j]])}choose(0,[]);return out}
function shuffled(rand){let d=[];for(let s of SUITS)for(let r=2;r<=14;r++)d.push({r,s});for(let i=d.length-1;i>0;i--){let j=Math.floor(rand()*(i+1));[d[i],d[j]]=[d[j],d[i]]}return d}
class Holdem{
constructor(buyIn,opts={}){if(!Number.isSafeInteger(buyIn)||buyIn<250||buyIn>10000)throw Error('Invalid table buy-in');this.initial=buyIn;this.stack=[buyIn,buyIn];this.bb=Math.max(10,Math.floor(buyIn/50));if(this.bb%2)this.bb++;this.sb=this.bb/2;this.rand=opts.rand||Math.random;this.button=1;this.handNo=0;this.done=true;this.logs=[];this.dealt=[];this.board=[];this.street=0;this.pot=0;this.paid=[0,0];this.lastPot=0;this.result=null;this.motion=[];}
log(t){this.logs.push(t);this.logs=this.logs.slice(-40)}
who(i){return i===0?'You':'Perrkey'}
pay(i,n){if(!Number.isSafeInteger(n)||n<0||n>this.stack[i])throw Error('Invalid chip amount');this.stack[i]-=n;this.paid[i]+=n;this.pot+=n;if(n>0)this.motion.push({from:i===0?"you":"perrkey",to:"pot",amount:n});}
deal(){if(!this.done||this.stack.some(x=>x===0))return false;this.done=false;this.handNo++;this.button=1-this.button;this.result=null;this.logs=[];this.motion=[];this.board=[];this.street=0;this.deck=shuffled(this.rand);this.dealt=[[],[]];for(let i=0;i<2;i++){this.dealt[this.button].push(this.deck.pop());this.dealt[1-this.button].push(this.deck.pop())}this.pot=0;this.paid=[0,0];this.acted=[false,false];this.lastRaise=this.bb;this.lastPot=0;const eff=Math.min(...this.stack),sb=Math.min(eff,this.sb),bb=Math.min(eff,this.bb);this.pay(this.button,sb);this.pay(1-this.button,bb);this.log(this.who(this.button)+' posts '+sb+' small blind. '+this.who(1-this.button)+' posts '+bb+' big blind.');this.actor=this.button;if(sb===bb&&this.stack.some(x=>x===0)){this.runout();return true}return true;}
legal(i){if(this.done||i!==this.actor)return null;let current=Math.max(...this.paid),call=current-this.paid[i],max=Math.min(this.paid[i]+this.stack[i],this.paid[1-i]+this.stack[1-i]),fullMin=current+(current?this.lastRaise:this.bb),min=Math.min(fullMin,max);return {call,check:call===0,raise:max>current,min,max,current,bet:current===0}}
act(i,kind,target){const a=this.legal(i);if(!a)return false;let n=this.who(i);if(kind==='fold'){this.log(n+' folds.');this.finish(1-i,'fold');return true}
 if(kind==='check'){if(!a.check)return false;this.acted[i]=true;this.log(n+' checks.')}
 else if(kind==='call'){if(a.call===0||a.call>this.stack[i])return false;this.pay(i,a.call);this.acted[i]=true;this.log(n+' calls '+a.call+'.')}
 else if(kind==='raise'){if(!a.raise||!Number.isSafeInteger(target)||target<a.min||target>a.max)return false;let diff=target-a.current;this.pay(i,target-this.paid[i]);this.lastRaise=Math.max(this.lastRaise,diff);this.acted[i]=true;this.acted[1-i]=false;this.log(n+(a.bet?' bets ':' raises to ')+target+'.')}
 else return false;
 if(this.paid[0]===this.paid[1]&&(this.acted.every(Boolean)||this.stack.some(x=>x===0))){if(this.stack.some(x=>x===0))this.runout();else this.nextStreet();}
 else this.actor=1-i;
 return true;}
 reveal(){this.deck.pop();const n=this.street===1?3:1;for(let j=0;j<n;j++)this.board.push(this.deck.pop());this.log(STREETS[this.street]+' dealt.')}
 nextStreet(){if(this.street===3){this.showdown();return}this.street++;this.reveal();this.paid=[0,0];this.acted=[false,false];this.lastRaise=this.bb;this.actor=1-this.button;}
 runout(){while(this.street<3){this.street++;this.reveal()}this.showdown()}
 showdown(){let a=best([...this.dealt[0],...this.board]),b=best([...this.dealt[1],...this.board]),c=compare(a,b);this.finish(c===0?-1:c>0?0:1,'showdown',[a,b]);}
 finish(winner,reason,ranks=null){const p=this.pot;this.lastPot=p;if(winner===-1){let half=Math.floor(p/2);this.stack[0]+=half;this.stack[1]+=half;this.stack[1-this.button]+=p%2;}else this.stack[winner]+=p;if(winner===-1){this.motion.push({from:'pot',to:'you',amount:Math.floor(p/2)},{from:'pot',to:'perrkey',amount:Math.ceil(p/2)});}else{this.motion.push({from:'pot',to:winner===0?'you':'perrkey',amount:p});}this.pot=0;this.result={winner,reason,ranks,pot:p};this.done=true;this.log(winner===-1?'Split pot.':this.who(winner)+' wins '+p+' chips.');}
 ai(){const a=this.legal(1);if(!a)return false;let strength=0;const [c,d]=this.dealt[1];if(this.board.length>=3){const r=best([...this.dealt[1],...this.board]);strength=r[0]/8+(r[1]||0)/80;}else strength=(c.r+d.r)/40+(c.r===d.r?.3:0)+(c.s===d.s?.06:0);let u=this.rand(), pressure=a.call/Math.max(1,this.stack[1]+a.call);if(a.call>0&&u<.14+pressure*.5-strength*.18)return this.act(1,'fold');if(a.raise&&u>.78-strength*.13){let target=Math.max(a.min, Math.min(a.max,a.current+Math.max(this.bb,Math.floor(this.pot*.4))));return this.act(1,'raise',target)}return this.act(1,a.check?'check':'call')}
}
const api={Holdem,best,rank5,compare,NAMES,STREETS};if(typeof module!=='undefined')module.exports=api;else root.PerrkeyHoldem=api;
})(typeof window==='undefined'?globalThis:window);
