import {streak,winScene} from './office-report.mjs?v=1';

// All paths are local artwork. No room text is parsed as markup.
const paths={
 chair:'M8 18V8Q8 4 12 4H21Q25 4 24 9L22 18Z M5 18H27V22H5Z M16 22V27M9 29L16 27L23 29',
 phone:'M3 13Q2 5 16 5T29 13L23 15L21 10H11L9 15Z M12 14H20L27 23V27H5V23Z M19 21a3 3 0 1 1-6 0 3 3 0 1 1 6 0',
 capture:'M3 11V4H10M22 4H29V11M29 21V28H22M10 28H3V21 M7 10H25V23H7Z M20 16a4 4 0 1 1-8 0 4 4 0 1 1 8 0',
 clock:'M29 16A13 13 0 1 1 3 16A13 13 0 1 1 29 16 M16 4V6M4 16H6M26 16H28M16 26V28',
 mail:'M3 8H29V25H3Z M3 8L16 18L29 8 M3 25L12 16M29 25L20 16',
 copy:'M10 4H27V22H23M5 10H22V29H5Z M9 15H18M9 19H18M9 23H14',
 hold:'M28 16A12 12 0 1 1 4 16A12 12 0 1 1 28 16 M13 11V21M19 11V21',
 claim:'M7 29V4L26 6L20 12L26 18L7 16 M3 29H12',
 chat:'M4 5H28V22H16L9 28V22H4Z M10 14H10.4M16 14H16.4M22 14H22.4',
 halo:'M4 8A12 4 0 1 1 28 8A12 4 0 1 1 4 8 M16 14L18 20L24 22L18 24L16 30L14 24L8 22L14 20Z',
 bag:'M3 10H29V27H3Z M11 10V6H21V10 M3 15L16 20L29 15 M16 17V22',
 pile:'M4 10L20 4L29 10L12 16Z M4 15L12 21L29 15 M4 20L12 26L29 20 M4 25L12 30L29 25',
 dump:'M4 10L20 4L29 10L12 16Z M4 15L12 21L29 15 M4 20L12 26L29 20',
 plant:'M8 19H24L22 29H10Z M16 19V12Q5 15 4 4Q16 3 16 12Q17 4 28 5Q27 16 16 14',
 coffee:'M4 12H23V22Q23 27 18 27H9Q4 27 4 22Z M23 14H28V20L23 22 M9 8L11 4 M16 8L18 4 M3 29H26',
 snack:'M27 14A12 12 0 1 1 18 5Q15 12 22 10Q20 16 27 14 M10 14H11M14 22H15M21 19H22',
 door:'M4 29H28M7 28V4H25V28 M7 4L19 8V30L7 28Z M15 18H16',
 orbit:'M7 4H20L26 10V28H7Z M19 4V11H26 M11 16H21 M11 21H18'
};
const kinds=['chair','phone','capture','clock','mail','copy','hold','claim','chat','halo'];
export function specialScene(card){
 return card>=52&&card<=65?kinds[card<55?0:card<57?1:card<59?2:card-56]:undefined;
}
function icon(kind){
 const node=document.createElement('span');
 node.className='office-art art-'+kind;
 node.setAttribute('aria-hidden','true');
 const ns='http://www.w3.org/2000/svg';
 const svg=document.createElementNS(ns,'svg'),path=document.createElementNS(ns,'path');
 svg.setAttribute('viewBox','0 0 32 32');path.setAttribute('d',paths[kind]);
 svg.append(path);node.append(svg);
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
export function tableScenes(s,motion,area,enabled){
 if(s.phase==='play'||s.phase==='teams-review'){
  if(s.maxRounds&&s.round===s.maxRounds){
   area.classList.add('after-hours');
   const shown=area.querySelector('.last-trick')?s.history.length:s.trick;
   if(shown>Math.ceil(s.trickCount/2))area.classList.add('night');
  }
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
