/* Market Run protected rollout: combat launches only from normal encounters; the separate test lab stays OFF. */
(() => {
  "use strict";
  // Turn enabled off to restore the original encounter behavior.
  // lab stays false unless a separate, explicit testing-only build is desired.
  const feature = Object.freeze({enabled: true, lab: false, assetRoot: './'});
  if (!feature.enabled) return;
  const base = new URL("./", document.currentScript.src);
  Object.defineProperty(window,"PUSHER_COMBAT_CONFIG",{value:feature,configurable:false});
  // Load only at activation. Disabled builds never fetch any combat art or scripts.
  const load = (name) => new Promise((resolve,reject)=>{
    const script=document.createElement("script");
    script.src=new URL(name,base).href;
    script.onload=resolve;script.onerror=()=>reject(new Error("Combat asset unavailable: "+name));
    document.head.append(script);
  });
  const styles=new Promise((resolve,reject)=>{
    const style=document.createElement("link");
    style.rel="stylesheet";style.href=new URL("street-fights.css?v=beta-combat-repair-20261229",base).href;
    style.onload=resolve;style.onerror=()=>reject(new Error("Combat stylesheet unavailable"));
    document.head.append(style);
  });
  styles.then(()=>load("combat-poses.js")).then(()=>load("street-fights.js?v=beta-combat-repair-20261229")).catch(error=>console.warn("Street Fights is unavailable; original encounters remain:",error.message));
})();
