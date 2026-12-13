const CONTACT_MS=240;
const PRESS_MS=520;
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

const portraitGrips={
 '사직 수리':'signet','임원 등기':'tower','팀장 진급':'arch',
 '만년 PM':'bar','우수 직원':'knob','임원 후보':'taper'
};
function stampBody(ink){
 const grip=portraitGrips[ink.dataset.seal]??
  (ink.classList.contains('hold-stamp')?'hold':
   ink.classList.contains('zero-bid-seal')?'zero':
   ink.classList.contains('word-trap-stamp')?'word':'win');
 const sole=document.createElement('span');
 sole.className='stamp-tool';
 sole.setAttribute('aria-hidden','true');
 sole.dataset.grip=grip;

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
