// Only small previews stay decoded. The lightbox and the portable card
// share a compressed JPEG, decoded on demand when the photo is opened.
function resize(img,edge){
 const w=img.naturalWidth||img.width,h=img.naturalHeight||img.height;
 const scale=Math.min(1,edge/Math.max(w,h));
 const canvas=document.createElement('canvas');
 canvas.width=Math.max(1,Math.round(w*scale));
 canvas.height=Math.max(1,Math.round(h*scale));
 const ctx=canvas.getContext('2d',{alpha:false});
 ctx.fillStyle='#fff3dc';ctx.fillRect(0,0,canvas.width,canvas.height);
 ctx.imageSmoothingQuality='high';
 ctx.drawImage(img,0,0,canvas.width,canvas.height);
 return canvas;
}
const jpeg=(canvas,quality)=>new Promise((resolve,reject)=>{
 canvas.toBlob(blob=>blob?resolve(blob):reject(new Error('无法压缩照片')),'image/jpeg',quality);
});
function asURL(blob){
 return new Promise((resolve,reject)=>{
  const reader=new FileReader();
  reader.onload=()=>resolve(reader.result);
  reader.onerror=()=>reject(reader.error);
  reader.readAsDataURL(blob);
 });
}
async function decode(url,edge){
 const image=new Image();
 try{
  image.src=url;
  await image.decode();
  return resize(image,edge);
 }finally{image.removeAttribute('src')}
}
export async function preparePhoto(file){
 const url=URL.createObjectURL(file);
 let large;
 try{
  large=await decode(url,1600);
  let blob=await jpeg(large,.84);
  if(blob.size>350000)blob=await jpeg(large,.74);
  if(blob.size>500000){
   const reduced=resize(large,1280);
   blob=await jpeg(reduced,.75);
   reduced.width=0;
  }
  return {src:await asURL(blob),thumb:resize(large,320)};
 }finally{
  URL.revokeObjectURL(url);
  if(large)large.width=0;
 }
}
export async function restorePhotos(urls){
 const list=[];
 for(const src of urls){
  try{list.push({src,thumb:await decode(src,320)})}catch{}
 }
 return list;
}
