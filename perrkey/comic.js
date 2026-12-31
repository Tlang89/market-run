(function(root){
'use strict';
const KEY='perrkey-comic-journal-v1';
const names=['High card','Pair','Two pair','Three of a kind','Straight','Flush','Full house','Four of a kind','Straight flush'];
const dollars=n=>'$'+Number(n).toLocaleString('en-US');
const cloneCards=list=>(list||[]).map(({r,s})=>({r,s}));
function outcome(table){
 const {result:r}=table;if(!r)return null;
 const won=r.winner===0,split=r.winner===-1,fold=r.reason==='fold';
 const title=split?'Dead heat':won?'The pot slides your way':'Perrkey takes the pot';
 const caption=split?'Two equal hands. The dealer divides '+dollars(r.pot)+' between you.':(won?'You':'Perrkey')+' collect'+(won?'':'s')+' the '+dollars(r.pot)+' pot'+(fold?' after '+(won?'Perrkey folds.':'you fold.'):' at the showdown.');
 const reaction=table.storyResult||['Perrkey',split?'Split it.':won?'Nice hand.':'Another?'];return {type:'outcome',title,hand:table.handNo,caption,speaker:reaction[0],line:'“'+reaction[1]+'”',player:cloneCards(table.dealt[0]),board:cloneCards(table.board),opponent:fold?[]:cloneCards(table.dealt[1]),winner:r.winner,pot:r.pot,reason:r.reason,rank:r.ranks?names[r.ranks[0][0]]:null,herRank:r.ranks?names[r.ranks[1][0]]:null};
}
function dialogue(table,topic,lines){
 return {type:'dialogue',title:({texas:'A little Texas history',stakes:'What’s on the table',hustle:'Word on the street',jesse:'Cake Jaw Jesse'})[topic]||'Table talk',hand:table.handNo,caption:'A quiet moment between decisions.',speaker:'Perrkey',question:lines[0].replace(/^You: /,''),line:lines[1].replace(/^Perrkey: /,''),player:cloneCards(table.dealt[0]),board:cloneCards(table.board),opponent:[]};
}
function open(storage){
 let pages=[];try{const saved=JSON.parse(storage?.getItem(KEY)||'[]');if(Array.isArray(saved))pages=saved.filter(p=>p&&typeof p.title==='string'&&['outcome','dialogue'].includes(p.type));}catch{}
 return {pages,add(page){pages.push(page);try{storage?.setItem(KEY,JSON.stringify(pages))}catch{}return pages.length-1}};
}
const api={outcome,dialogue,open};if(typeof module!=='undefined')module.exports=api;else root.PerrkeyComic=api;
})(typeof window==='undefined'?globalThis:window);
