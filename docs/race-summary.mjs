const signed=n=>n>0?'+'+n:String(n);

export function revisionReason(state,bid){
 if(bid<0||bid>state.trickCount)return '이번 라운드의 비딩 범위를 벗어나요.';
 if(state.exitRace&&bid===0&&state.players[state.me].stress<1)return '0 비딩은 스트레스 1칸부터 선택할 수 있어요.';
 return '';
}

export function raceBreakdown(state,p){
 const {base,modifier,change,carried,blessingRecovery}=p.raceScore;
 const hit=p.bid===p.points;
 const parts=['비딩 기본 '+signed(base)];
 const effects=(state.history??[]).flatMap(t=>t.stressEffects??[]).filter(e=>e.seat===p.seat&&e.card!==65).map(e=>e.amount);
 const amounts=effects.length?effects:p.delta?[p.delta]:[];
 const inputs=amounts.map(n=>'트릭 '+signed(n));
 if(carried)inputs.push('지난 예약 +1');
 if(hit&&state.event.id===5)inputs.push('유화 정책 +1');
 if(inputs.length){
  if(hit){
   const sum=amounts.reduce((a,b)=>a+b,0)+Number(!!carried)+Number(state.event.id===5);
   parts.push(inputs.join(', ')+' → 합계 '+signed(sum)+' → 실제 보정 '+signed(modifier)+(base+Math.sign(sum)>2?' (상한 +2)':''));
  }else parts.push(inputs.join(', ')+' → 비딩 실패로 미반영');
 }else if(modifier)parts.push('이벤트 보정 '+signed(modifier));
 if(blessingRecovery)parts.push('은총 −'+blessingRecovery);
 parts.push('이번 라운드 '+signed(change)+'칸');
 return parts.join(' · ');
}

export function preventedRetirement(state,p){
 const before=p.stress+(p.raceScore?.blessingRecovery??0);
 return !!state.exitRace&&!p.left&&p.stress<state.stressLimit&&before>=state.stressLimit;
}
