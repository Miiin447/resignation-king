const CONTACT_MS=240;
const PRESS_MS=520;
let stampBodyNumber=0;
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
 const id='press-'+ ++stampBodyNumber;
 svg.innerHTML=`
  <defs>
   <linearGradient id="${id}-wood" x2="100%" y2="25%">
    <stop stop-color="#492b23"/><stop offset=".24" stop-color="#9c5734"/>
    <stop offset=".49" stop-color="#bc7846"/><stop offset=".72" stop-color="#79462f"/><stop offset="1" stop-color="#38231b"/>
   </linearGradient>
   <linearGradient id="${id}-cap" x1="10%" y1="10%" x2="92%" y2="78%">
    <stop stop-color="#d9a066"/><stop offset=".56" stop-color="#a86941"/><stop offset="1" stop-color="#683f2b"/>
   </linearGradient>
   <linearGradient id="${id}-edge" x2="0%" y2="100%">
    <stop stop-color="#ad7146"/><stop offset=".22" stop-color="#885334"/><stop offset="1" stop-color="#4c2e23"/>
   </linearGradient>
   <linearGradient id="${id}-rubber" x2="0%" y2="100%">
    <stop stop-color="#4a4745"/><stop offset=".37" stop-color="#272628"/><stop offset="1" stop-color="#151517"/>
   </linearGradient>
  </defs>
  <path d="m6 44 8-9q1-1 3-1h36q2 0 3 1l7 9-6 7H12Z" fill="url(#${id}-cap)" stroke="#503124" stroke-width="1.4"/>
  <path d="M12 42c11-2 26-3 46 1m-42-6c14-2 28-2 38 0" fill="none" stroke="#e3a772" stroke-width=".85" opacity=".58"/>
  <path d="M25 37c2-4 1-8-2-11l-6-5q-4-4-3-9c1-6 9-10 20-10 10 0 19 4 20 10q1 5-3 9l-6 5c-3 3-4 7-2 11q-9 4-18 0Z" fill="url(#${id}-wood)" stroke="#3d241b" stroke-width="1.4"/>
  <path d="M18 12c4-6 14-8 24-6M19 15c6-6 17-7 28-5M21 19c6-5 17-7 27-5m-25 8c8-4 13-5 21-4m-18 6c5-3 10-4 16-4" fill="none" stroke="#efb47e" stroke-width=".82" opacity=".55"/>
  <path d="M28 29c2 3 2 5 1 8m7-10c-1 3-1 7 0 10m5-8c-2 4-2 6-1 8" fill="none" stroke="#503124" stroke-width=".9" opacity=".74"/>
  <path d="M25 37q10 4 18 0" fill="none" stroke="#e1b071" stroke-width="1.15" opacity=".87"/>
  <path d="M6 44h57v9q0 2-2 2H8q-2 0-2-2Z" fill="url(#${id}-edge)" stroke="#3c281f" stroke-width="1.3"/>
  <path d="M8 45h53M10 48c15 1 28-1 47 0m-43 3c10 0 18-1 30-1" fill="none" stroke="#edba84" stroke-width=".8" opacity=".49"/>
  <path d="M6 53h57l-1 4q-.5 1-2 1H9q-1.5 0-2-1Z" fill="url(#${id}-rubber)" stroke="#1f1d1e" stroke-width="1.2"/>
  <path d="M9 54h51m-49 3h47" fill="none" stroke="#b5a69a" stroke-width=".65" opacity=".32"/>
 `;
 return svg;
}

// Group simultaneous contacts on the visible surface. The clock is shared
// with the ink reveal and remains independent of the motion preference.
export function stampContacts(play){
 let lastContact=-Infinity, generation=0;
 return {
  schedule(ink,started,motion){
   const contact=started+(motion?CONTACT_MS:0);
   if(!Number.isFinite(contact)||performance.now()-contact>36)return;
   const pending=generation;
   function atContact(retry){
    if(pending!==generation||Math.abs(contact-lastContact)<145||document.hidden||!ink.isConnected||
       performance.now()-contact>85)return;
    if(ink.checkVisibility?.({checkOpacity:true,checkVisibilityCSS:true})===false){
     if(retry)requestAnimationFrame(()=>atContact(false));
     return;
    }
    const {left,top,width,height}=ink.getBoundingClientRect();
    const surface=ink.closest('.trick-entry,.player-avatar,.person-copy')??ink;
    if(!surface.contains(document.elementFromPoint(left+width/2,top+height/2)))return;
    lastContact=contact;
    play();
   }
   setTimeout(()=>atContact(true),Math.max(0,contact-performance.now()+10));
  },
  cancel(){generation++;}
 };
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
  {offset:CONTACT_MS/PRESS_MS,translate:'0 0',scale:'1.055 .88',opacity:1,filter:'drop-shadow(0 1px 1px #2e211d90)',easing:'ease-out'},
  {offset:.56,translate:'0 -1px',scale:'1 .99',opacity:1,filter:'drop-shadow(0 1px 1px #2e211d35)',easing:'ease-out'},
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
