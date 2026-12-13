import test from 'node:test';
import assert from 'node:assert/strict';
import {dispatch} from '../supabase/functions/game/service.mjs';
import {room,act} from '../supabase/functions/game/rules.mjs';
import {liveZeroBid,blockedReason,triggeredEffects,bidResult} from '../docs/match-insights.mjs';
import {raceBreakdown} from '../docs/race-summary.mjs';

const flags={roomRelease:2,cardRulesV2:true,balanceRulesV1:true,agreedRetirementV1:true,allBidMissV1:true,
 bidErrorPenaltyV1:true,bidRewardV1:true,fullBidRewardV1:true,deepGraceV1:true,specialCardsV3:true,outcomesV1:true};
function fixture(mode='short'){
 const state=room(mode,true,true);
 for(let i=0;i<6;i++)act(state,'id-'+i,{type:'join',name:'직원'+i});
 Object.assign(state,{phase:'end',roomRelease:2,createdAt:15,winners:[2],spectators:{guest:{name:'손님'}}});
 state.players[2].out=true;
 state.players[5].left=true;
 const rooms=new Map([['ABC234',{state,version:1}]]);
 const store={
  async get(k){return structuredClone(rooms.get(k))},
  async create(k,s){if(rooms.has(k))return false;rooms.set(k,{state:structuredClone(s),version:1});return true},
  async save(k,v,s){if(rooms.get(k).version!==v)return false;rooms.set(k,{state:structuredClone(s),version:v+1});return true}
 };
 const call=(i,options={})=>dispatch(store,i==='guest'?i:'id-'+i,
  {...flags,type:'rematch',code:'ABC234',name:'직원'+i,confirmedNickname:'직원'+i,...options},()=>300,undefined,2);
 return {rooms,state,call};
}

