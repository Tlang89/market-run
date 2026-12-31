// Public practice links follow the same title rule as the in-game arcade.
// Keep the owner's private playtest links independent of their main save.
(()=>{
 if(location.hostname!=='tlang89.github.io')return;
 try{
   if(window.top.marketPokerBridge?.unlocked())return;
   if(window===window.top&&JSON.parse(localStorage.getItem('pusher_lifetime_save_v3_final_lifetime'))?.empireWinSeen===true)return;
 }catch{}
 location.replace(new URL('./',document.currentScript.src).href);
})();
