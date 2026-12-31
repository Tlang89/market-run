'use strict';
const comicArchive=PerrkeyComic.open((()=>{try{return localStorage}catch{return null}})());
let comicIndex=0,comicTimer=null,comicAuto=true,comicFocus=null;
const comicDlg=$('comicScene');
function comicCount(){$('comicTools').hidden=true;$('comicOpen').textContent='READ YOUR COMIC';$('comicOpen').disabled=!comicArchive.pages.length;}
function addComic(page){const index=comicArchive.add(page);comicCount();return index;}
function comicCardRow(id,cards){const area=$(id);area.replaceChildren(...cards.map(c=>makeCard(c)));area.hidden=cards.length===0}
function showComic(i){
 if(!comicArchive.pages.length)return;
 clearTimeout(comicTimer);comicIndex=Math.max(0,Math.min(i,comicArchive.pages.length-1));
 const p=comicArchive.pages[comicIndex];$('comicIssue').textContent='PU$HER · STREET COMIC · PAGE '+(comicIndex+1)+' / '+comicArchive.pages.length;
 $('comicTitle').textContent=p.title;$('comicCaption').textContent=p.caption;$('comicQuestion').textContent=p.question||'';$('comicQuestion').hidden=!p.question;$('comicQuote').textContent=(p.speaker||'Perrkey')+': '+p.line;
 $('comicMeta').textContent='PERRKEY’S TABLE · HAND '+p.hand;
 const action=$('comicAction');action.dataset.outcome=p.type==='outcome'?String(p.winner):'talk';
 $('comicResult').textContent=p.type==='dialogue'?'Your cards stay yours.':p.reason==='fold'?'FOLD · '+(p.winner===0?'You win':'Perrkey wins'):'SHOWDOWN · '+(p.winner===-1?'Split pot':p.winner===0?'You win':'Perrkey wins');
 $('comicPot').textContent=p.type==='outcome'?cash(p.pot)+' pot':'';
 $('comicPlayerLabel').textContent=p.rank?'YOU · '+p.rank:'YOUR CARDS';$('comicOpponentLabel').textContent=p.herRank?'PERRKEY · '+p.herRank:'PERRKEY';
 comicCardRow('comicPlayer',p.player||[]);comicCardRow('comicBoard',p.board||[]);comicCardRow('comicOpponent',p.opponent||[]);
 $('comicBoardLabel').hidden=!p.board?.length;$('comicOpponentLabel').hidden=!p.opponent?.length;
 $('comicPrev').disabled=comicIndex===0;$('comicNext').disabled=comicIndex===comicArchive.pages.length-1;
 if(!comicDlg.open){comicFocus=document.activeElement;comicDlg.showModal();}
 // Restart motion on replay or page turn. The art is the exact approved scene.
 const page=$('comicPage');page.classList.remove('play-motion');void page.offsetWidth;page.classList.add('play-motion');
}
function hideMoment(){clearTimeout(comicTimer);$('tableMoment').hidden=true;$('tableMomentGlow').classList.remove('glow-active');}
function showMoment(line,speaker){hideMoment();if(!comicAuto||!table||!line)return;const said=line.match(/^(Perrkey|Dealer):\s*/);$('momentSpeaker').textContent=speaker||said?.[1]||'Perrkey';$('tableMomentQuote').textContent=said?line.slice(said[0].length):line;const bubble=$('tableMoment');bubble.hidden=false;bubble.classList.remove('moment-active');void bubble.offsetWidth;bubble.classList.add('moment-active');const glow=$('tableMomentGlow');void glow.offsetWidth;glow.classList.add('glow-active');comicTimer=setTimeout(hideMoment,6500);}
function scheduleComic(i,finishedTable,handNo){if(table===finishedTable&&table.handNo===handNo)showMoment(comicArchive.pages[i].line,comicArchive.pages[i].speaker);}
$('comicOpen').onclick=()=>showComic(comicArchive.pages.length-1);
$('comicPrev').onclick=()=>showComic(comicIndex-1);
$('comicNext').onclick=()=>showComic(comicIndex+1);
$('comicReplay').onclick=()=>showComic(comicIndex);
$('comicBack').onclick=()=>comicDlg.close();
let swipeStart=null;
$('comicPage').addEventListener('touchstart',e=>{swipeStart=e.changedTouches[0].clientX},{passive:true});
$('comicPage').addEventListener('touchend',e=>{if(swipeStart===null)return;const dx=e.changedTouches[0].clientX-swipeStart;swipeStart=null;if(dx< -70&&comicIndex<comicArchive.pages.length-1)showComic(comicIndex+1);if(dx>70&&comicIndex>0)showComic(comicIndex-1)},{passive:true});
comicDlg.addEventListener('close',()=>{if(comicFocus?.isConnected)comicFocus.focus();});
comicCount();
