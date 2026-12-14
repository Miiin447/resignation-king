import {streak,winScene} from './office-report.mjs?v=1';

const kinds=['chair','phone','capture','clock','mail','copy','hold','claim','chat','halo'];
export function specialScene(card){
 return card>=52&&card<=65?kinds[card<55?0:card<57?1:card<59?2:card-56]:undefined;
}
const props=[...kinds,'bag','pile','plant','coffee','snack','door'];
function icon(kind){
 const node=document.createElement('span');
 node.className='office-art art-'+kind;
 node.setAttribute('aria-hidden','true');
 const index=props.indexOf(kind==='dump'?'pile':kind==='orbit'?'mail':kind);
 const sprite=document.createElement('span');
 sprite.className='office-prop';
 sprite.style.backgroundPosition=(index%4)*100/3+'% '+Math.floor(index/4)*100/3+'%';
 node.append(sprite);
 return node;
}
function flash(host,kind){
 const node=icon(kind);
 node.classList.add('scene-flash');
 if(kind==='dump'||kind==='pile'){
  for(let i=0;i<4;i++){
   const page=document.createElement('i');
   page.style.setProperty('--sheet-x',[18,70,33,54][i]+'%');
   page.style.setProperty('--tilt',[-32,24,-14,12][i]+'deg');
   page.style.animationDelay=(.69+i*.12)+'s';
   node.append(page);
  }
 }
 host.append(node);
 node.addEventListener('animationend',e=>{if(e.target===node)node.remove()});
 node.addEventListener('animationcancel',e=>{if(e.target===node)node.remove()});
}
export function deskState(s,p){
 if(!s.exitRace||s.phase==='lobby'||p.left)return [];
 if(p.out)return p.stress>=s.stressLimit?['plant']:[];
 if(p.stress===s.stressLimit-1)return ['bag'];
 if(p.stress<0)return p.stress<=-2?['plant','snack']:['plant'];
 if(p.stress>=Math.ceil(s.stressLimit/2))return ['coffee','pile'];
 return p.stress>0?['coffee']:[];
}
export function decorateDesk(avatar,s,p,fresh){
 const desk=deskState(s,p);
 const run=streak(s);
 if(run>=3&&s.history.at(-1).winner===p.seat&&!p.out&&!p.left&&!desk.includes('pile'))desk.push('pile');
 if(!desk.length)return;
 if(p.out)avatar.classList.add('vacated');
 const rail=document.createElement('span');
 rail.className='desk-props';rail.setAttribute('aria-hidden','true');
 for(const kind of desk){
  const art=icon(kind);
  if(kind==='bag'&&fresh&&p.raceScore?.change>0)art.classList.add('packing');
  if(kind==='pile'&&run>=3&&s.history.at(-1).winner===p.seat)art.dataset.count=Math.min(run,10);
  rail.append(art);
 }
 avatar.append(rail);
}
// A revealed trick belongs to the completed turn even if the server has already advanced.
export function windowLight(s,shown){
 if(!s.maxRounds||s.round<=Math.floor(s.maxRounds/2))return 'morning';
 if(s.round===s.maxRounds&&shown>Math.ceil(s.trickCount/2))return 'night';
 return 'sunset';
}
export function tableScenes(s,motion,area,enabled){
 if(area.classList.contains('table-area')){
  const light=windowLight(s,area.querySelector('.last-trick')?s.history.length:s.trick);
  area.dataset.light=light;
  if(light!=='morning')area.classList.add('after-hours');
  if(motion.moment==='nobody'&&enabled&&area.querySelector('.table-heading .office-caption'))flash(area,'orbit');
 }
 const result=motion.trickResolved?s.history.at(-1):null;
 if(!result||result.voided||s.forfeitEnd||s.agreedRetirement)return;
 const kind=winScene(s);
 const winner=area.querySelector('.winning-card .playing-card');
 if(enabled&&kind&&winner&&!winner.querySelector('.zero-bid-seal')&&!motion.moment)flash(winner,kind);
}
export function cardScene(card,entry,enabled){
 const kind=specialScene(entry.card);
 if(enabled&&kind&&!card.querySelector('.zero-bid-seal'))flash(card,kind);
 return kind;
}
export function unpack(dialog){
 const host=dialog.querySelector('.settlement-header');
 flash(host,'door');flash(host,'bag');
}
