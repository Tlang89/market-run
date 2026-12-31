/* Owner-only practice: separate high-score key, never touches the Market Run save. */
(function(){
 const stage=document.getElementById('sf-mini-stage'),result=document.getElementById('practice-result'),replay=document.getElementById('practice-replay'),key='cake_pinball_practice_best_v1';
 let round=0,active=null,best=38100;
 try{const stored=Number(localStorage.getItem(key));if(Number.isSafeInteger(stored)&&stored>=best)best=stored}catch{}
 function start(){
  active?.cleanup();result.textContent='';round++;
  const goal=best;
  active=window.CakePinball.mount(stage,{beat:{chapter:round,day:1,variant:1},stake:0,targetScore:38000,personalBest:best,finish(outcome,score){
    const record=score>best;if(record){best=score;try{localStorage.setItem(key,String(best))}catch{}}
    const bestDisplay=document.getElementById('cake-best');if(bestDisplay)bestDisplay.textContent=best.toLocaleString();
    result.textContent=(record?'NEW PERSONAL BEST · ':outcome==='win'?'YOU BEAT JESSE · ':outcome==='draw'?'TIED WITH JESSE · ':'JESSE WINS · ')+score.toLocaleString()+' pts';
    replay.textContent='PLAY AGAIN';
  }});
  replay.textContent='NEW ROUND';
 }
 replay.addEventListener('click',start);start();
})();
