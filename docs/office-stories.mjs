// Only public, resolved tricks and official round outcomes enter the local report.
export function holdEvents(s,p){
 const targets=[];
 let zeroBy=null,won=false;
 for(const [i,t] of s.history.entries()){
  if(t.voided)continue;
  const hold=t.table.find(e=>e.card===62&&Number.isInteger(e.holds));
  const target=hold&&t.table.find(e=>e.seat===hold.holds&&e.card<52);
  if(target&&hold.seat===p.seat)targets.push(target.seat);
  if(t.winner!==p.seat||won)continue;
  won=true;
  if(!target||p.bid!==0||p.raceScore?.excused||hold.seat===p.seat)continue;
  const win=t.table.find(e=>e.seat===p.seat);
  // Only assign a cause if restoring the held card demonstrably beats the winner.
  if(!win||win.card>=52)continue;
  const event=s.event?.id,lead=Math.floor(t.table.find(e=>e.card<52).card/13);
  const trump=event<4?event:event===22?2:event===8?(i+1<=Math.ceil(s.trickCount/2)?0:1):-1;
  const rank=card=>{
   const suit=Math.floor(card/13),n=card%13+1;
   return (suit===trump?50:suit===lead?30:1)+(event===6||event===17&&suit===2?14-n:n);
  };
  if(rank(target.card)>rank(win.card))zeroBy=hold.seat;
 }
 return {targets,zeroBy};
}

export function relationships(s,rounds){
 const current=rounds[s.round]||[];
 const past=Object.entries(rounds).filter(([n])=>Number(n)<s.round).flatMap(([,rows])=>rows);
 const name=seat=>s.players[seat]?.name;
 const lines=[];
 const exits=current.filter(p=>p.exit);
 if(exits.length===2)lines.push(exits.map(p=>name(p.seat)).join(' · ')+' “이직처 혹시 같으세요?”');
 for(const p of current){
  const prior=past.filter(r=>r.seat===p.seat);
  if(p.zeroBy!=null&&prior.filter(r=>r.zeroBy===p.zeroBy).length===1)
   lines.push(name(p.seat)+' → '+name(p.zeroBy)+' “인사팀에 상담 요청했습니다.”');
  for(const to of p.targets||[]){
   const count=prior.filter(r=>r.targets?.includes(to)).length;
   if(count===1)lines.push(name(to)+' → '+name(p.seat)+' “저한테 뭐 서운한 거 있으세요?”');
   else if(!count&&past.some(r=>r.seat===to&&r.targets?.includes(p.seat)))
    lines.push(name(p.seat)+' → '+name(to)+' “지난번 건 잘 기억하고 있습니다.”');
  }
 }
 return lines;
}

const prizes=[
 ['업무 폭탄상','트릭 승리',r=>r.wins.length],
 ['칼퇴 장인','0비딩 적중',r=>Number(r.bid===0&&!r.miss)],
 ['결재 반려왕','유효 보류',r=>r.targets?.length||0],
 ['일단 제가 할게요상','비딩 초과 승수',r=>Math.max(0,r.wins.length-r.bid)],
 ['예측의 신','비딩 적중',r=>Number(!r.miss)],
 ['오늘도 출근상','퇴사 직전 복귀',r=>Number(r.back)]
];
export function awards(s,rounds){
 const rows=Object.values(rounds).flat();
 const staff=s.players.filter(p=>!p.left);
 return prizes.flatMap(([title,reason,score],icon)=>{
  const counts=staff.map(p=>rows.filter(r=>r.seat===p.seat).reduce((n,r)=>n+score(r),0));
  const best=Math.max(0,...counts);
  if(!best)return [];
  const names=staff.filter((_,i)=>counts[i]===best).map(p=>p.name);
  return [{title,icon,reason:reason+' '+best+'회',names}];
 });
}

export function surprise(s,rows){
 if(!s.exitRace||s.agreedRetirement||s.forfeitEnd||rows.length<2||s.history.length!==s.trickCount)return;
 if(rows.length===s.players.length&&rows.every(r=>r.exit))return [9,'회사 폐업','인수인계할 사람이 없습니다.'];
 if(rows.length>=3&&rows.every(r=>!r.miss))return [8,'전원 적중','대표님이 피자를 쏩니다!'];
 if(s.trickCount>=3&&rows.some(r=>r.wins.length===s.trickCount))return [7,'책상 하중 초과','업무 분산 요청이 접수됐습니다.'];
}

export function reaction(s,motion,seat,broken){
 if(s.agreedRetirement||s.forfeitEnd||s.players[seat].left)return;
 const last=s.history.at(-1);
 if(motion.freshZeroBid&&broken?.seat===seat)return 'soul';
 const resolved=motion.trickResolved;
 const table=resolved?last?.table:s.table;
 const arrivals=resolved?motion.arrivals?.completed:motion.arrivals?.live;
 if(!table?.some(e=>e.seat===seat)&&s.players[seat].out)return;
 const fresh=table?.filter(e=>arrivals?.includes(e.seat))||[];
 if(resolved?last?.voided:s.tableVoiding){
  if(fresh.some(e=>e.card===59))return 'cheer';
  return;
 }
 const player=s.players[seat];
 if(resolved&&['score','end'].includes(s.phase)&&last?.winner===seat&&player.bid>0&&
    player.raceScore&&!player.raceScore.excused&&player.points>player.bid&&last.pointsBefore===player.bid)return 'slump';
 if(fresh.some(e=>e.card===62&&e.holds===seat))return 'shock';
 if(fresh.some(e=>[55,56].includes(e.card)&&e.seat!==seat&&e.seat!==(resolved?last?.silencedCall:s.tableSilencedCall)))return 'sweat';
}
