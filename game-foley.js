/* Original synthesized non-musical Foley. Never modifies the existing score. */
(function(root){
'use strict';
let ctx=null,muted=false,engine=null,signalTimer=null,trafficTimer=null,cabWanted=false,stopSequence=0;
function get(){try{if(!ctx){const AC=root.AudioContext||root.webkitAudioContext;if(!AC)return null;ctx=new AC()}if(ctx.state==='suspended')ctx.resume().catch(()=>{});return ctx}catch{return null}}
function burst({duration=.13,volume=.05,frequency=1800,type='bandpass',delay=0}={}){
 const c=get();if(!c||muted)return;
 try{let b=c.createBuffer(1,Math.ceil(c.sampleRate*duration),c.sampleRate),d=b.getChannelData(0);for(let i=0;i<d.length;i++){let x=i/d.length;d[i]=(Math.random()*2-1)*Math.sin(Math.PI*x)**.7*(.65+.35*Math.sin(x*90));}
 let s=c.createBufferSource(),f=c.createBiquadFilter(),g=c.createGain(),t=c.currentTime+delay;f.type=type;f.frequency.value=frequency;f.Q.value=.65;g.gain.value=volume;s.buffer=b;s.connect(f);f.connect(g);g.connect(c.destination);s.start(t);s.stop(t+duration+.01)}catch{}
}
function tap({frequency=1800,volume=.022,duration=.035,delay=0,type='triangle'}={}){
 const c=get();if(!c||muted)return;try{const t=c.currentTime+delay,o=c.createOscillator(),g=c.createGain();o.type=type;o.frequency.setValueAtTime(frequency,t);o.frequency.exponentialRampToValueAtTime(Math.max(60,frequency*.6),t+duration);g.gain.setValueAtTime(.0001,t);g.gain.exponentialRampToValueAtTime(volume,t+.004);g.gain.exponentialRampToValueAtTime(.0001,t+duration);o.connect(g);g.connect(c.destination);o.start(t);o.stop(t+duration+.01)}catch{}
}
function cards(kind='deal',count=1){if(muted)return;get();for(let i=0;i<Math.min(5,count);i++){const delay=i*.085;burst({duration:kind==='lift'?.17:.22,volume:.045,frequency:kind==='lift'?2600:1500,delay});tap({frequency:kind==='fold'?550:850,volume:.018,duration:.026,delay:delay+.105})}}
function chips(count=2){if(muted)return;get();for(let i=0;i<Math.max(1,Math.min(5,count));i++){let delay=i*.07;tap({frequency:1420+Math.random()*750,volume:.022,duration:.055,delay});burst({duration:.025,volume:.043,frequency:3000,delay})}}
function cabBegin(){const c=get();if(!c||muted||engine)return;
 try{const size=Math.floor(c.sampleRate*4),buff=c.createBuffer(1,size,c.sampleRate),d=buff.getChannelData(0);let low=0;for(let i=0;i<size;i++){const t=i/c.sampleRate;low=.985*low+.015*(Math.random()*2-1);const pulse=Math.sin(2*Math.PI*36*t+.5*Math.sin(2*Math.PI*.5*t));const rumble=.58*pulse+.16*Math.sin(2*Math.PI*72*t)+.08*Math.sin(2*Math.PI*108*t)+.18*low;d[i]=rumble*.65}
 const src=c.createBufferSource(),filter=c.createBiquadFilter(),gain=c.createGain();src.buffer=buff;src.loop=true;filter.type='lowpass';filter.frequency.value=360;let now=c.currentTime;gain.gain.setValueAtTime(.0001,now);gain.gain.linearRampToValueAtTime(.065,now+.25);src.connect(filter);filter.connect(gain);gain.connect(c.destination);src.start();engine={src,gain};burst({duration:.32,frequency:240,volume:.075,type:'lowpass'});tap({frequency:510,volume:.03,duration:.09});
 let n=0;signalTimer=setInterval(()=>{if(!engine||n++>=5){clearInterval(signalTimer);signalTimer=null;return}tap({frequency:n%2?1200:750,volume:.018,duration:.035});burst({duration:.028,frequency:1600,volume:.025})},530);
 trafficTimer=setInterval(()=>{if(engine)burst({duration:1.15,volume:.018,frequency:560,type:'lowpass'})},2600);
 }catch{}
}
function cabEnd(){clearInterval(signalTimer);clearInterval(trafficTimer);signalTimer=trafficTimer=null;if(!engine)return;const e=engine;engine=null;try{const now=ctx.currentTime;e.gain.gain.cancelScheduledValues(now);e.gain.gain.setTargetAtTime(.0001,now,.045);e.src.stop(now+.24)}catch{}}
function cab(on){cabWanted=!!on;if(on&&!muted&&!root.document?.hidden)cabBegin();else cabEnd()}
function setMuted(value){muted=!!value;if(muted)cabEnd();else if(cabWanted)cab(true)}
function state(){return {muted,cabActive:!!engine,cabWanted}}
root.GameFoley={unlock:get,cards,chips,cab,setMuted,state};
if(root.document){root.document.addEventListener('visibilitychange',()=>{if(root.document.hidden)cabEnd();else if(cabWanted&&!muted)cabBegin()});root.addEventListener('pagehide',cabEnd);}
})(typeof window==='undefined'?globalThis:window);
