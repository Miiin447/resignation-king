import assert from 'node:assert/strict';
import test from 'node:test';
import {zeroBidBreak} from '../docs/card-arrival.mjs';

const trick=(winner,voided=false)=>({winner,voided,table:[{seat:0,card:1},{seat:1,card:2}]});
const state=(overrides={})=>({code:'ROOM',round:2,phase:'play',event:{id:23},exitRace:true,
 players:[{bid:0},{bid:0}],history:[],...overrides});
const zero={seat:0,number:1,deferred:false};
test('first actual loss of a fixed zero bid may occur in play, Teams review or final settlement',()=>{
 for(const phase of ['play','teams-review','score','end']){
  const next=state({phase,history:[trick(0)]});
  assert.deepEqual(zeroBidBreak(state(),next),zero);
  assert.equal(zeroBidBreak(next,next),null);
  assert.equal(zeroBidBreak(null,next),null);
  assert.equal(zeroBidBreak(state({round:1}),next),null);
 }
 assert.equal(zeroBidBreak(state(),state({history:[trick(0,true)]})),null);
 assert.equal(zeroBidBreak(state(),state({history:[trick(0)],players:[{bid:null},{bid:0}]})),null);
 assert.equal(zeroBidBreak(state(),state({history:[trick(0)],agreedRetirement:true})),null);
 assert.equal(zeroBidBreak(state(),state({history:[trick(0)],forfeitEnd:true})),null);
 const next=state({history:[trick(0),trick(0)]});
 assert.equal(zeroBidBreak(state({history:[trick(0)]}),next),null);
 assert.equal(zeroBidBreak(state(),next),null);
 assert.deepEqual(zeroBidBreak(next,state({history:[...next.history,trick(1)]})),{seat:1,number:3,deferred:false});
 assert.deepEqual(zeroBidBreak(state({history:[trick(0,true)]}),next),null);
});

test('AI revision defers through Teams and uses only the newly published final bid',()=>{
 const setting={event:{id:28}}, previous=state(setting);
 const history=[trick(0)];
 const teams=state({...setting,phase:'teams-review',history});
 const revising=state({...setting,phase:'bid-revision',history});
 assert.equal(zeroBidBreak(previous,teams),null);
 assert.equal(zeroBidBreak(previous,revising),null);
 assert.equal(zeroBidBreak(teams,revising),null);
 for(const prior of [teams,revising]){
  assert.equal(zeroBidBreak(prior,state({...setting,history,players:[{bid:1},{bid:0}]})),null);
  const changedToZero={...prior,players:[{bid:1},{bid:0}]};
  const next=state({...setting,history});
  assert.deepEqual(zeroBidBreak(changedToZero,next),{seat:0,number:1,deferred:true});
  assert.equal(zeroBidBreak(next,next),null);
 }
});