for(const mode of ['standard','short'])test('rematch '+mode+': concurrent opt-ins converge, no inherited seats or previous result mutation',async()=>{
 const {rooms,state,call}=fixture(mode);
 const before=structuredClone(state);
 const first=await call(2,{mode:mode==='short'?'standard':'short',createRequestId:'spoof'});
 assert.equal(first.players.length,1);
 assert.equal(first.me,0);
 assert.equal(first.mode,mode);
 assert.equal(first.stressLimit,mode==='short'?4:6);
 assert.equal(first.players[0].stress,0);
 assert.equal(first.players[0].out,false);
 const group=await Promise.all([1,3,3,4,2].map(i=>call(i)));
 assert.equal(rooms.size,2);
 for(const result of group){
  assert.equal(result.code,first.code);
  assert.doesNotMatch(JSON.stringify(result),/rematchSource|id-\d|ABC234/);
 }
 assert.deepEqual(rooms.get(first.code).state.players.map(p=>p.name).sort(),['직원1','직원2','직원3','직원4']);
 assert.deepEqual(state,before);
});
test('simultaneous creation and host leaving use the same room and lobby succession',async()=>{
 const {call,rooms}=fixture();
 const results=await Promise.all([3,2,1,4,1].map(i=>call(i)));
 const {code}=results[0];
 assert.ok(results.every(r=>r.code===code));
 const next=rooms.get(code).state;
 assert.equal(next.players.length,4);
 const host=Number(next.players[0].uid.slice(-1));
 await call(host,{code,type:'leave',phase:'lobby',round:next.round,trick:0});
 const joined=await call(0);
 assert.equal(joined.code,code);
 assert.equal(joined.players[0].seat,0);
 assert.notEqual(joined.players[0].name,'직원'+host);
});
test('observer, left, spoof, stale client, wrong phase and guest join/recovery blocked',async()=>{
 const {rooms,state,call}=fixture();
 await assert.rejects(call('guest'));
 await assert.rejects(call(5));
 await assert.rejects(call(0,{name:'직원1',confirmedNickname:'직원1'}));
 await assert.rejects(call(1,{roomRelease:1}));
 const ongoing=fixture();
 ongoing.state.phase='play';
 await assert.rejects(ongoing.call(0));
 const {code}=await call(1);
 const dest=rooms.get(code).state;
 for(const type of ['join','recover'])await assert.rejects(call('guest',{type,code,rematchSource:dest.rematchSource,name:'직원1',confirmedNickname:'직원1'}));
 assert.equal(dest.players.length,1);
 dest.phase='closed';
 await assert.rejects(call(2));
 assert.equal(rooms.size,2);
});
test('different finished games with the same seats have isolated destinations',async()=>{
 const {rooms,call}=fixture();
 rooms.set('CDE567',structuredClone(rooms.get('ABC234')));
 assert.notEqual((await call(0)).code,(await call(0,{code:'CDE567'})).code);
});
test('zero bid covers only own remaining valid tricks and confirmed base',()=>{
 const s={exitRace:true,phase:'play',players:[{bid:0,points:0,seat:0}],me:0,round:4,trickCount:4,history:[{voided:true,winner:0}]};
 assert.equal(liveZeroBid(s),'남은 3트릭 · 적중 기본 +2');
 s.bidRewardV1=true;
 assert.equal(liveZeroBid(s),'남은 3트릭 · 적중 기본 +4');
 assert.equal(liveZeroBid({...s,history:[],event:{id:28}}),'남은 4트릭');
 for(const override of [{phase:'bid-revision'},{phase:'end'},{me:null},{spectating:true},{history:[{winner:0}]},{players:[{bid:null,points:0}]},{players:[{bid:0,points:1}]}])
  assert.equal(liveZeroBid({...s,...override}),'');
});
test('blocked notes use current legal list, immediately preceding card and actual lead',()=>{
 const s={phase:'play',turn:1,me:1,legal:[0],hand:[0,13,61],table:[{card:3},{card:55}]};
 assert.match(blockedReason(s,13,['AI']),/선도 수트 ‘AI’/);
 assert.match(blockedReason(s,61,['AI']),/직전 카드/);
 s.legal.push(13);assert.equal(blockedReason(s,13,['AI']),'');
 assert.equal(blockedReason({...s,turn:0},61,['AI']),'');
});
test('only recorded event adjustments, never voids or card effects',()=>{
 const t={table:[{seat:1}],stressEffects:[{seat:0,amount:2},{seat:1,amount:1,card:64},{seat:1,amount:1}]};
 assert.deepEqual(triggeredEffects(t),[{seat:1,amount:1}]);
 assert.deepEqual(triggeredEffects({...t,voided:true}),[]);
});
test('settlement separates delta, counted wins, amounts and confirmed limits',()=>{
 const s={event:{id:9},round:4,bidErrorPenaltyV1:true,bidRewardV1:true,balanceRulesV1:true};
 const p={bid:3,points:1,seat:1,stress:-6,raceScore:{base:-2,modifier:0,change:-1,stressFloorApplied:-6}};
 assert.match(bidResult(s,p),/2승 부족/);
 assert.match(bidResult(s,{...p,actualWins:1,points:4}),/환산 4승 → 1승 초과/);
 assert.match(bidResult(s,{}),/정보 없음/);
 assert.match(raceBreakdown(s,p,true).join('/'),/기본 -2.*최저 −6칸.*변화 −1/);
 const zero={...p,bid:0,points:0,raceScore:{base:4,modifier:0,change:4}};
 assert.match(raceBreakdown({...s,history:[{stressEffects:[{seat:1,amount:1}]}]},zero,true).join('/'),/기본 \+4.*이벤트 \+1.*상한 \+4/);
});

test('first and last trick award requires the server settlement',()=>{
 const last={winner:0,table:[{seat:0,card:6}]};
 const s={event:{id:34},players:[{raceScore:{ownBothBonus:2}}],phase:'teams-review',history:[last]};
 assert.deepEqual(triggeredEffects(last,s),[]);
 s.phase='score';
 assert.deepEqual(triggeredEffects(last,s),[{seat:0,amount:2,settled:true}]);
 delete s.players[0].raceScore;
 assert.deepEqual(triggeredEffects(last,s),[]);
});
