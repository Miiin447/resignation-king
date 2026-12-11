import assert from 'node:assert/strict';
import test from 'node:test';
import {act,advanceSettlement,balanceRaceEvents,room,settle,view} from '../supabase/functions/game/rules.mjs';
import {dispatch} from '../supabase/functions/game/service.mjs';
import {finalRankLabels,negativeStressStamp,raceBreakdown,stressValue} from '../docs/race-summary.mjs';

function game(event,hands,bids,extra={}){
 const order=hands.map((_,i)=>i);
 return {exitRace:true,cardRulesV2:true,balanceRulesV1:true,mode:'short',maxRounds:4,stressLimit:4,phase:'play',
  round:hands[0].length,trick:1,event,carryPressure:true,immediateAccuracyBonus:true,rebalancedEvents:true,
  redistributionPenalty:true,boundedBids:true,noEscapePenalty:true,teamsLossBonus:true,rebalancedBlessing:true,handGrowth:true,
  order,leader:0,turn:0,table:[],history:[],winners:[],players:hands.map((hand,seat)=>({uid:'p'+seat,seat,name:'P'+seat,
   bid:bids[seat],points:0,stress:0,out:false,hand:[...hand],delta:0})),...extra};
}
function play(s,cards){
 for(const c of cards)act(s,s.players[s.turn].uid,{type:'play',value:c},1);
}

test('only the failed zero bid crosses zero and repeat misses stop at −5',()=>{
 const s=game(23,[[12],[0],[1]],[0,1,1]);
 play(s,[12,0,1]);
 assert.equal(s.players[0].stress,-1);
 assert.equal(negativeStressStamp(view(s,'p0'),view(s,'p0').players[0]),'이달의 우수 직원');
 const old=game(23,[[12],[0],[1]],[0,1,1],{balanceRulesV1:false});
 play(old,[12,0,1]);
 assert.equal(old.players[0].stress,0);
 for(let i=0;i<5;i++)settle(s);
 const snapshot=view(s,'spectator',true),p=snapshot.players[0];
 assert.equal(p.stress,-5);
 assert.equal(negativeStressStamp(snapshot,p),'임원 후보');
 assert.match(raceBreakdown(snapshot,p),/최저 −5칸 적용/);
 assert.equal(stressValue(p.stress),'−5');
});

test('negative stress can recover and other reductions preserve zero and negative balances',()=>{
 const s=game(23,[[12],[0],[65]],[0,0,1]);
 s.players[1].stress=-5;
 play(s,[12,0,65]);
 assert.equal(s.players[0].stress,-1);
 assert.equal(s.players[1].stress,-3);
 assert.equal(s.players[1].raceScore.blessingRecovery,undefined);
 settle(s);
 assert.equal(s.players[1].stress,-1);
 assert.equal(negativeStressStamp(view(s,'p1'),s.players[1]),'이달의 우수 직원');
 settle(s);
 assert.equal(s.players[1].stress,0);
 assert.equal(negativeStressStamp(view(s,'p1'),s.players[1]),'');
 const noBlessing=game(23,[[12],[0],[1]],[1,0,2]);
 noBlessing.players[1].stress=-1;
 play(noBlessing,[12,0,1]);
 assert.equal(noBlessing.players[1].stress,1);
 assert.equal(negativeStressStamp(view(noBlessing,'p1'),noBlessing.players[1]),'');
 const final=game(26,[[12],[0],[1]],[0,0,1],{round:4});
 final.players[0].points=2;
 final.players[0].stress=-2;
 final.players[1].stress=1;
 settle(final);
 assert.equal(final.players[0].stress,-3);
 assert.equal(final.players[0].raceScore.finalPressureApplied,0);
 assert.deepEqual(final.rankGroups,[[1],[2],[0]]);
 assert.equal(finalRankLabels(view(final,'p0')).get(0),'임원 등기');
 assert.equal(negativeStressStamp(view(final,'p0'),final.players[0]),'');
});

test('highest pre-settlement positive bidders alone take tied appeasement, including a rescued hit',()=>{
 const s=game(5,[[12],[0],[1],[2],[3]],[1,1,0,1,2]);
 s.players.forEach((p,i)=>{p.stress=[3,3,4,2,6][i];p.points=[2,1,0,1,0][i];});
 s.history=[{winner:1,table:[{seat:0,card:60},{seat:1,card:12}],stressEffects:[]}];
 settle(s);
 assert.deepEqual(s.players.map(p=>p.raceScore.appeasement??0),[-1,-1,0,0,0]);
 assert.deepEqual(s.players.map(p=>p.stress),[3,3,6,3,6]);
 const v=view(s,'p0');
 assert.match(raceBreakdown(v,v.players[0]),/유화 정책 −1/);
 assert.doesNotMatch(raceBreakdown(v,v.players[3]),/유화 정책/);
 assert.equal(v.event.text,balanceRaceEvents[5]);
 const old=game(5,[[12],[0],[1]],[1,1,0],{balanceRulesV1:false});
 old.players[0].stress=3;old.players[0].points=1;old.players[1].points=1;
 settle(old);
 assert.equal(old.players[1].stress,0);
});

