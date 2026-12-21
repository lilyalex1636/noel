import {createHandTurn} from '../src/hand-turn.mjs';
import {test} from 'node:test';
import assert from 'node:assert/strict';

function replay({fps=60,periods=[50],latencies=[14],path=t=>.2+t*.00019}={}){
 const turn=createHandTurn(),steps=[];
 let i=0,next=0;
 for(let frame=0;frame<=fps*2.6;frame++){
  const stamp=frame*1000/fps;
  while(next<=2000 && next+latencies[i%latencies.length]<=stamp+.001){
   turn.sample(path(next),next,false,next+latencies[i%latencies.length]);
   next+=periods[i++%periods.length];
  }
  steps.push(turn.step(stamp,1/fps));
 }
 return steps;
}

test('Steady swipes at different display and camera rates',()=>{
 for(const fps of [30,60,90,120]){
  for(const hz of [12,20,30]){
   const steps=replay({fps,periods:[1000/hz]});
   const rate=.19*6.1;
   const mid=steps.slice(fps*.45,fps*1.95);
   assert.ok(mid.every(step=>Math.abs(step*fps-rate)<rate*.025));
   assert.ok(Math.abs(steps.at(-1))<1e-5);
  }
 }
});
test('Uneven recognition delays and a missed frame do not cause big jumps',()=>{
 const steps=replay({periods:[33,50,33,67,33,50,50,33,100],latencies:[8,17,24,12,17]});
 const mid=steps.slice(30,116);
 const mean=mid.reduce((a,b)=>a+b,0)/mid.length;
 assert.ok(Math.max(...mid)<mean*1.7);
 assert.ok(Math.min(...mid)>0);
});
test('A slower camera worker still yields steady frame-to-frame motion',()=>{
 const steps=replay({periods:[1000/15],latencies:[49,42,57,45]});
 const mid=steps.slice(30,116);
 const mean=mid.reduce((a,b)=>a+b,0)/mid.length;
 assert.ok(mid.every(step=>Math.abs(step/mean-1)<.1));
});
test('Small tracking noise does not move the scene',()=>{
 const steps=replay({path:t=>.5+.002*Math.sin(t)});
 assert.ok(steps.every(d=>d===0));
});
test('Reversing direction, then losing the hand, settles without a second reversal',()=>{
 const steps=replay({path:t=>.2+Math.min(t,2000-t)*.00032});
 assert.ok(steps[58]>0 && steps[70]<0);
 assert.ok(steps.slice(70).every(d=>d<=0));
 assert.ok(Math.abs(steps.at(-1))<1e-5);
});
test('Manual takeover, tracking loss and a changed pose cannot replay old movement',()=>{
 const turn=createHandTurn();
 turn.sample(.3,0);turn.sample(.41,50);
 assert.ok(turn.step(100,1/60)>0);
 turn.reset();
 assert.equal(turn.step(116,1/60),0);
 turn.sample(.2,120);turn.sample(.55,175,true);
 assert.equal(turn.step(250,1/60),0);
 turn.sample(.58,270);turn.sample(.1,720);
 assert.equal(turn.step(800,1/60),0);
});
