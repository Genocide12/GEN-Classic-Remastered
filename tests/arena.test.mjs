import {test} from 'node:test';
import assert from 'node:assert/strict';
import {createArena,hero,order,cast,step,HZ,distance,SPELLS} from '../src/arena.mjs';

const run=(w,n)=>{for(let i=0;i<n;i++)step(w);return w;};
test('fixed simulation moves hero six units in one second',()=>{const w=createArena(),h=hero(w);order(w,'move',{x:h.x+20,z:h.z});run(w,HZ);assert.ok(Math.abs(h.x+1)<.00001);});
test('bounds clamp and stop',()=>{const w=createArena(),h=hero(w);order(w,'move',{x:999,z:999});assert.equal(h.order.x,38);order(w,'stop');run(w,5);assert.equal(h.x,-7);});
test('invalid input cannot spend mana',()=>{const w=createArena();assert.equal(cast(w,'Q',{x:NaN,z:0}),false);assert.equal(w.mana,150);assert.equal(order(w,'attack','hero'),false);});
test('heal capped and cooldown enforced',()=>{const w=createArena(),h=hero(w);h.hp=600;assert.ok(cast(w,'E'));assert.equal(h.hp,640);assert.equal(w.mana,120);assert.equal(cast(w,'E'),false);});
test('blink distance capped',()=>{const w=createArena(),h=hero(w);assert.ok(cast(w,'R',{x:30,z:-7}));assert.equal(h.x,3);});
test('hook hits enemy and pulls gradually',()=>{const w=createArena(),h=hero(w),v=w.units.find(u=>u.id==='rival');w.units=w.units.filter(u=>u.id==='hero'||u.id==='rival');v.x=h.x+12;v.z=h.z;v.speed=0;assert.ok(cast(w,'Q',v));run(w,25);assert.equal(v.hp,410);assert.ok(v.pulled||distance(h,v)<2);assert.ok(distance(h,v)<12);});
test('pulse hits only nearby enemy non-buildings',()=>{const w=createArena(),h=hero(w),v=w.units.find(u=>u.id==='rival');v.x=h.x+2;v.z=h.z;assert.ok(cast(w,'W'));assert.equal(v.hp,440);assert.equal(h.hp,640);});
test('repeatable world state',()=>{const a=createArena(),b=createArena();for(const w of [a,b]){order(w,'move',{x:3,z:3});run(w,90);}assert.deepEqual(a,b);});
test('wave spawns after 25 seconds',()=>{const w=createArena();w.units=w.units.filter(u=>u.id==='hero');run(w,HZ*25);assert.equal(w.units.filter(u=>u.id.startsWith('c')).length,8);});
