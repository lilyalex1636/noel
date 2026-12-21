import assert from 'node:assert/strict';
import {existsSync} from 'node:fs';
import {chromium} from 'playwright';

const browser=await chromium.launch({executablePath:process.env.CHROMIUM_PATH || undefined,args:['--enable-unsafe-swiftshader']});
try{
 const page=await browser.newPage({viewport:{width:1710,height:980},reducedMotion:'reduce'});
 await page.context().setOffline(true);
 await page.goto(new URL('../noel.html',import.meta.url).href);
 await page.click('#receive');
 const sizes=[[324,432],[1200,1600],[1200,900],[320,240],[256,256],[1280,720],[360,640],[1200,300]];
 await page.evaluate(async sizes=>{
  const files=new DataTransfer(),samples=document.querySelectorAll('#grid img');
  for(const [i,[w,h]] of sizes.entries()){
   const canvas=document.createElement('canvas'),img=samples[i];
   await img.decode();
   canvas.width=w;canvas.height=h;
   const scale=Math.max(w/img.naturalWidth,h/img.naturalHeight);
   const width=img.naturalWidth*scale,height=img.naturalHeight*scale;
   canvas.getContext('2d').drawImage(img,(w-width)/2,(h-height)/2,width,height);
   const blob=await new Promise(resolve=>canvas.toBlob(resolve,'image/jpeg'));
   files.items.add(new File([blob],i+'.jpg',{type:'image/jpeg'}));
  }
  const input=document.querySelector('#files');
  input.files=files.files;input.dispatchEvent(new Event('change'));
 },sizes);
 await page.waitForFunction(n=>document.querySelectorAll('#grid img').length===n,sizes.length);
 for(const [width,height] of [[1710,980],[390,844],[844,390],[320,568]]){
  await page.setViewportSize({width,height});
  const results=await page.evaluate(async n=>{
   const $=id=>document.getElementById(id);
   const result=[];
   for(let i=0;i<n;i++){
    $('count').click();document.querySelectorAll('#grid img')[i].click();
    const photo=$('large');
    await photo.decode();
    await new Promise(requestAnimationFrame);
    const button=$('next').getBoundingClientRect(),close=$('lightbox').querySelector('.close').getBoundingClientRect();
    result.push([photo.offsetWidth,photo.offsetHeight,button.y,close.y,close.right,button.bottom]);
    $('lightbox').close();
   }
   return result;
  },sizes.length);
  console.log(width,height,results.map(([w,h])=>w+'×'+h));
  for(const [i,[w,h,y,top,right,bottom]] of results.entries()){
   const [sw,sh]=sizes[i];
   assert.ok(Math.abs(w-h*sw/sh)<3,'Preserve image ratio');
   assert.ok(w>=width*.78||h>=height*.61,'Scale to fit even small photos');
   assert.ok(top>=0&&right<=width&&bottom<=height,'Controls stay on screen');
   if(i===1||i===3)assert.deepEqual([w,h,y],results[i-1].slice(0,3));
   if(width===1710&&i<7)assert.ok(Math.abs(y-results[0][2])<1,'Stable next button');
  }
 }
}finally{await browser.close()}
