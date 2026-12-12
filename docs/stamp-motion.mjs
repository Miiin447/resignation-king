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

// The rubber sole is the full-size outer element. Only the grip is SVG:
// changing its silhouette cannot change the imprint or its pivot.
const grips={
 signet:'M9 35V9Q9 2 16 2H24Q31 2 31 9V35Z',
 tower:'M10 35V31L13 28V10L10 7V2H30V7L27 10V28L30 31V35Z',
 arch:'M6 35V32Q13 30 12 24C-3 16 5 2 20 2S43 16 28 24Q27 30 34 32V35Z',
 bar:'M2 34V29H11V21H3Q1 21 1 18V11Q1 8 4 8H36Q39 8 39 11V18Q39 21 37 21H29V29H38V34Z',
 knob:'M8 35Q16 25 11 21C-2 10 9 2 20 2S42 10 29 21Q24 25 32 35Z',
 taper:'M6 35L13 6Q14 2 20 2T27 6L34 35Z'
};
const portraitGrips={
 '사직 수리':'signet','임원 등기':'tower','팀장 진급':'arch',
 '만년 PM':'bar','우수 직원':'knob','임원 후보':'taper'
};
function stampBody(ink){
 const grip=portraitGrips[ink.dataset.seal]??
  (ink.classList.contains('hold-stamp')?'tower':
   ink.classList.contains('zero-bid-seal')?'arch':
   ink.classList.contains('word-trap-stamp')?'bar':'knob');
 const sole=document.createElement('span');
 sole.className='stamp-tool';
 sole.setAttribute('aria-hidden','true');
 sole.dataset.grip=grip;
 const svg=document.createElementNS(SVG_NS,'svg');
 svg.setAttribute('viewBox','0 0 40 38');
 svg.setAttribute('focusable','false');
 const id='press-'+ ++stampBodyNumber;
 svg.innerHTML=`
  <defs>
   <linearGradient id="${id}-walnut">
    <stop stop-color="#582819"/><stop offset=".3" stop-color="#ba7645"/>
    <stop offset=".57" stop-color="#94512f"/><stop offset=".93" stop-color="#462317"/>
   </linearGradient>
  </defs>
  <path d="${grips[grip]}" fill="url(#${id}-walnut)" stroke="#371e14" stroke-width="1.4"/>
  <path d="M14 12Q20 10 26 12M14 15Q20 13 26 15M13 31H27" stroke="#edb172" opacity=".6" fill="none"/>
  <path d="M12 33H28" stroke="#3d2016" stroke-width="2"/>
 `;
 sole.append(svg);
 return sole;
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
 const body=stampBody(ink);
 ink.append(body);
 const press=body.animate([
  {translate:'0 -17px',scale:1.12,opacity:0,easing:'ease-in'},
  {offset:.14,translate:'0 -15px',scale:1.09,opacity:1,easing:'cubic-bezier(.57,.05,.89,.51)'},
  {offset:CONTACT_MS/PRESS_MS,translate:'0 0',scale:1,opacity:1,filter:'drop-shadow(0 1px 1px #2e211d90)',easing:'ease-out'},
  {offset:.56,translate:'0 0',scale:1,opacity:1,filter:'drop-shadow(0 1px 1px #2e211d35)',easing:'ease-out'},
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
