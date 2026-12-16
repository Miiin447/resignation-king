import test from 'node:test';
import assert from 'node:assert/strict';
import {closing,endingMessages,scoredStaff} from '../docs/after-hours.mjs';
const state=()=>({exitRace:true,outcomesV1:true,phase:'score',me:0,stressLimit:6,
 history:[{table:[0,1,2].map(seat=>({seat}))}],
 players:[0,1,2].map(seat=>({seat,name:'PM'+seat,stress:2,bid:seat,points:seat,raceScore:{}}))});
test('official hits and excuses govern group reactions independently of team bonus',()=>{
 const s=state(), get=()=>closing(s,scoredStaff(s),new Map());
 assert.equal(get().round,'perfect');
 s.players[2].points=3;
 assert.equal(get().alone.seat,2);
 s.players[2].raceScore.excused=true;
 assert.equal(get().round,'perfect');
 s.players[2].raceScore.excused=false;s.players[1].points=2;
 assert.equal(get().round,'zeroWin');
 s.spectating=true;assert.equal(get().round,undefined);
 s.spectating=false;s.players[0].points=1;s.players[0].raceScore.excused=true;
 assert.equal(get().round,undefined);
});
test('old exits and spectators never hear a personal appointment',()=>{
 const s=state();s.phase='end';const labels=new Map([[0,'만년 PM']]);
 const get=()=>closing(s,scoredStaff(s),labels).role;
 assert.equal(get(),'pm');labels.set(0,'임원 등기');assert.equal(get(),'director');
 s.players[0].out=true;s.players[0].stress=6;assert.equal(get(),'exit');
 s.history[0].table.shift();assert.equal(get(),undefined);
 s.spectating=true;assert.equal(get(),undefined);
});
test('no staged chat or dialogue for cancelled, stale, unscored, classic or incomplete results',()=>{
 const s=state();s.phase='end';const labels=new Map([[0,'퇴사 성공']]);
 assert.equal(endingMessages(s,labels).at(-1)[1],'전화 좀 받아봐요');
 for(const flags of [{exitRace:false},{phase:'play'},{agreedRetirement:true},{forfeitEnd:true},{timedOut:true}]){
  const v={...s,...flags};assert.equal(endingMessages(v,labels),undefined);
  assert.deepEqual(closing(v,scoredStaff(v),labels),{});
 }
 delete s.players[1].raceScore;assert.deepEqual(closing(s,scoredStaff(s),labels),{});
});

test('personal stamp speech requires a new grade or a final lead appointment',()=>{
 const s=state(), labels=new Map();
 s.balanceRulesV1=true;
 const before=structuredClone(s);
 const stamp=()=>closing(s,scoredStaff(s),labels,before).stamp;
 s.players[0].stress=-1;
 assert.equal(stamp(),'employee');
 before.players[0].stress=-2;
 assert.equal(stamp(),undefined);
 s.players[0].stress=-3;
 assert.equal(stamp(),'candidate');
 s.phase='end';
 labels.set(0,'팀장 진급');
 assert.equal(stamp(),'lead');
 s.spectating=true;
 assert.equal(stamp(),undefined);
});
