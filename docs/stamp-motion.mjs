const CONTACT_MS=240;
const PRESS_MS=520;
const SVG_NS='http://www.w3.org/2000/svg';

export function stampTimeline(){
 const marks=new Map();
 return {
  observe(slot,ink,fresh,at){
   const previous=marks.get(slot);
   if(previous?.ink!==ink)marks.set(slot,{ink,at:ink&&fresh?at:undefined});
   return marks.get(slot)?.at;
  },
  justPressed(slot,now){
   const at=marks.get(slot)?.at;
   return Number.isFinite(at)&&now-at<PRESS_MS;
  },
  cancel(){for(const mark of marks.values())mark.at=undefined;},
  clear(){marks.clear();}
 };
}

function stampBody(){
 const svg=document.createElementNS(SVG_NS,'svg');
 svg.setAttribute('viewBox','0 0 68 60');
 svg.setAttribute('aria-hidden','true');
 svg.setAttribute('focusable','false');
 svg.classList.add('stamp-tool');
 // A lathed handle, brass collar and rubber foot, lit from the left.
 svg.innerHTML=`
  <path d="M24 35v-7C24 20 16 19 16 12 16 5 23 1 34 1s18 4 18 11c0 7-8 8-8 16v7Z" fill="#59382d" stroke="#2f201c" stroke-width="2"/>
  <path d="M20 12c0-5 7-8 14-8 6 0 12 2 14 5-7-2-14-2-19 0-4 2-5 4-4 7 3 3 5 7 5 13h-3c0-8-7-11-7-17Z" fill="#ad6f4d"/>
  <path d="M27 25h14v13H27z" fill="#c3934c" stroke="#382b22" stroke-width="2"/>
  <path d="M29 27h4v8h-4z" fill="#f0cd80"/>
  <path d="m5 43 8-9h42l8 9-8 7H13Z" fill="#b38455" stroke="#31241d" stroke-width="2"/>
  <path d="M5 43h58v12H5z" fill="#5a392e" stroke="#31241d" stroke-width="2"/>
  <path d="M8 46h52v4H8z" fill="#aa7655"/>
  <path d="M5 54h58v4H5z" fill="#211c1d"/>
 `;
 return svg;
}

export function pressStamp(ink,started,withBody=true){
 if(!Number.isFinite(started)||typeof ink.animate!=='function'||performance.now()-started>=PRESS_MS)return;
 const start=document.timeline.currentTime+started-performance.now();
 const impression=ink.animate([{visibility:'hidden'},{visibility:'visible'}],
  {duration:CONTACT_MS,easing:'steps(1,end)',fill:'backwards'});
 impression.id='stamp-ink';
 impression.startTime=start;
 if(!withBody)return;
 const body=stampBody();
 ink.append(body);
 const press=body.animate([
  {translate:'0 -17px',scale:1.12,opacity:0,easing:'ease-in'},
  {offset:.14,translate:'0 -15px',scale:1.09,opacity:1,easing:'cubic-bezier(.57,.05,.89,.51)'},
  {offset:CONTACT_MS/PRESS_MS,translate:'0 0',scale:1,opacity:1,easing:'ease-out'},
  {offset:.55,translate:'0 -2px',scale:1,opacity:1,easing:'ease-out'},
  {translate:'0 -17px',scale:1.07,opacity:0}
 ],{duration:PRESS_MS,fill:'both'});
 press.id='stamp-body';
 press.startTime=start;
 press.onfinish=()=>body.remove();
}

export function stopStampPresses(root){
 for(const animation of (root.getAnimations?.({subtree:true})??[])){
  if(animation.id==='stamp-body'||animation.id==='stamp-ink')animation.cancel();
 }
 for(const body of root.querySelectorAll('.stamp-tool'))body.remove();
}
