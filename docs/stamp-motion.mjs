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
   <linearGradient id="${id}-walnut">
    <stop stop-color="#60311f"/><stop offset=".23" stop-color="#b26b3d"/>
    <stop offset=".47" stop-color="#98512c"/><stop offset=".88" stop-color="#522819"/><stop offset="1" stop-color="#69371e"/>
   </linearGradient>
  </defs>
  <!-- The shoe sits behind the turned handle. Keep its bottom at y=58 for contact. -->
  <path fill="#17181a" d="M5 46h58v8l-2 4H7l-2-4Z"/>
  <path fill="#343439" d="M6 47h56v6H6Z"/>
  <path fill="#0d0e10" d="M7 54h54v2H7Z"/>
  <path fill="#512818" stroke="#391e16" d="M3 40 10 32H58L65 40v6l-2 2H5l-2-2Z"/>
  <path fill="#aa6238" d="M4 40 11 32H57L64 40Z"/>
  <path fill="#854123" d="M4 41H64V46H4Z"/>
  <path fill="none" stroke="#d59760" d="M5 40.5H63"/>
  <path fill="none" stroke="#66301b" d="M7 44q9-2 23-1t30 0"/>
  <ellipse cx="35" cy="36" rx="18" ry="3.3" fill="#592615"/>
  <path fill="url(#${id}-walnut)" stroke="#412015" stroke-width="1.2"
   d="M19 35v-3c0-2 5-3 5-6 0-5-13-5-13-14C11 5 20 2 34 2s23 3 23 10c0 9-13 9-13 14 0 3 5 4 5 6v3c-4 3-26 3-30 0Z"/>
  <ellipse cx="34" cy="7.5" rx="18.5" ry="4.6" fill="#bc7647"/>
  <path fill="none" stroke="#713819" stroke-linecap="round" d="M18 8q10-5 29-2M22 10q11-4 27-2M15 16q11 6 35 2M24 26q10 3 20 0M19 32q15 4 30 0"/>
  <path fill="none" stroke="#d69056" stroke-linecap="round" d="M14 10Q14 13 23 13M21 33.5q4 1.5 10 1.5"/>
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
