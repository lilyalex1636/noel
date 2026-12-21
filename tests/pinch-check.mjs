import assert from 'node:assert/strict';

export async function checkPinch(page,hand,hold){
 const open=()=>page.locator('#lightbox').evaluate(box=>box.open);
 const index=()=>page.evaluate(()=>Array.from(document.querySelectorAll('#grid img'))
  .findIndex(img=>img.src===document.querySelector('#large').src));
 const count=await page.locator('#grid img').count();
 const first=await index();
 assert.ok(first>=0);
 assert.ok(await page.locator('#pinchHint').isVisible());
 await hold('pinch',320);
 // A small finger gap or a single missing frame should keep the preview.
 await hand('pinch',.055);
 await page.evaluate(()=>window.sendHand(null));
 assert.ok(await open());
 assert.equal(await index(),first);
 for(let i=1;i<=2;i++){
  // Release with thumb and index apart. Slide both ways, including a mirrored hand.
  await page.evaluate(async mirror=>{
   const p=Array.from({length:21},()=>({x:.5,y:.6}));
   p[0].y=.85;p[9].y=.56;p[5].x=.45;p[17].x=.56;
   for(const i of [8,12,16,20])p[i-2].y=.48;
   p[8]={x:.26,y:.29};p[4]={x:.24,y:.68};
   for(const dx of [0,.05,.12,.17,.08,0,-.06]){
    window.sendHand(p.map(({x,y})=>({x:(mirror?1-x:x)+dx,y})));
    await new Promise(requestAnimationFrame);
    if(document.querySelector('#spin.on, #lightbox[open]'))throw Error('Open pinch triggered rotation or kept the photo open');
   }
  },i===2);
  assert.equal(await open(),false);
  await hold('pinch',80);
  assert.ok(await open());
  assert.equal(await index(),(first+i)%count);
 }
 await page.waitForTimeout(300);
 await page.evaluate(()=>window.sendHand(null));
 assert.equal(await open(),false);
 await hand('point');await hand('point',.06);
 await page.waitForSelector('#spin.on');
 await page.click('#pinch');
 await hand('palm');
 assert.ok(await open());
 assert.ok(await page.locator('#next').isVisible());
 await page.keyboard.press('Escape');
 await hold('pinch',160);
 assert.ok(await open());
 console.log('Pinch hold, open-pinch swipes, single-finger rotation, re-pinch, tracking loss and manual preview passed');
}

// Watch the whole transition. A check only after gathering misses a brief flash.
export async function checkPalmToFist(page,hold){
 const flashes=await page.evaluate(async()=>{
  const box=document.getElementById('lightbox');
  let opens=0;
  const observer=new MutationObserver(records=>{opens+=records.length});
  observer.observe(box,{attributes:true,attributeFilter:['open']});
  const frame=async(indexY,otherY,thumbX=.49)=>{
   const p=Array.from({length:21},()=>({x:.5,y:.59}));
   p[0].y=.85;p[5].x=.43;p[17].x=.57;
   for(const i of [8,12,16,20]){p[i-2].y=.48;p[i].y=i===8?indexY:otherY}
   p[4]={x:thumbX,y:indexY};
   window.sendHand(p);
   await new Promise(resolve=>setTimeout(resolve,80));
  };
  // Contact starts while the other fingers are still moving into the palm.
  await frame(.44,.29);
  await frame(.46,.34);
  await frame(.48,.39);
  await frame(.50,.44);
  await frame(.52,.49);
  // The fingertips stay close even in the finished fist.
  for(let i=0;i<8;i++)await frame(.60,.60);
  observer.disconnect();
  return opens;
 });
 assert.equal(flashes,0,'Photo flashed during palm-to-fist transition');
 await page.waitForSelector('#gather.on');
 await hold('palm',640);
 await page.waitForSelector('#scatter.on');
 console.log('Palm to closed fist gathered without a photo flash');
}
