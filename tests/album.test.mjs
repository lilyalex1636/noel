import {chromium} from 'playwright';
import {fileURLToPath,pathToFileURL} from 'node:url';
import {resolve} from 'node:path';
import assert from 'node:assert/strict';
import {existsSync,mkdtempSync,rmSync,statSync} from 'node:fs';
import {tmpdir} from 'node:os';
process.chdir(fileURLToPath(new URL('../',import.meta.url)));
const browser=await chromium.launch({executablePath:process.env.CHROMIUM_PATH || undefined,args:['--use-fake-device-for-media-stream','--use-fake-ui-for-media-stream','--enable-unsafe-swiftshader']});
const dir=mkdtempSync(tmpdir()+'/album-');
try{
 const page=await browser.newPage({viewport:{width:1366,height:768},reducedMotion:'reduce'});
 page.setDefaultTimeout(60000);
 await page.context().setOffline(true);
 const errors=[];
 page.on('pageerror',e=>errors.push(String(e)));
 await page.addInitScript(()=>{
  const Base=window.Worker;
  window.Worker=class extends Base{
   set onmessage(fn){
    window.sendHand=hand=>fn({data:{hand}});
    super.onmessage=e=>{if(e.data.ready||e.data.error)fn(e)}
   }
  }
 });
 await page.goto(pathToFileURL(resolve('noel.html')).href);
 await page.click('#receive');
 await page.emulateMedia({reducedMotion:'no-preference'});
 const shot=async name=>page.screenshot({path:'test-results/noel-100-'+name+'.png'});
 await page.evaluate(async()=>{
  const photos=Array.from(document.querySelectorAll('#grid img'));
  await Promise.all(photos.map(photo=>photo.decode()));
  const data=new DataTransfer(),canvas=document.createElement('canvas');
  data.items.add(new File(['broken'],'not-a-photo.jpg',{type:'image/jpeg'}));
  for(let i=0;i<102;i++){
   canvas.width=i===0?3200:480;canvas.height=i===0?2400:400;
   const g=canvas.getContext('2d');
   g.scale(canvas.width/480,canvas.height/400);
   g.drawImage(photos[i%22],0,0,480,400);
   g.fillStyle='#2a08049c';g.fillRect(0,0,480,400);
   g.fillStyle='#fff2d1';g.font='bold 148px serif';g.textAlign='center';
   g.fillText(i+1,240,258);
   const blob=await new Promise(r=>canvas.toBlob(r,'image/jpeg',.95));
   data.items.add(new File([blob],i+'.jpg',{type:'image/jpeg'}));
  }
  window.batch=Array.from(data.files);
  const input=document.getElementById('files');
  input.files=data.files;input.dispatchEvent(new Event('change'));
  document.getElementById('cancelImport').click();
 });
 await page.waitForSelector('#importing',{state:'hidden'});
 assert.equal(await page.locator('#grid img').count(),22);
 await page.evaluate(()=>{
  const input=document.getElementById('files');
  const dt=new DataTransfer();for(const file of batch)dt.items.add(file);input.files=dt.files;input.dispatchEvent(new Event('change'));
 });
 await page.waitForSelector('#importing',{state:'hidden'});
 console.log('Upload status',await page.locator('#notice').textContent(),errors);
 assert.equal(await page.locator('#count span').textContent(),'100 / 100');
 const result=await page.locator('#notice').textContent();
 console.log(result);
 assert.match(result,/1 张无法读取/);assert.match(result,/2 张未添加/);
 assert.equal(await page.locator('#grid img').evaluateAll(els=>new Set(els.map(el=>el.src)).size),100);
 await page.click('#upload');assert.ok(await page.locator('#pick').isDisabled());
 await shot('album');
 await page.locator('#grid img').first().click();
 await page.locator('#large').evaluate(el=>el.decode());
 assert.equal(await page.locator('#large').evaluate(el=>el.naturalWidth),1600);
 await page.keyboard.press('Escape');
 await page.click('#cam');await page.waitForSelector('#cam.live');
 const seen=await page.evaluate(()=>{
  const now=performance.now.bind(performance);let clock=now();
  performance.now=()=>clock;
  const hand=Array.from({length:21},()=>({x:.5,y:.59}));
  hand[0].y=.85;hand[5].x=.43;hand[17].x=.57;
  for(const i of [8,12,16,20]){hand[i-2].y=.48;hand[i].y=.25}
  hand[8].y=.45;
  const opened=[],large=document.querySelector('#large'),box=document.querySelector('#lightbox');
  for(let i=0;i<101;i++){
   hand[4]={x:.49,y:.45};clock+=40;sendHand(hand);clock+=170;sendHand(hand);
   if(!box.open)throw Error('pinch failed '+i);
   opened.push(large.src);
   hand[4]={x:.3,y:.54};clock+=40;sendHand(hand);
   if(box.open)throw Error('release failed '+i);
  }
  performance.now=now;
  window.pinches=opened;
  return [new Set(opened).size,opened.at(-1)===opened[0]];
 });
 assert.deepEqual(seen,[100,true]);console.log('101 pinches, 100 unique, correct wrap');
 await page.click('#cam');await page.waitForTimeout(1100);
 await shot('tree');await page.click('#scatter');
 await page.waitForFunction(()=>document.getElementById('signature').style.opacity==='0');
 await page.waitForTimeout(1400);await shot('scatter');
 await page.setViewportSize({width:390,height:844});await page.waitForTimeout(1000);
 await shot('phone');await page.click('#gather');await page.waitForTimeout(2450);
 await shot('phone-tree');
 await page.setViewportSize({width:1280,height:720});
 await page.click('#settings');
 const downloading=page.waitForEvent('download');await page.click('#exportGift');
 const file=resolve(dir,'gift.html');
 await (await downloading).saveAs(file);
 console.log('Exported bytes',statSync(file).size);
 await page.keyboard.press('Escape');
 await page.click('#count');await page.locator('#grid button').last().click();
 assert.equal(await page.locator('#count span').textContent(),'99 / 100');
 assert.ok(await page.locator('#pick').isEnabled());
 await page.evaluate(()=>{
  const dt=new DataTransfer();dt.items.add(batch[101]);dt.items.add(batch[102]);
  const files=document.getElementById('files');files.files=dt.files;files.dispatchEvent(new Event('change'));
 });
 await page.waitForSelector('#importing',{state:'hidden'});
 assert.equal(await page.locator('#count span').textContent(),'100 / 100');
 assert.match(await page.locator('#feedback').textContent(),/1 张未添加/);
 const gift=await browser.newPage({reducedMotion:'reduce'});
 gift.on('pageerror',e=>errors.push(String(e)));
 await gift.context().setOffline(true);await gift.goto(pathToFileURL(file).href);
 await gift.click('#receive',{timeout:60000});
 assert.equal(await gift.locator('#grid img').count(),100);
 const urls=await gift.evaluate(()=>JSON.parse(document.querySelector('#personal').textContent).photos);
 assert.ok(await page.evaluate(urls=>pinches.every((url,i)=>url===urls[(i+1)%100]),urls));
 await gift.click('#count');await gift.locator('#grid img').last().click();
 assert.equal(await gift.locator('#large').getAttribute('src'),urls[99]);
 assert.deepEqual(errors,[]);
 console.log('Capacity, cancel, resize, deletion, refill, offline export and all 100 IDs passed');
}finally{await browser.close();rmSync(dir,{recursive:true,force:true})}
