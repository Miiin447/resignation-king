export function createLyrics(dialog,position){
 const revision=document.querySelector('meta[name="game-version"]')?.content;
 const line=document.getElementById('music-line');
 const title=document.getElementById('lyrics-title');
 const body=document.getElementById('lyrics-body');
 const retry=document.getElementById('lyrics-retry');
 let current,request,rows=[],active=-1,manual=false;

 function reveal(){
  const row=body.children[active];
  if(!dialog.open||!row||manual)return;
  const bounds=body.getBoundingClientRect(), rect=row.getBoundingClientRect();
  if(rect.top<bounds.top||rect.bottom>bounds.bottom){
   body.scrollTop+=rect.top-bounds.top-(bounds.height-rect.height)/2;
  }
 }
 function update(time){
  const index=time===null?-1:rows.findLastIndex(([start])=>time>=start);
  if(index===active)return;
  body.children[active]?.removeAttribute('aria-current');
  active=index;
  line.textContent=active<0?'':rows[active][2];
  if(active>=0){
   body.children[active].setAttribute('aria-current','true');
   reveal();
  }
 }
 // Keep the player's normal refresh cadence, waking sooner for a lyric boundary.
 function nextDelay(time){
  const next=rows[active+1]?.[0];
  return next===undefined?250:Math.min(250,Math.max(16,Math.ceil((next-time)*1000)));
 }
 async function select(track,force=false){
  if(!force&&track===current&&body.textContent)return;
  request?.abort();
  current=track;
  rows=[];
  active=-1;
  manual=false;
  retry.hidden=true;
  line.textContent='';
  title.textContent=track?.title??'현재 곡 가사';
  body.scrollTop=0;
  if(!track||track.instrumental){
   body.textContent=track?'가사 없는 연주곡입니다.':'재생 중인 곡이 없습니다.';
   return;
  }
  body.textContent='가사 불러오는 중…';
  request=new AbortController();
  const {signal}=request;
  try{
   const file=track.file.replace(/\.mp3$/,'.json');
   const url=new URL('./lyrics/'+file,import.meta.url);
   // Lyrics can change independently of the audio file.
   if(/^[a-f0-9]{40}$/.test(revision))url.searchParams.set('v',revision);
   else if(track.version)url.searchParams.set('v',track.version);
   const response=await fetch(url,{signal});
   if(!response.ok)throw new Error('Lyrics unavailable');
   const data=await response.json();
   if(signal.aborted)return;
   if(!Array.isArray(data)||!data.length||!data.every(([start,end,text])=>
    Number.isFinite(start)&&start>=0&&end>start&&Number.isFinite(end)&&typeof text==='string'
   ))throw new Error('Invalid lyrics');
   rows=data;
   body.replaceChildren(...rows.map(([, ,text])=>{
    const row=document.createElement('p');
    row.textContent=text;
    return row;
   }));
   update(position()?.time??null);
  }catch{
   if(signal.aborted)return;
   body.textContent='가사를 불러오지 못했어요.';
   retry.hidden=false;
  }
 }
 for(const type of ['wheel','touchmove','pointerdown','keydown']){
  body.addEventListener(type,()=>{manual=true},{passive:true});
 }
 retry.onclick=()=>select(current,true);
 return {select,update,nextDelay,reveal(){manual=false;reveal()}};
}
