import {cardEntry,publicTrick,suit,trumpSuit} from './rules.mjs';

// One decision, no access to room storage, timers, hidden hands or future deals.
export function noise(seed){
 let h=2166136261;
 for(const c of String(seed))h=Math.imul(h^c.charCodeAt(0),16777619);
 h^=h>>>16;h=Math.imul(h,0x7feb352d);h^=h>>>15;
 return (h>>>0)/4294967296;
}
function chance(v,c){
 if(c>=52){
  if(c===55||c===56)return v.policy==='silence-first'?.08:.91;
  if(c===63)return .76;
  if(c===61)return .38;
  return c===57||c===58?.12:.035;
 }
 const family=suit(c),trump=trumpSuit(v.event,v.trick,v.count);
 const n=v.event===6||v.event===17&&family===2?13-c%13:1+c%13;
 const high=(n/13)**1.65, lead=v.lead===v.me;
 const contenders=v.players.length-1;
 return Math.min(.94,(family===trump?.38+.54*high:(lead?.09:.03)+(lead?.76:.54)*high)*Math.min(1.18,2.5/(1+contenders*.65)));
}
// No joke encodes a number, suit, card or planned bid. Even extreme
// hands share the same pool of lines as ordinary ones.
export function handRemark(v,previous){
 const lines=['패 레전드… 어느 쪽인지는 비밀입니다.','이 패로 성과까지 내라고요?',
  '일단 패는 받았습니다. 책임은 아직이요.','패 보고 한숨 쉰 거 아닙니다. 심호흡입니다.'];
 const strength=v.hand.reduce((sum,c)=>sum+chance(v,c),0)/v.hand.length;
 const roll=noise(v.seed+'quip');
 const extreme=strength<.18||strength>.66;
 const index=extreme&&roll<.54?0:Math.floor(roll*lines.length);
 return lines[index]===previous?lines[(index+1)%lines.length]:lines[index];
}
function estimate(v){
 const expected=v.hand.reduce((sum,c)=>sum+chance(v,c)*(v.event===9&&suit(c)===3?1.5:1),0);
 const zero=v.hand.reduce((q,c)=>q*(1-chance(v,c)),1);
 // A zero has the whole round at stake. Prefer a safe small bid near retirement.
 const zeroValue=zero*Math.min(v.limit-v.stress,v.zeroReward)-(1-zero)*v.zeroLoss;
 return v.points===0&&zero>.53&&zeroValue>0?0:Math.min(v.max,v.points+Math.max(1,Math.round(expected)));
}
export function candidate(v,c){
 const table=[...v.table,cardEntry(v.table,v.event,v.trick,v.count,v.me,c)];
 return publicTrick(table,v.event,v.trick,v.count,v.policy,v.voidRule);
}
export function decide(v){
 if(v.phase==='score')return {type:'next'};
 if(v.phase==='bid')return {type:'bid',value:estimate(v)};
 if(v.phase==='bid-revision')return {type:'revise-bid',value:Math.sign(estimate(v)-v.bid)};
 const choices=v.phase==='choose'?v.hand:v.legal;
 const targets=v.players.filter(p=>p.seat!==v.me&&p.bid===0&&!p.points&&!p.left);
 const need=Math.max(0,v.bid-v.points), remaining=v.hand.length;
 function score(c){
  const power=chance(v,c);
  if(v.phase==='choose')return v.event===11&&v.bid===0?power:-power;
  const {winner,points}=candidate(v,c);
  const mine=winner===v.me, last=v.table.length+1===v.players.length;
  const gained=mine?Math.min(points,v.max-v.points):0;
  const target=targets.find(p=>p.seat===winner);
  // At the back of the trick, don't sacrifice an exact bid to spoil someone else's.
  const error=Math.abs(need-gained);
  if(last&&remaining===1)return -100*error+(target?8:0);
  const pressure=target?7+Math.max(0,target.stress)*.3:0;
  const lead=!v.table.length;
  const passed=targets.filter(p=>!v.table.some(t=>t.seat===p.seat));
  // Prefer leading low in a suit the zero bidder has yet to discard off-suit on.
  const pressureSuit=lead&&c<52&&passed.some(p=>!v.voidSuits.some(x=>x.seat===p.seat&&x.family===suit(c)));
  const push=pressureSuit?(1-power)*6:0;
  const jitter=noise(v.seed+'-'+c)*.25;
  if(!need)return (mine?(lead?-power*24:-40):0)+pressure+push+(lead?0:power*3)+jitter;
  if(gained>need)return -35;
  const rush=need>=remaining;
  const safeLater=!rush&&need===1&&v.hand.some(x=>x!==c&&chance(v,x)>.82);
  if(last&&target&&safeLater)return 24+pressure-power;
  return (mine?(last?22-power*4:power*(rush?24:17)):rush?-25:0)+
   (!mine?pressure-power*4:0)+jitter;
 }
 return {type:v.phase==='choose'?'choose':'play',value:choices.slice().sort((a,b)=>score(b)-score(a))[0]};
}
