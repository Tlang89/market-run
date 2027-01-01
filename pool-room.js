function openPoolRoom(club=false){
 if(!empireWinSeen||gameEnded||window.poolRoom||!window.marketStreetStory?.clubComedianAvailable()||!document.querySelector('.overlay'))return false;
 const d=document.createElement('dialog');
 d.style.cssText='width:100%;height:100dvh;max-width:none;max-height:none;background:#110a04;border:none;padding:0';
 const frame=document.createElement('iframe');frame.title='The Comedian • Eight Ball';
 frame.style.cssText='display:block;width:100%;height:100%;border:none';
 let paid=0,settled=false,result=null;
 const maxStake=Math.max(0,Math.min(1000000,Math.floor(cash)));
 const levels=[1,25,100,500,1000,10000,100000,1000000].filter(n=>n<=maxStake);
 window.poolRoom={
  levels,maxStake,
  start(stake){
   if(paid||!Number.isSafeInteger(stake)||stake<1||stake>maxStake||cash<stake||!d.open||gameEnded||!empireWinSeen)return false;
   cash-=stake;
   if(!window.marketStreetStory.claimClubComedian()){cash+=stake;return false}
   paid=stake;return true
  },
  settle(win){
   if(settled)return true;
   if(!paid||!d.open||gameEnded||typeof win!=='boolean')return false;
   if(win)cash+=2*paid;
   if(!saveGame(false)){if(win)cash-=2*paid;return false}
   settled=true;result=win;window.marketMoneyFX?.(win?'win':'loss',frame);
   if(!win)window.marketStreetStory?.grantRedemption('comedian',paid,'side-game');
   log('Eight Ball · '+(win?'Won ':'Lost ')+money(paid)+' against The Comedian.',win?'good':'bad');
   window.marketLegacy?.storyEvent({id:'comedian',outcome:win?'win':'loss'});saveGame(false);
   return true
  },
  close(){
   if(paid&&!settled&&!this.settle(false))return false;
   d.close();d.remove();window.poolRoom=null;
   if(paid){closePanel();renderAll();showPanel('EIGHT BALL','The Comedian.png','<p>'+ (result?'You won ':'The Comedian won ') +money(paid)+' at the table.</p>','<button onclick="closePanel();renderAll()">Keep moving</button>','Street Comic');if(!result)window.offerRedemptionFor?.('comedian')}
   return true;
  }
 };
 d.oncancel=e=>{e.preventDefault();frame.contentDocument?.getElementById('exit')?.click()};
 frame.src='pool.html?run&v=release-17-standing-diamonds';d.append(frame);document.body.append(d);d.showModal();return true
}
