// Only the render loop consumes angles. Reconstruct a short, continuous path
// from timestamped camera samples, independent of the display refresh rate.
export function createHandTurn(){
 const samples=[];
 const deadBand=.0035;
 let anchor=null,goal=0,applied=0,interval=40,latency=0;
 function reset(){
  anchor=null;goal=applied=latency=0;interval=40;samples.length=0;
 }
 function sample(x,time,rebase=false,received=time){
  const last=samples.at(-1);
  if(!last || time-last.time>230){reset();rebase=true}
  if(rebase || Math.abs(x-anchor)>.22)anchor=x;
  // A sliding dead band ignores tracking noise without accumulating and
  // releasing the entire threshold as a jump on slow swipes.
  const distance=x-anchor;
  const shift=Math.abs(distance)>deadBand+1e-6?distance-Math.sign(distance)*deadBand:0;
  anchor+=shift;
  goal+=shift*6.1;
  // Account for inference time so a slower worker doesn't use up the
  // interpolation window before its result reaches the display.
  const age=Math.max(0,Math.min(75,received-time));
  latency+=(age-latency)*(samples.length ? .14 : 1);
  if(samples.length && time>last.time){
   const gap=Math.min(100,Math.max(16,time-last.time));
   interval+=(gap-interval)*(samples.length===1?1:.18);
  }
  samples.push({time,angle:goal});
  if(samples.length>10)samples.shift();
  return shift!==0;
 }
 function step(stamp,dt){
  if(!samples.length)return 0;
  // Allow a little over one input interval for the next measurement. Lag
  // stays bounded, and a lost hand settles at its last sampled position.
  const cursor=stamp-latency-Math.min(110,Math.max(44,interval*1.28));
  let i=samples.length-1;
  while(i>0 && samples[i].time>cursor)i--;
  const a=samples[i],b=samples[i+1];
  const u=b?Math.max(0,Math.min(1,(cursor-a.time)/Math.max(1,b.time-a.time))):0;
  const target=b?a.angle+(b.angle-a.angle)*u:a.angle;
  const delta=(target-applied)*(-Math.expm1(-dt/.032));
  applied+=delta;
  if(stamp-samples.at(-1).time>400)reset();
  return delta;
 }
 return {sample,step,reset};
}
