export const ALBUM_LIMIT=100, TREE_LIMIT=24;
export const spreadLimit=(w,h)=>w<=730||h<=500||w<h?28:48;

// Keep album IDs separate from mesh positions. The unused end of this
// permutation is a queue, so no replacement is already in the current view.
export function createPhotoCycle(total){
 const ids=Array.from({length:total},(_,i)=>i);
 const seen=new Set(),fades=new Map(),recent=new Set();
 let offset=0,previous=0,limit=0,lastTime=0,countdown=.8,hasGathered=false;
 const replace=(i,n)=>{
  if(n>=total)return;
  ids.push(ids[i]);
  ids[i]=ids.splice(n,1)[0];
 };
 function update(t,m,capacity,treeDepth,spreadDepth){
  const n=Math.min(total,capacity);
  const dt=Math.max(0,Math.min(.1,t-lastTime));
  lastTime=t;
  if(limit!==n){limit=n;offset%=n;fades.clear();recent.clear()}
  if(m===0){
   if(previous>0)hasGathered=true;
   offset=0;
   fades.clear();
   for(let i=0;i<TREE_LIMIT;i++){
    const depth=treeDepth(i);
    if(depth<-.45&&seen.delete(i)){
     // Only change a photo that has actually turned away from the viewer.
     replace(i,TREE_LIMIT);
    }
    if(depth>.2)seen.add(i);
   }
  }else{
   if(previous===0){
    // Pull fresh extras into the next burst without touching the tree.
    if(hasGathered)for(let i=TREE_LIMIT;i<n;i++)replace(i,n);
    seen.clear();
   }
   if(previous===1&&m<1){
    // Rotate the assignments and their matching orbit coordinates together.
    // Different photos return to the tree with no jump at the turn-around.
    const step=Math.min(TREE_LIMIT,Math.ceil(n/2));
    const moved=ids.splice(0,step);
    ids.splice(n-step,0,...moved);
    recent.clear();
    offset=(offset+step)%n;
   }
   if(m===1&&total>n){
    countdown-=dt;
    if(countdown<=0){
     countdown=1.15;
     const far=Array.from({length:n},(_,i)=>i)
      .filter(i=>!recent.has(i)).sort((a,b)=>spreadDepth(position(a))-spreadDepth(position(b)));
     for(const i of far.slice(0,Math.min(total-n,n>28?3:2))){
      fades.set(i,0);recent.add(i);
     }
     while(recent.size>Math.floor(n/3))recent.delete(recent.values().next().value);
    }
    for(const [i,age] of fades){
     const next=age+dt;
     if(age<.5&&next>=.5)replace(i,n);
     if(next>=1)fades.delete(i);else fades.set(i,next);
    }
   }else{fades.clear();countdown=.8}
  }
  previous=m;
  return m===0?TREE_LIMIT:n;
 }
 function position(i){return (offset+i)%limit}
 function opacity(i){
  if(!fades.has(i))return 1;
  const f=Math.abs(fades.get(i)*2-1);
  return f*f*(3-2*f);
 }
 return {ids,position,opacity,update};
}

// Keep a small displacement per orbit so neighboring photos slide around
// one another at the edges instead of stacking up in the same column.
export function createOrbits(){
 const slots=[];
 let last=0;
 return function arrange(n,narrow,width,height,t,angle){
  const bands=Math.ceil(n/(narrow?4:8));
  const step=height*(narrow ? .70 : .73)/bands;
  const size=Math.min(narrow?134:100,step*.74,width/(narrow?6:13));
  const decay=Math.exp(-Math.max(0,t-last)*3.5);
  last=t;
  slots.length=n;
  for(let i=0;i<n;i++){
   const a=slots[i]??={dx:0,dy:0};
   const row=i%bands,count=Math.ceil((n-row)/bands);
   a.ring=angle+row*1.91+.22*Math.sin(row*2.2)+TAU*Math.floor(i/bands)/count;
   a.depth=Math.cos(a.ring);
   const across=Math.asin(.92*Math.sin(a.ring))/Math.asin(.92);
   a.x=width*(.407+.017*Math.sin(row*5))*across;
   a.y=step*((bands-1)*.5-row+.33*a.depth+.056*Math.sin(t*.65+i));
   a.size=size*(.96+.11*a.depth);
   a.dx*=decay;a.dy*=decay;
  }
  for(let pass=0;pass<4;pass++){
   for(let i=0;i<n;i++){
    const a=slots[i];
    for(let j=0;j<i;j++){
     const b=slots[j];
     const x=a.x+a.dx-b.x-b.dx,y=a.y+a.dy-b.y-b.dy;
     const gap=(a.size+b.size)*.56;
     if(Math.abs(x)>=gap||Math.abs(y)>=gap)continue;
     const r=Math.hypot(x,y);
     if(r>=gap)continue;
     const strength=(gap-r)*.5/Math.max(r,.001);
     a.dx+=x*strength;a.dy+=y*strength;
     b.dx-=x*strength;b.dy-=y*strength;
    }
   }
   for(const a of slots){
    const xMax=width*.475-a.size*.5;
    const yMax=height*(narrow ? .36 : .38)-a.size*.46;
    a.dx=Math.max(-xMax-a.x,Math.min(a.dx,xMax-a.x));
    a.dy=Math.max(-yMax-a.y,Math.min(a.dy,yMax-a.y));
   }
  }
  return slots;
 };
}
const TAU=Math.PI*2;
