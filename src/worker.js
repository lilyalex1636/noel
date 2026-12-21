let tracker;
self.onmessage=async({data})=>{
 try{
  if(data.model){
   const url=(buf,type)=>URL.createObjectURL(new Blob([buf],{type}));
   const wasmLoaderPath=url(data.loader,'application/javascript'),wasmBinaryPath=url(data.wasm,'application/wasm');
   tracker=await exports.HandLandmarker.createFromOptions({wasmLoaderPath,wasmBinaryPath},{
    baseOptions:{modelAssetBuffer:new Uint8Array(data.model),delegate:'CPU'},
    runningMode:'VIDEO',numHands:1,minHandDetectionConfidence:.57,minTrackingConfidence:.52
   });
   postMessage({ready:true});
  }else{
   const r=tracker.detectForVideo(data.frame,data.now);
   postMessage({hand:r.landmarks[0],now:data.now});
  }
 }catch(e){postMessage({error:String(e)})}finally{data.frame?.close()}
}
