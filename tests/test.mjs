import {checkPinch,checkPalmToFist} from './pinch-check.mjs';
import {fileURLToPath} from 'node:url';
process.chdir(fileURLToPath(new URL('../', import.meta.url)));
import {chromium} from 'playwright';
import {pathToFileURL} from 'node:url';
import {resolve} from 'node:path';
import assert from 'node:assert/strict';
import {existsSync,mkdtempSync,rmSync} from 'node:fs';
import {tmpdir} from 'node:os';
const browser=await chromium.launch({executablePath:process.env.CHROMIUM_PATH || undefined,args:['--use-fake-device-for-media-stream','--use-fake-ui-for-media-stream','--enable-unsafe-swiftshader']});
try{
const page=await browser.newPage({viewport:{width:1672,height:941}});
page.setDefaultTimeout(18000);
const errors=[];
page.on('pageerror',e=>errors.push(e));page.on('console',msg=>{if(msg.type()==='error'&&!msg.text().startsWith('INFO:')){errors.push(msg.text().slice(0,500));console.log(errors.at(-1))}});
await page.addInitScript(()=>{
 const media=navigator.mediaDevices;
 const getMedia=media.getUserMedia.bind(media);
 window.cameraRequests=0;
 media.getUserMedia=options=>{window.cameraRequests++;return getMedia(options)};
 const Base=window.Worker;
 window.Worker=class extends Base{
  set onmessage(fn){
   window.sendHand=hand=>fn({data:{hand}});
   window.trackedFrames=[];
   super.onmessage=e=>{
    if(Number.isFinite(e.data.now))window.trackedFrames.push(e.data.now);
    if(!window.fake||e.data.ready||e.data.error)fn(e)
   }
  }
 }
});
await page.context().setOffline(true);
await page.goto(pathToFileURL(resolve('noel.html')).href);
const shot=async name=>{await page.waitForTimeout(520);await page.screenshot({path:'test-results/noel-'+name+'.png'})};
await page.waitForSelector('#receive:enabled');
assert.equal(await page.locator('main').getAttribute('inert'),'');
await shot('welcome');
await page.click('#receive');
await page.waitForSelector('#welcome',{state:'detached'});
assert.equal(await page.locator('main').getAttribute('inert'),null);
assert.equal(await page.locator('#cam').innerText(),'开启手势');
console.log('Gift opening passed');
assert.ok(await page.locator('#fireworks').isChecked());
assert.ok(await page.locator('#showWishes').isChecked());
await shot('a');
assert.equal(await page.locator('#grid img').count(),22);
assert.equal(await page.locator('#grid img').evaluateAll(imgs=>new Set(imgs.map(img=>img.src)).size),22);
await page.mouse.click(741,337);
await page.waitForSelector('#lightbox[open]');
await page.keyboard.press('Escape');
console.log('Direct photo click passed');
assert.equal(await page.locator('#message').textContent(),'愿你平安喜乐\n圣诞快乐');
await page.click('#write');
const greeting='祝大家圣诞快乐\n愿我们岁岁年年都在一起';
await page.fill('#letter',greeting);
assert.equal(await page.locator('#previewText').textContent(),greeting);
await shot('edit');
await page.click('#cancelWish');
assert.equal(await page.locator('#message').textContent(),'愿你平安喜乐\n圣诞快乐');
await page.click('#write');
await page.fill('#letter',greeting);
await page.click('#saveWish');
assert.equal(await page.locator('#message').textContent(),greeting);
await page.click('#pinch');
const caption=await page.locator('#photoWord').innerText();
assert.match(caption,/^愿你 · ..$/);
await page.click('#next');
assert.notEqual(await page.locator('#photoWord').innerText(),caption);
await page.keyboard.press('Escape');
console.log('Live preview, cancellation, multiline greeting and captions passed');
await page.click('#cam');
await page.waitForSelector('#cam.live');
console.log('Offline hand model connected');
await page.waitForFunction(()=>window.trackedFrames.length>=6);
const frames=await page.evaluate(()=>window.trackedFrames);
assert.ok(frames.slice(1).every((t,i)=>t>frames[i]));
console.log('Timestamped frames returned from camera worker');
await page.click('#scatter');
await page.click('#settings');
await page.keyboard.press('Escape');
await page.waitForSelector('#preferences',{state:'hidden'});
await page.click('#settings');
await shot('settings');
const fireworks=page.getByRole('switch',{name:'聚合时显示烟花'});
const wishes=page.getByRole('switch',{name:'显示中文祝福语'});
const toolbar=page.getByRole('switch',{name:'显示工具栏和照片数量'});
const hints=page.getByRole('switch',{name:'显示底部手势提示'});
async function checkBars(p,showToolbar,showHints){
 for(const id of ['h1','#cam','#write','#upload','#count']){
  assert.equal(await p.locator(id).isVisible(),showToolbar,id);
 }
 assert.equal(await p.locator('nav').isVisible(),showHints);
 assert.ok(await p.locator('#settings').isVisible());
}
await checkBars(page,true,true);
await toolbar.uncheck();
await checkBars(page,false,true);
assert.ok(await page.locator('#full').isHidden());
await hints.uncheck();
await checkBars(page,false,false);
await toolbar.check();
await checkBars(page,true,false);
await hints.check();
assert.ok(await wishes.isChecked());
await fireworks.click();
assert.equal(await page.locator('#fireworks').isChecked(),false);
await fireworks.click();
await wishes.uncheck();
assert.ok(await page.locator('#skyWords').isHidden());
assert.ok(await page.locator('#fireworks').isChecked());
await page.click('#replay');
await page.waitForSelector('#receive:enabled');
assert.equal(await page.locator('main').evaluate(el=>el.inert),true);
await shot('replay');
const paused=await page.evaluate(()=>window.trackedFrames.length);
await page.keyboard.press('Space');
await page.waitForSelector('#welcome',{state:'detached'});
await page.waitForSelector('#gather.on');
assert.equal(await page.locator('dialog[open]').count(),0);
assert.equal(await page.locator('#cam.live').innerText(),'手势已连接');
await page.waitForFunction(count=>window.trackedFrames.length>count,paused);
assert.equal(await page.evaluate(()=>window.cameraRequests),1);
console.log('Replay resumed camera frames without a second permission request');
assert.ok(await page.locator('#signature').isVisible());
assert.ok(await page.locator('#dedication').isHidden());
await page.click('#pinch');
assert.ok(await page.locator('#photoWord').isHidden());
await page.keyboard.press('Escape');
await page.click('#settings');
await wishes.check();
await page.keyboard.press('Escape');
assert.ok(await page.locator('#skyWords').isVisible());
assert.ok(await page.locator('#message').isVisible());
assert.equal(await page.locator('#message').textContent(),greeting);
console.log('Chinese wishes toggle preserved the French signature and saved greeting');
await page.evaluate(()=>window.fake=true);
async function hand(pose,offset=0){
 await page.evaluate(({pose,offset})=>{
  const p=Array.from({length:21},()=>({x:.5,y:.59}));
  p[0].y=.85;p[9].y=.59;p[5].x=.43;p[17].x=.57;
  for(const i of [8,12,16,20]){p[i-2].y=.48;p[i].y=pose==='palm'||pose==='pinch'||(pose==='point'&&i===8)?.25:.6}
  p[8].x+=offset;p[4]={x:.3,y:.54};
  if(pose==='point')p[4]={x:.48,y:.56};
  if(pose==='pinch'){p[8].y=.45;p[4]={x:.49,y:.45}}
  window.sendHand(p);
 },{pose,offset});
}
async function hold(pose,ms){
 for(let i=0;i<=ms;i+=80){await hand(pose);await page.waitForTimeout(80)}
}
await hand('point');await hand('point',.07);await page.waitForSelector('#spin.on');await shot('turned');
await hold('palm',640);await page.waitForSelector('#scatter.on');
await checkPalmToFist(page,hold);
await page.waitForTimeout(2700);await shot('b');
await hand('point');await hand('point',-.07);await page.waitForSelector('#spin.on');
await hold('pinch',160);await page.waitForSelector('#lightbox[open]');await shot('c');
await checkPinch(page,hand,hold);
await page.waitForTimeout(600);await hold('fist',480);await page.waitForSelector('#gather.on');
console.log('Landmark sequence passed');
await page.click('#cam');await page.waitForTimeout(1600);
await page.setInputFiles('#files',['assets/decor.png','assets/tree.png']);await page.waitForFunction(()=>document.querySelector('#count').innerText.includes('02'));
await page.click('#settings');
await page.click('#replay');
await page.click('#receive');
await page.waitForSelector('#welcome',{state:'detached'});
assert.equal(await page.locator('#grid img').count(),2);
assert.equal(await page.locator('#cam').innerText(),'开启手势');
assert.equal(await page.evaluate(()=>window.cameraRequests),1);
console.log('Second replay retained uploads and left camera off');
assert.equal(await page.locator('#message').textContent(),greeting);
await page.click('#settings');
const dir=mkdtempSync(tmpdir()+'/noel-card-');
try{
 await wishes.uncheck();
 await toolbar.uncheck();
 await hints.uncheck();
 const downloading=page.waitForEvent('download');
 await page.click('#exportGift');
 const download=await downloading;
 const copy=resolve(dir,'noel.html');
 await download.saveAs(copy);
 await page.keyboard.press('Escape');
 const gift=await browser.newPage();await gift.context().setOffline(true);
 gift.on('pageerror',e=>errors.push(e));
 await gift.emulateMedia({reducedMotion:'reduce'});
 await gift.goto(pathToFileURL(copy).href);
 await gift.waitForSelector('#receive:enabled',{timeout:15000});
 await gift.click('#receive');
 assert.equal(await gift.locator('#message').textContent(),greeting);
 assert.ok(await gift.locator('#message').isHidden());
 await checkBars(gift,false,false);
 await gift.click('#settings');
 await gift.locator('#showToolbar').check();
 await gift.locator('#showHints').check();
 await gift.locator('#showWishes').check();
 await gift.keyboard.press('Escape');
 await checkBars(gift,true,true);
 assert.ok(await gift.locator('#message').isVisible());
 assert.equal(await gift.locator('#grid img').count(),2);
 await gift.close();
 console.log('Downloaded copy opened offline with both uploaded photos and the greeting');
}finally{rmSync(dir,{recursive:true,force:true})}
await page.click('#settings');
await toolbar.check();
await hints.check();
await page.keyboard.press('Escape');
await page.click('#count');await page.click('#grid button');await page.click('#album .close');
await page.click('#pinch');await page.waitForSelector('#large');await page.keyboard.press('Escape');
await page.click('#count');await page.click('#grid button');await page.click('#album .close');
assert.match(await page.locator('#count').innerText(),/22/);
console.log('Upload, removal, photo controls passed');
await page.setViewportSize({width:390,height:844});await page.waitForTimeout(2650);await shot('d');
await page.mouse.move(100,460);await page.mouse.down();await page.mouse.move(245,460,{steps:6});await page.mouse.up();await shot('side');
await page.click('#settings');
await toolbar.uncheck();
await hints.uncheck();
await page.keyboard.press('Escape');
await page.reload();await page.waitForSelector('#receive:enabled');
assert.equal(await page.locator('#message').textContent(),greeting);
assert.ok(await page.locator('#dedication').isHidden());
await shot('welcome-phone');
await page.keyboard.press('Enter');
await page.waitForSelector('#welcome',{state:'detached'});
await checkBars(page,false,false);
await page.click('#settings');
await toolbar.check();
await hints.check();
await wishes.check();
await page.keyboard.press('Escape');
assert.ok(await page.locator('#message').isVisible());
await page.locator('#pinch').click();await page.waitForSelector('#lightbox[open]');
await page.emulateMedia({reducedMotion:'reduce'});
await page.reload();await page.waitForSelector('#receive:enabled');
await page.keyboard.press('Space');
assert.equal(await page.locator('#welcome').count(),0);
assert.equal(await page.locator('#fireworks').isChecked(),false);
await page.click('#settings');
await page.click('#replay');
await page.keyboard.press('Enter');
assert.equal(await page.locator('#welcome,dialog[open]').count(),0);
console.log('Portrait, keyboard and reduced motion passed');
assert.deepEqual(errors,[]);console.log('Finished');
}finally{await browser.close()}
