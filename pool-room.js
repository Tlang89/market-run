function openPoolRoom(club=false){
 if(!empireWinSeen||gameEnded||window.poolRoom||!document.querySelector('.overlay'))return;
 const d=document.createElement('dialog');
 d.style.cssText='width:100%;height:100dvh;max-width:none;max-height:none;background:#110a04;border:none;padding:0';
 const frame=document.createElement('iframe');frame.title='The Comedian • Eight Ball';
 frame.style.cssText='display:block;width:100%;height:100%;border:none';
 let paid=0,settled=false;
 const levels=[25,100,500].filter((n,i)=>cash>=n&&(!i||blocksOwned>=(i===1?1:3)||cash+bank>=100000));
 window.poolRoom={
  levels,
  start(stake){
   if(paid||!levels.includes(stake)||cash<stake||!d.open)return false;
   cash-=stake;
   if(!(club?window.marketStreetStory.claimClubComedian():saveGame(false))){cash+=stake;return false}
   paid=stake;return true
  },
  settle(win){
   if(!paid||settled)return settled;
   if(win)cash+=2*paid;
   if(!saveGame(false)){if(win)cash-=2*paid;return false}
   settled=true;
   if(!win)window.marketStreetStory?.grantRedemption('comedian',paid,'side-game');
   log('Eight Ball · '+(win?'Won ':'Lost ')+money(paid)+' against The Comedian.',win?'good':'bad');
   return true
  },
  close(){
   if(paid&&!settled)this.settle(false);
   d.close();d.remove();window.poolRoom=null;
   if(paid){closePanel();renderAll();if(!settled)return}
  }
 };
 d.oncancel=e=>{e.preventDefault();frame.contentDocument?.getElementById('exit')?.click()};
 frame.src='pool.html?run';d.append(frame);document.body.append(d);d.showModal()
}