test('first call is basic, second call and capture work in the same or later trick',()=>{
 const one=game(15,[[55],[57],[12]],[0,0,1]);
 play(one,[55]);
 assert.equal(view(one,'watcher',true).tableSilencedCall,0);
 play(one,[57,12]);
 assert.equal(one.history[0].winner,2);
 assert.equal(one.history[0].silencedCall,0);
 const both=game(15,[[55],[56],[57]],[0,0,1]);
 play(both,[55,56,57]);
 assert.equal(both.history[0].winner,2);
 assert.equal(both.history[0].silencedCall,0);
 const later=game(15,[[55,56],[57,58],[12,11]],[0,1,1]);
 play(later,[55,57,12,11,56,58]);
 assert.equal(later.history[1].winner,1);
 assert.equal(later.history[1].silencedCall,undefined);
 const old=game(15,[[55],[56],[57]],[0,0,1],{balanceRulesV1:false});
 play(old,[55,56,57]);
 assert.equal(old.history[0].winner,0);
});

test('void uses the prospective call penalty to choose the next lead without consuming it',()=>{
 const s=game(15,[[55,56],[59,12],[11,10]],[0,1,0]);
 play(s,[55,59,11]);
 assert.equal(s.history[0].voided,true);
 assert.equal(s.history[0].nextLead,2);
 assert.equal(s.history[0].silencedCall,undefined);
 assert.equal(view(s,'watcher',true).tableSilencedCall,undefined);
 play(s,[10,56,12]);
 assert.equal(s.history[1].silencedCall,0);
 assert.equal(s.history[1].winner,1);
});

test('the weakened call keeps its base tie behavior and does not affect copying or holding',()=>{
 const tie=game(15,[[55],[57],[52]],[1,0,0]);
 play(tie,[55,57,52]);
 assert.equal(tie.history[0].winner,0);
 const copy=game(15,[[55],[12],[61],[62]],[0,0,1,0]);
 play(copy,[55,12,61,62]);
 assert.equal(copy.history[0].winner,2);
 assert.equal(copy.history[0].table[3].holds,1);
});

test('meeting is deferred without discarding it, and call use resets in the following round',()=>{
 for(const [first,keep] of [[9,false],[23,true]]){
  const s=room('short',true,true);
  Object.assign(s,{cardRulesV2:true,balanceRulesV1:keep,maxRounds:4,stressLimit:4,remaining:[23,9]});
  for(let i=0;i<3;i++)act(s,'p'+i,{type:'join',name:'P'+i},0);
  act(s,'p0',{type:'start',value:'round-hand-ai-events-v5'},0);
  assert.equal(s.event,first);
  if(!keep)continue;
  assert.deepEqual(s.remaining,[9]);
  for(const p of s.players)act(s,p.uid,{type:'bid',value:0},1);
  while(s.phase==='play'){const v=view(s,s.players[s.turn].uid);act(s,s.players[s.turn].uid,{type:'play',value:v.legal[0]},1);}
  for(const p of s.players)act(s,p.uid,{type:'next'},10);
  assert(advanceSettlement(s,10));
  assert.equal(s.event,9);
  assert.equal(view(s,'p0').bidMax,2);
 }
 const s=game(15,[[55],[57],[12]],[0,0,1],{remaining:[15]});
 play(s,[55,57,12]);
 for(const p of s.players)act(s,p.uid,{type:'next'},10);
 assert(advanceSettlement(s,10));
 assert.deepEqual(s.history,[]);
});

test('new-room rules and 6/4 thresholds are stable through reconnect, old or new clients',async()=>{
 const records=new Map();
 const store={
  async create(code,state){if(records.has(code))return false;records.set(code,{version:1,state:structuredClone(state)});return true},
  async get(code){return structuredClone(records.get(code))},
  async save(code,version,state){if(records.get(code)?.version!==version)return false;records.set(code,{version:version+1,state:structuredClone(state)});return true}
 };
 const send=(uid,action)=>dispatch(store,uid,action,()=>1000);
 const modern={cardRulesV2:true,balanceRulesV1:true};
 const old=await send('old',{type:'create',name:'Old',cardRulesV2:true});
 const standard=await send('new',{type:'create',name:'New',...modern});
 const short=await send('quick',{type:'create',name:'Quick',mode:'short',...modern});
 assert.deepEqual([old.stressLimit,old.maxRounds,old.balanceRulesV1],[7,7,undefined]);
 assert.deepEqual([standard.stressLimit,standard.maxRounds,standard.balanceRulesV1],[6,7,true]);
 assert.deepEqual([short.stressLimit,short.maxRounds,short.balanceRulesV1],[4,4,true]);
 await assert.rejects(send('old',{type:'join',code:standard.code,name:'Old',cardRulesV2:true}),/새로고침/);
 const pulse=await send('new',{type:'pulse',code:standard.code,presenceV2:true,...modern});
 assert.equal(pulse.stressLimit,6);
 assert.equal(pulse.balanceRulesV1,true);
 assert.equal((await send('old',{type:'read',code:old.code,...modern})).balanceRulesV1,undefined);
});
