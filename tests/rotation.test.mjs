import {test} from 'node:test';
import assert from 'node:assert/strict';
import {createPhotoCycle,spreadLimit,TREE_LIMIT,ALBUM_LIMIT} from '../src/rotation.mjs';
const all=n=>Array.from({length:n},(_,i)=>i);
const TAU=2*Math.PI;

test('A desktop uses 48 orbit slots and a phone uses 28, including landscape',()=>{
 assert.equal(spreadLimit(1366,768),48);
 assert.equal(spreadLimit(390,844),28);
 assert.equal(spreadLimit(844,390),28);
});

for(const size of [25,28,29,48,49,ALBUM_LIMIT]){
 test('Only slots behind the tree change. Full album rotates into view: '+size,()=>{
  const cycle=createPhotoCycle(size),seen=new Set();
  for(let frame=0;frame<2400;frame++){
   const prev=cycle.ids.slice(),depth=i=>Math.cos(TAU*i/TREE_LIMIT+frame*.02);
   assert.equal(cycle.update(frame*.05,0,48,depth,depth),24);
   for(let i=0;i<24;i++){
    if(depth(i)>.4)seen.add(cycle.ids[i]);
    if(prev[i]!==cycle.ids[i])assert.ok(depth(i)<-.45);
   }
  }
  assert.equal(seen.size,size);
 });
 for(const capacity of [28,48])test('Scatter '+size+' photos in '+capacity+' slots, then gather',()=>{
  const cycle=createPhotoCycle(size),seen=new Set(),n=Math.min(capacity,size);
  const pos=()=>cycle.ids.slice(0,n).map((id,i)=>[id,cycle.position(i)]).sort((a,b)=>a[0]-b[0]);
  for(let frame=0;frame<1300;frame++){
   const depth=i=>Math.cos(TAU*i/n+frame*.006),prev=cycle.ids.slice();
   assert.equal(cycle.update(frame*.05,1,capacity,depth,depth),n);
   assert.equal(new Set(cycle.ids).size,size);
   for(let i=0;i<n;i++){
    if(cycle.opacity(i)>.8)seen.add(cycle.ids[i]);
    if(cycle.ids[i]!==prev[i])assert.ok(cycle.opacity(i)<.05);
   }
  }
  assert.equal(seen.size,size);
  const before=pos(),oldTree=new Set(cycle.ids.slice(0,24));
  cycle.update(65,.99,capacity,()=>1,()=>1);
  assert.deepEqual(pos(),before);
  cycle.update(65.1,0,capacity,()=>1,()=>1);
  assert.ok(cycle.ids.slice(0,24).some(id=>!oldTree.has(id)));
  for(let i=0;i<25;i++){
   for(const m of [0,.3,1,.4,1,.9,0]){
    const count=cycle.update(66+i,m,i%2?48:28,()=>0,()=>0);
    assert.equal(new Set(cycle.ids.slice(0,count)).size,count);
    assert.deepEqual(cycle.ids.slice().sort((a,b)=>a-b),all(size));
   }
  }
 });
}
