const P=require('../pool-physics.js'),assert=require('node:assert/strict');
const ball=(n,x,y)=>({n,x,y,vx:0,vy:0,out:false});
function run(input,a,speed,side=0,vertical=0){
 const b=input.map(x=>({...x}));P.strike(b[0],a,speed,side,vertical);let events=[],count=0;
 for(;count<12000;count++){const r=P.tick(b);events.push(...r.events);if(!r.moving)break;}
 assert(count<12000,'never stopped');assert(b.every(v=>[v.x,v.y,v.vx,v.vy,v.rx,v.ry,v.side].every(Number.isFinite)));return {balls:b,events,count};
}
let b=[ball(0,180,400),ball(1,180,270)];const a=-Math.PI/2;
let r=run(b,a,600),q=P.predict(b,a,600);assert(r.events[0].type==='ball');assert(q.cue.end.kind==='ball');assert.equal(q.cue.end.hit.n,1);assert.deepEqual(r,run(b,a,600));console.log('Direct',r.count,q.cue.end.kind);
let sidePocket=[ball(0,180,360),ball(1,80,360)];r=run(sidePocket,Math.PI,670);q=P.predict(sidePocket,Math.PI,670);console.log('Pocket',r.events.filter(x=>x.type==='pocket'),q.object.end);assert(r.events.some(x=>x.type==='pocket'&&x.ball===1&&x.pocket===2));assert.equal(q.object.end.kind,'pocket');assert.deepEqual(q.object.end.pocket,[0,360]);
let bank=[ball(0,180,200),ball(1,200,450)];r=run(bank,0,900);assert(r.events.some(x=>x.type==='rail'));q=P.predict(bank,0,900);assert.equal(q.cue.segments[0].kind,'rail');console.log('Bank',r.events.filter(x=>x.type==='rail').slice(0,3),q.cue.segments.length);
let combo=[ball(0,180,440),ball(1,180,330),ball(2,180,210)];r=run(combo,a,850);assert(r.events.some(x=>x.type==='ball'&&x.a===1&&x.b===2));console.log('Combination',r.events.filter(x=>x.type==='ball').slice(0,3));
let split=[ball(0,180,400),ball(1,180,270)];const follow=run(split,a,450,0,1),draw=run(split,a,450,0,-1);console.log('Follow and draw',follow.balls[0].y,draw.balls[0].y);assert(follow.balls[0].y<draw.balls[0].y-10);
let english=[ball(0,180,180)];const plus=run(english,0,500,1,0),minus=run(english,0,500,-1,0);console.log('English',plus.balls[0].y,minus.balls[0].y);assert(Math.abs(plus.balls[0].y-minus.balls[0].y)>5);
let jaw=[ball(0,95,331)];r=run(jaw,Math.PI,420);assert(r.events.some(x=>x.type==='rail'));assert(!r.events.some(x=>x.type==='pocket'));console.log('Jaw',r.events.slice(0,2));
let corner=[ball(0,112,112),ball(1,55,55)];r=run(corner,-3*Math.PI/4,575);console.log('Corner',r.events.filter(x=>x.type==='pocket'));assert(r.events.some(x=>x.type==='pocket'&&x.ball===1&&x.pocket===0));
const escaped=ball(4,-21,220);escaped.vx=-200;let guard=P.tick([escaped]);assert(!escaped.out);assert(escaped.x>=P.R&&escaped.vx>0);assert(!guard.events.some(x=>x.type==='pocket'));console.log('Remote-escape safeguard PASS');console.log('PASS');
