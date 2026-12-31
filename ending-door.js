/* Final chapter: physically lower the player's chosen casket lid, then reverse
   the original Market Run entrance. Artwork and timings are shared by both views. */
(() => {
  'use strict';
  let closing=false;
  const entrance='startscreen.PNG';
  const closingArt=new Image();closingArt.src=entrance;
  const shapes={
    mahogany:{poly:'3.4% 48.7%,9% 44.8%,21% 42.5%,35% 41.0%,71% 39.2%,83% 39.7%,92% 42%,96.5% 44.1%,95.8% 45.8%,37% 51.4%,10% 51.7%,4% 50.6%',origin:'48% 44.5%',axis:'0.985,-0.17,0',angle:78},
    'black-gold':{poly:'3.5% 48.8%,9% 44.8%,23% 42.4%,36% 40.8%,70% 39.3%,83% 40.0%,92% 42.1%,96.5% 44.3%,95.8% 45.8%,37% 51.5%,10% 51.9%,4% 50.6%',origin:'48% 44.5%',axis:'0.985,-0.17,0',angle:78},
    bronze:{poly:'3.2% 48.8%,10% 44.6%,24% 42.4%,35% 40.9%,72% 39.5%,84% 40.2%,93% 42.2%,96.7% 44.4%,95.8% 45.9%,37% 51.5%,10% 51.7%,4% 50.8%',origin:'48% 44.5%',axis:'0.985,-0.17,0',angle:78},
    oak:{poly:'29% 5.6%,61% 5.6%,72.8% 8.8%,89.8% 69.3%,89% 70.8%,11% 72%,10.8% 68.8%,18.7% 8.8%',origin:'80% 39%',axis:'0.15,0.989,0',angle:81},
    navy:{poly:'30% 5.8%,62% 5.8%,73% 9.3%,89.8% 67.5%,89% 70.6%,11.5% 71.3%,10% 68.4%,19% 9.5%',origin:'80% 39%',axis:'0.15,0.989,0',angle:81},
    walnut:{poly:'30% 5.6%,62% 5.7%,74% 9.2%,90% 65.8%,92% 68.2%,88% 71.0%,11% 71.0%,9% 68.6%,10% 65.7%,18% 9.2%',origin:'81% 39%',axis:'0.15,0.989,0',angle:81}
  };
  const css='.market-door-close{position:fixed;inset:0;z-index:2147483646;background:#000;overflow:hidden;opacity:0;transition:opacity .6s ease;display:block;touch-action:none;overscroll-behavior:none}.market-door-close.visible{opacity:1}.market-door-close .final-entrance{position:absolute;inset:0;width:100%;height:100%;object-fit:cover;object-position:center 54%;transform-origin:70% 62%;transform:scale(1.18);filter:brightness(1.05);transition:transform 1.15s ease,filter 1.15s ease,opacity .6s;opacity:0;pointer-events:none}.market-door-close.entrance-visible .final-entrance{opacity:1}.market-door-close.closed .final-entrance{transform:scale(1);filter:none}.market-door-close .coffin-stage{position:absolute;inset:0;display:grid;place-items:center;background:radial-gradient(ellipse at center,#251a0e,#000 72%);opacity:1;transition:opacity .55s ease}.market-door-close.entrance-visible .coffin-stage{opacity:0}.coffin-art{position:relative;width:min(90vw,44dvh,512px);aspect-ratio:1/2;perspective:1100px;transform:scale(1.08);transition:transform 1.15s ease}.coffin-stage.lowered .coffin-art{transform:scale(1)}.coffin-art img{position:absolute;inset:0;width:100%;height:100%;object-fit:fill;pointer-events:none}.coffin-art .coffin-interior{clip-path:polygon(var(--lid-path))}.coffin-art .coffin-lid{clip-path:polygon(var(--lid-path));transform-origin:var(--hinge);transform:rotate3d(var(--axis),var(--angle));filter:brightness(.83);transition:transform 1.45s cubic-bezier(.22,.72,.25,1),filter 1.45s;backface-visibility:visible}.coffin-stage.lowered .coffin-lid{transform:rotate3d(var(--axis),0deg);filter:none}.coffin-art .coffin-final{opacity:0;transition:opacity .15s ease}.coffin-stage.sealed .coffin-final{opacity:1}.coffin-title{position:absolute;bottom:max(4%,env(safe-area-inset-bottom));left:0;right:0;text-align:center;color:#dcc48b;font:700 13px Georgia,serif;letter-spacing:.2em;text-shadow:0 2px 6px #000}.market-door-close.entrance-visible .coffin-title{opacity:0}@media(prefers-reduced-motion:reduce){.market-door-close,.market-door-close *{transition:none!important;transform:none!important}}';
  window.marketPreloadCasket=function(art){const id=typeof art==='string'?art.match(/casket-([a-z-]+)\.webp$/)?.[1]:null;if(!Object.hasOwn(shapes,id))return;const open=new Image();open.src='extra-scenes/casket-'+id+'-open.webp';};
  const image=(src,cls,alt='')=>{const node=document.createElement('img');node.src=src;node.className=cls;node.alt=alt;return node};
  window.marketCloseDoor=function(onComplete,selected){
    if(closing)return false;closing=true;
    const reduced=window.matchMedia?.('(prefers-reduced-motion: reduce)').matches;
    const style=document.createElement('style');style.textContent=css;document.head.append(style);
    const overlay=document.createElement('div');overlay.className='market-door-close';overlay.setAttribute('role','status');overlay.setAttribute('aria-label','The final chapter is closing');
    const id=typeof selected==='string'?selected.match(/casket-([a-z-]+)\.webp$/)?.[1]:null;
    const shape=Object.hasOwn(shapes,id)?shapes[id]:null;
    let stage=null;
    if(shape){
      const art='extra-scenes/casket-'+id+'.webp',open='extra-scenes/casket-'+id+'-open.webp';
      stage=document.createElement('div');stage.className='coffin-stage';
      const frame=document.createElement('div');frame.className='coffin-art';frame.style.setProperty('--lid-path',shape.poly);frame.style.setProperty('--hinge',shape.origin);frame.style.setProperty('--axis',shape.axis);frame.style.setProperty('--angle',shape.angle+'deg');
      frame.append(image(open,'coffin-base','Selected casket, open'),image(art,'coffin-lid'),image(art,'coffin-final'));
      const title=document.createElement('div');title.className='coffin-title';title.textContent='THE FINAL CHAPTER';
      stage.append(frame,title);overlay.append(stage);
    }
    overlay.append(image(entrance,'final-entrance','The original Market Run entrance'));document.body.append(overlay);
    try {const sound=new Audio(stage?'extra-scenes/casket-close.wav':'extra-scenes/door-close.wav');sound.volume=.7; sound.play().catch(()=>{});}catch{}
    const finish=()=>{overlay.classList.add('closed');setTimeout(()=>{closing=false;try{onComplete?.()}finally{overlay.remove();style.remove()}},reduced?100:1250)};
    const reverse=()=>{overlay.classList.add('entrance-visible');setTimeout(finish,reduced?0:600)};
    requestAnimationFrame(()=>{
      overlay.classList.add('visible');
      if(!stage){reverse();return}
      if(reduced){stage.classList.add('lowered','sealed');setTimeout(reverse,100);return}
      setTimeout(()=>stage.classList.add('lowered'),520);
      setTimeout(()=>stage.classList.add('sealed'),2050);
      setTimeout(reverse,2780);
    });
    return true;
  };
})();
