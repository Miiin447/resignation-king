import assert from 'node:assert/strict';
import test from 'node:test';
import {stampTimeline} from '../docs/stamp-motion.mjs';

test('only a new stamp impression starts a timeline, and rerenders retain its clock',()=>{
 const stamps=stampTimeline();
 assert.equal(stamps.observe(1,'우수 직원',false,10),undefined);
 assert.equal(stamps.observe(1,'우수 직원',true,20),undefined);
 assert.equal(stamps.observe(1,'임원 후보',true,30),30);
 assert.equal(stamps.observe(1,'임원 후보',true,40),30);
 assert.equal(stamps.justPressed(1,530),true);
 assert.equal(stamps.justPressed(1,550),false);
 assert.equal(stamps.observe(1,'',true,700),undefined);
 assert.equal(stamps.observe(1,'우수 직원',true,720),720);
});
test('hiding or closing cancels a press without replaying the same ink',()=>{
 const stamps=stampTimeline();
 assert.equal(stamps.observe('result:1','임원 등기',true,500),500);
 stamps.cancel();
 assert.equal(stamps.observe('result:1','임원 등기',false,650),undefined);
 assert.equal(stamps.observe('result:1','임원 등기',true,710),undefined);
 stamps.clear();
 assert.equal(stamps.observe('result:1','임원 등기',true,1240),1240);
});
