// O Christmas Tree, jazz electric piano adaptation of O Tannenbaum
// (Musikalisches Schulgesangbuch, 1824, no. 202).
export function setupMusic(say){
 const button=document.getElementById('music');
 const toggle=document.getElementById('musicSwitch');
 const error=document.getElementById('musicError');
 const audio=document.getElementById('bgm');
 function sync(){
  const on=!audio.paused;
  button.setAttribute('aria-pressed',String(on));
  button.title=on?'关闭背景音乐':'播放《圣诞树》';
  if(toggle)toggle.checked=on;
 }
 function stop(){
  audio.pause();
  sync();
 }
 async function change(on){
  if(error)error.hidden=true;
  if(!on)return stop();
  // Defer loading until a user gesture, including in exported cards.
  if(!audio.src||audio.error)audio.src='data:audio/mpeg;base64,'+document.getElementById('musicData').textContent;
  try{
   const playing=audio.play();
   sync();
   await playing;
  }catch(e){
   if(e.name==='AbortError')return; // A second tap cancelled the pending play.
   stop();
   if(error&&error.closest('dialog').open)error.hidden=false;
   else say('音乐暂时无法播放，请重试');
  }
 }
 button.onclick=()=>change(audio.paused);
 if(toggle)toggle.onchange=()=>change(toggle.checked);
 audio.onpause=audio.onplay=sync;
 addEventListener('pagehide',stop);
 sync();
}
