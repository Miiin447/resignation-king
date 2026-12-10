import assert from 'node:assert/strict';
import * as game from './rules.mjs';
const eq=(actual,expected,label)=>assert.deepEqual(actual,expected,label);

const state=(event,hands,exitRace=false)=>({event,exitRace,carryPressure:exitRace,handGrowth:true,mode:'standard',phase:'play',round:hands[0].length,trick:1,leader:0,turn:0,order:[0,1,2],players:hands.map((hand,seat)=>({uid:'p'+seat,seat,hand:[...hand],stress:0,delta:0,points:0,bid:1,out:false})),history:[],table:[]});
function trick(s,cards){for(let n=0;n<3;n++){const p=s.players[s.turn];game.act(s,p.uid,{type:'play',value:cards[p.seat]},100);}}
const tab=[{seat:0,card:0},{seat:1,card:13},{seat:2,card:26}];
for(const [total,trick,w] of [[2,1,0],[2,2,1],[3,2,0],[3,3,1],[6,4,1]])eq(game.winning(tab,8,trick,total).seat,w,'trump midpoint');
for(const race of [false,true]){
 const s=state(18,[[55,56,0],[26,27,13],[28,29,39]],race);
 for(const cards of [[55,26,28],[56,27,29],[0,13,39]])trick(s,cards);
 eq(s.history.map(x=>x.stressEffects),[[{seat:0,amount:race?1:2}],[],[]],'crumbs once');
}
const food=state(18,[[27],[26],[28]]);trick(food,[27,26,28]);eq(food.history[0].stressEffects,[],'no cleanup if snack wins');
const clean=state(18,[[0],[13],[39]]);trick(clean,[0,13,39]);eq(clean.history[0].stressEffects,[],'no cleanup without snack');
const deadline=state(14,[[0],[13],[39]]);trick(deadline,[0,13,39]);eq(deadline.history[0].stressEffects,[{seat:0,amount:2}],'original deadline unchanged');
const staple=state(27,[[25,24,23],[13,14,15],[17,18,19]]);
for(const cards of [[25,13,17],[24,14,18],[23,15,19]])trick(staple,cards);
eq(staple.history.map(x=>x.nextLead??null),[1,1,null],'repeat rotation excluding final');
const s=state(0,[[0],[13],[26]]);s.phase='lobby';s.round=0;s.remaining=[0,8,24,27,28,30];
game.act(s,'p0',{type:'start',value:'round-hand-ai-events-v3'},0);
eq(s.event,0,'one trick event eligibility');eq(s.remaining,[8,24,27,28,30],'deferred events retained');
while(s.phase==='bid')game.act(s,s.players.find(p=>p.bid===null).uid,{type:'bid',value:1},0);
for(let i=0;i<3;i++){const p=s.players[s.turn];game.act(s,p.uid,{type:'play',value:p.hand[0]},0);}
for(const p of s.players)game.act(s,p.uid,{type:'next'},1);
game.advanceSettlement(s,2);eq(s.event,30,'second round releases deferred event');
const a=state(28,[[0,1],[13,14],[26,27]],true);trick(a,[0,13,26]);
let denied=false;try{game.act(a,'p0',{type:'revise-bid',value:-1},101);}catch(e){denied=e.message.includes('스트레스 1칸');}
eq(denied,true,'existing zero-bid guard');
const b=state(29,[[0],[1,13],[26]]);b.table=[{seat:0,card:0}];
eq(game.legal(b,b.players[1]),[1,13],'existing AI exception');
