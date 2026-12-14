import test from 'node:test';
import assert from 'node:assert/strict';
import {roundRecord,winScene,streak,headline,nextSeries,officeReport,linkReplay} from '../docs/office-report.mjs';
import {deskState,specialScene,windowLight,portraitMood,shiftStart} from '../docs/office-scenes.mjs';

const trick=(winner=0)=>({winner,table:[{seat:0,card:1},{seat:1,card:23},{seat:2,card:41}]});
test('the painted window follows the shown trick, including round results',()=>{
 for(const maxRounds of [3,5,7,10]){
  const s={maxRounds,round:1,trickCount:1};
  assert.equal(windowLight(s,1),'morning');
  s.round=maxRounds-1;s.trickCount=s.round;
  assert.equal(windowLight(s,s.trickCount),'sunset');
  s.round=s.trickCount=maxRounds;
  const half=Math.ceil(maxRounds/2);
  assert.equal(windowLight(s,half),'sunset');
  assert.equal(windowLight(s,half+1),'night');
  assert.equal(windowLight({...s,phase:'end'},maxRounds),'night');
 }
});
function match(){
 return {code:'A',phase:'end',exitRace:true,round:3,stressLimit:6,history:[trick()],
  players:['Kim','Park','Min'].map((name,seat)=>({seat,name,bid:0,points:seat?0:1,stress:0,raceScore:{change:0}}))};
}
test('ten special designs group identical copies and ignore ordinary cards',()=>{
 assert.equal(specialScene(51),undefined);
 assert.equal(specialScene(66),undefined);
 assert.deepEqual(Array.from({length:14},(_,i)=>specialScene(52+i)),
  ['chair','chair','chair','phone','phone','capture','capture','clock','mail','copy','hold','claim','chat','halo']);
});
test('only official low wins and uninterrupted runs trigger office deliveries',()=>{
 const s=match();
 assert.equal(winScene(s),'dump');
 s.history[0].winner=1;assert.equal(winScene(s),undefined);
 s.history.push(trick(1),trick(1));assert.equal(winScene(s),'pile');
 s.history.push({...trick(),voided:true});assert.equal(streak(s),0);assert.equal(winScene(s),undefined);
 s.history.push(trick());assert.equal(streak(s),1);
});
test('desk reflects public stress, retirement threshold and actual departures',()=>{
 const s=match();
 for(const [stress,icons] of [[-2,['plant','snack']],[-1,['plant']],[0,[]],[2,['coffee']],[3,['coffee','pile']],[4,['coffee','box']],[5,['packed']]])
  assert.deepEqual(deskState(s,{stress}),icons);
 assert.deepEqual(deskState(s,{stress:6,out:true}),['vacancy']);
 assert.deepEqual(deskState(s,{stress:6,out:true,left:true}),[]);
 assert.deepEqual(deskState({...s,exitRace:false},{stress:5}),[]);
});
test('real tricks, not doubled points, feed news; voids and excused misses do not count',()=>{
 const s=match(),p=s.players[0];
 p.points=2;
 s.history.push({...trick(),voided:true,silencedCall:0});
 const rows=roundRecord(s,s.players,String);
 assert.deepEqual(rows[0].wins,[1]);assert.equal(rows[0].blocked,0);
 assert.match(headline(s,{3:rows}),/1건 수주/);
 assert.match(headline(s,{1:rows,2:rows,3:rows}),/3라운드/);
 Object.assign(p,{bid:1,raceScore:{excused:true}});
 assert.equal(roundRecord(s,[p],String)[0].miss,false);
 Object.assign(p,{stress:4,raceScore:{change:-1}});
 assert.match(headline(s,{3:roundRecord(s,[p],String)}),/짐 풀어/);
});
test('same roster in any seating order accumulates only final titles, not a different group',()=>{
 const s=match(),labels=new Map([[0,'퇴사 성공'],[1,'만년 PM']]);
 const first=nextSeries(null,s,labels);
 s.players.reverse();
 const again=nextSeries(first,s,labels);
 assert.equal(again.games,2);assert.equal(again.rows[2].retired,2);assert.equal(again.rows[1].pm,2);
 s.players[0].name='Lee';assert.equal(nextSeries(first,s,labels).games,1);
 s.players[0].left=true;assert.equal(nextSeries(first,s,labels),null);
});
test('reopening does not add games, only an explicit rematch carries public totals',()=>{
 const old=globalThis.sessionStorage;
 let value;
 globalThis.sessionStorage={getItem:()=>value,setItem:(_,v)=>{value=v}};
 try{
  const s=match(),labels=new Map([[0,'퇴사 성공']]);
  Object.assign(s.players[0],{out:true,stress:6,bid:1,hand:['PRIVATE'],uid:'SECRET'});
  s.history[0].table[1].holds=0;
  const report=()=>officeReport(s,s.players,labels,String);
  assert.match(report().reports[0].at(-1),/1회/);
  assert.equal(report().series.games,1);
  assert.doesNotMatch(value,/PRIVATE|SECRET/);
  linkReplay('A','B');s.code='B';assert.equal(report().series.games,2);
  assert.equal(report().series.rows[0].retired,2);
  s.code='C';assert.equal(report().series.games,1);
  s.agreedRetirement=true;assert.equal(report(),undefined);
 }finally{if(old)globalThis.sessionStorage=old;else delete globalThis.sessionStorage}
});

test('stress portraits follow public stress and official outcomes',()=>{
 assert.deepEqual([-1,0,1,2,3,4,5].map(x=>portraitMood(x,6)),['calm','calm','calm','tired','tired','high','critical']);
 for(const limit of [3,5,6,10]){
  assert.equal(portraitMood(limit-1,limit),'critical');
  assert.equal(portraitMood(limit,limit,true),'free');
  assert.equal(portraitMood(-3,limit,false,'임원 등기'),'director');
  assert.equal(portraitMood(-3,limit,false,'임원 후보'),'calm');
 }
});
test('day scenes occur only at opening and first afternoon round',()=>{
 for(const maxRounds of [3,4,5,7,10]){
  const shifts=Array.from({length:maxRounds},(_,i)=>shiftStart({round:i+1,maxRounds}));
  assert.deepEqual(shifts.filter(Boolean),['blinds','lunch']);
  assert.equal(shifts.indexOf('lunch'),Math.floor(maxRounds/2));
 }
});
