// Use the palm as a scale reference, regardless of hand size or handedness.
function handPose(p,aspect,previous){
 const dist=(a,b)=>Math.hypot((p[a].x-p[b].x)*aspect,p[a].y-p[b].y);
 const width=Math.max(dist(5,17),dist(0,9)*.76);
 const extended=[8,12,16,20].map(i=>dist(i,0)>dist(i-2,0)*1.15);
 const n=extended.filter(Boolean).length;
 const ratio=dist(4,8)/width;
 let type='';
 if(ratio<.32){
  // A fist can put both tips together against the palm. A deliberate pinch
  // meets beyond the knuckles or off to the side of the index knuckle.
  const reach=dist(8,0),palm=dist(9,0);
  const outside=reach>palm+.12*width||
   (reach>.92*palm&&dist(8,5)>.60*width&&dist(8,9)>.80*width);
  if(outside){
   const otherReach=(dist(12,0)+dist(16,0)+dist(20,0))/(3*width);
   return {type:'pinch',ratio,indexReach:reach/width,otherReach};
  }
  type=n===0?'fist':'closing';
 }else if(n>=3)type='palm';
 else if(n===0)type='fist';
 else{
  // The thumb tip moves away from both knuckles when opening a pinch.
  // Require a clearer tuck before re-enabling swipes to avoid jitter.
  const opening=previous==='pinch'||previous==='openPinch';
  const thumbOut=dist(4,5)>width*(opening ? .48 : .65)&&dist(4,9)>width*(opening ? .58 : .74);
  if(thumbOut)type='openPinch';
  else if(n===1&&extended[0])type='point';
 }
 return {type,ratio};
}

// Measure the whole closing motion, not just the distance between two tips.
export function createHandPose(){
 let contact=null;
 return function readHand(p,aspect,previous,time){
  const result=handPose(p,aspect,previous);
  if(result.type!=='pinch'){
   contact=null;
   return result;
  }
  const {indexReach,otherReach}=result;
  // Compare against the start of contact so a slow curl also cancels it.
  if(!contact||previous!=='pinch'||time-contact.last>230||
     contact.indexReach-indexReach>.10||contact.otherReach-otherReach>.12){
   contact={indexReach,otherReach,start:time,delay:previous==='openPinch'?70:150};
  }
  contact.last=time;
  result.pinchReady=time-contact.start>=contact.delay;
  return result;
 };
}
