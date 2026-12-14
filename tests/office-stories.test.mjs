import test from 'node:test';
import assert from 'node:assert/strict';
import {holdEvents,relationships,awards,surprise,reaction} from '../docs/office-stories.mjs';
import {officeReport,linkReplay,replayNotes,roundRecord} from '../docs/office-report.mjs';

function match(){
 const table=[{seat:0,card:12},{seat:1,card:62,holds:0},{seat:2,card:10}];
 return {code:'A',event:{id:23},round:1,phase:'score',trickCount:1,stressLimit:6,exitRace:true,
  players:['가','나','다'].map((name,seat)=>({seat,name,points:seat===2?1:0,bid:0,stress:1,raceScore:{change:1}})),
  history:[{winner:2,table}]};
}
test('only decisive holds on the first win break zero, including reverse and trump',()=>{
 const s=match(),p=s.players[2],t=s.history[0];
 assert.equal(holdEvents(s,p).zeroBy,1);
 t.table[0].card=2;assert.equal(holdEvents(s,p).zeroBy,null);
 s.event.id=6;assert.equal(holdEvents(s,p).zeroBy,1);
 s.event.id=0;t.table[2].card=25;assert.equal(holdEvents(s,p).zeroBy,1);
 s.history.unshift({winner:2,table:[t.table[2]]});assert.equal(holdEvents(s,p).zeroBy,null);
 t.voided=true;assert.deepEqual(holdEvents(s,s.players[1]).targets,[]);
});
test('relationship direction, second occurrence, repayment and simultaneous departures',()=>{
 const s=match(),rows=roundRecord(s,s.players,String);
 s.round=2;
 assert.equal(relationships(s,{1:rows,2:rows}).length,2);
 assert.match(relationships(s,{1:rows,2:[{seat:0,targets:[1]}]})[0],/잘 기억/);
 s.round=3;assert.deepEqual(relationships(s,{1:rows,2:rows,3:rows}),[]);
 assert.match(relationships(s,{3:rows.slice(0,2).map(r=>({...r,exit:'ok'}))})[0],/이직처/);
});
test('awards use actual tricks, official exceptions, ties and no zero awards',()=>{
 const s=match();Object.assign(s.players[2],{points:2,bid:1,raceScore:{excused:true}});
 const prizes=awards(s,{1:roundRecord(s,s.players,String)});
 assert.deepEqual(prizes.map(p=>p.icon),[0,1,2,4]);
 assert.deepEqual(prizes[3].names,['가','나','다']);assert.equal(prizes[0].reason,'트릭 승리 1회');
 assert.deepEqual(prizes[2].names,['나']);
});
test('closure requires everyone this round, pizza needs official hits, sweep excludes voids',()=>{
 const s=match(),rows=roundRecord(s,s.players,String);
 assert.equal(surprise(s,rows),undefined);
 rows[2].miss=false;assert.equal(surprise(s,rows)[0],8);
 rows.forEach(r=>r.exit='yes');assert.equal(surprise(s,rows)[0],9);
 assert.equal(surprise(s,rows.slice(1)),undefined);
 rows[2].exit='';rows[2].miss=true;s.trickCount=3;s.history.push(...s.history,...s.history);
 assert.equal(surprise(s,rows),undefined);
 rows[2].wins=[1,2,3];assert.equal(surprise(s,rows)[0],7);
 s.agreedRetirement=true;assert.equal(surprise(s,rows),undefined);
});
test('only explicit same-roster replay retains three consecutive PM titles',()=>{
 const original=globalThis.sessionStorage;
 let value;
 globalThis.sessionStorage={getItem:()=>value,setItem:(_,v)=>value=v};
 try{
  const s=match(),labels=new Map([[0,'퇴사 성공'],[1,'임원 등기'],[2,'만년 PM']]);
  for(let i=0;i<3;i++){
   s.phase='end';officeReport(s,s.players,labels,String);officeReport(s,s.players,labels,String);
   const next='R'+i;linkReplay(s.code,next);s.code=next;s.phase='lobby';
   assert.equal(replayNotes(s).length,i===2?3:2);
  }
  s.players.reverse();assert.equal(replayNotes(s).length,3);
  s.players[0].name='신입';assert.deepEqual(replayNotes(s),[]);
 }finally{if(original)globalThis.sessionStorage=original;else delete globalThis.sessionStorage}
});
test('reactions require fresh public events and never infer a hidden bid',()=>{
 const s=match(),t=s.history[0],motion={trickResolved:true,arrivals:{completed:[1]}};
 assert.equal(reaction(s,motion,0),'shock');
 assert.equal(reaction(s,{},0),undefined);
 assert.equal(reaction(s,{...motion,freshZeroBid:true},2,{seat:2}),'soul');
 t.table[1]={seat:1,card:55};assert.equal(reaction(s,motion,2),'sweat');
 t.silencedCall=1;assert.equal(reaction(s,motion,2),undefined);
 t.table[1].card=59;t.voided=true;assert.equal(reaction(s,motion,2),'cheer');
 t.voided=false;t.pointsBefore=1;s.players[2].points=2;s.players[2].bid=1;
 assert.equal(reaction(s,motion,2),'slump');
 s.players[2].raceScore.excused=true;assert.equal(reaction(s,motion,2),undefined);
});
