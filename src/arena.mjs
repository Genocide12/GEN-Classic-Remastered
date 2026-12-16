// Independent training arena, synthetic values. Not a verified iCCup implementation.
export const HZ=30, DT=1/HZ, LIMIT=38;
export const SPELLS=Object.freeze({
 Q:{name:'Крюк',mana:35,cooldown:9,range:16},
 W:{name:'Удар',mana:25,cooldown:5,range:4},
 E:{name:'Лечение',mana:30,cooldown:12,range:0},
 R:{name:'Рывок',mana:45,cooldown:18,range:10}
});
const clamp=(v,a,b)=>Math.max(a,Math.min(b,v));
export const distance=(a,b)=>Math.hypot(a.x-b.x,a.z-b.z);
const point=(x,z)=>({x:clamp(x,-LIMIT,LIMIT),z:clamp(z,-LIMIT,LIMIT)});
function unit(id,team,kind,x,z,stats={}) {
 return {id,team,kind,x,z,hp:100,maxHp:100,speed:3.2,range:1.9,damage:12,period:30,ready:0,order:null,heading:0,respawn:0,...stats};
}
export function createArena(){
 const w={tick:0,next:0,gold:600,kills:0,deaths:0,lastHits:0,mana:150,maxMana:150,cooldowns:{Q:0,W:0,E:0,R:0},units:[],projectiles:[],events:[],result:null};
 w.units.push(unit('hero',1,'hero',-7,-7,{hp:640,maxHp:640,speed:6,damage:48,period:34,range:2.4}));
 w.units.push(unit('ally-tower',1,'tower',-24,-24,{hp:1200,maxHp:1200,speed:0,range:11,damage:52,period:30}));
 w.units.push(unit('enemy-tower',2,'tower',24,24,{hp:1200,maxHp:1200,speed:0,range:11,damage:52,period:30}));
 w.units.push(unit('rival',2,'rival',9,9,{hp:510,maxHp:510,speed:4,range:2.1,damage:32,period:36}));
 wave(w);
 return w;
}
function wave(w){
 for(const team of [1,2]) for(let i=0;i<4;i++){
 const s=team===1?-1:1, ranged=i===3;
 w.units.push(unit('c'+(++w.next),team,ranged?'ranged':'creep',s*(12+i*1.6)+i*.45,s*(12+i*1.6)-i*.45,{hp:ranged?175:240,maxHp:ranged?175:240,range:ranged?8:1.9,damage:ranged?19:15}));
 }
}
export const hero=w=>w.units.find(u=>u.id==='hero');
export function order(w,type,target){
 const h=hero(w); if(!h||h.hp<=0||w.result)return false;
 if(type==='stop'){h.order=null;return true;}
 if(type==='move'&&target&&Number.isFinite(target.x)&&Number.isFinite(target.z)){h.order={type,...point(target.x,target.z)};return true;}
 if(type==='attack'){
 const u=w.units.find(u=>u.id===target&&u.hp>0&&u.team!==h.team);
 if(u){h.order={type,target:u.id};return true;}
 }
 return false;
}
function event(w,type,x,z,value){w.events.push({type,x,z,value});}
function hurt(w,u,amount,attacker){
 if(u.hp<=0)return;
 u.hp=Math.max(0,u.hp-amount);event(w,'hit',u.x,u.z,amount);
 if(u.hp===0){
 event(w,'death',u.x,u.z,u.id);
 if(u.kind==='tower'){w.result=u.team===2?'victory':'defeat';return;}
 if(u.kind==='hero'){w.deaths++;u.respawn=w.tick+HZ*8;u.order=null;}
 if(u.kind==='rival')u.respawn=w.tick+HZ*12;
 if(attacker==='hero'&&u.team===2){
 const reward=u.kind==='rival'?200:40;w.gold+=reward;
 if(u.kind==='rival')w.kills++;else w.lastHits++;
 event(w,'gold',u.x,u.z,reward);
 }
 }
}
function move(u,x,z,stop=0){
 const d=Math.hypot(x-u.x,z-u.z), step=Math.min(u.speed*DT,Math.max(0,d-stop));
 if(d>0.00001){u.heading=Math.atan2(x-u.x,z-u.z);u.x+=step*(x-u.x)/d;u.z+=step*(z-u.z)/d;}
 return d<=step+stop+.00001;
}
function nearest(w,u,r){
 let best=null,dd=r;
 for(const v of w.units){if(v.team===u.team||v.hp<=0)continue;const d=distance(u,v);if(d<dd){best=v;dd=d;}}
 return best;
}
export function cast(w,key,target){
 const h=hero(w),s=SPELLS[key];
 if(!s||h.hp<=0||w.result||w.mana<s.mana||w.tick<w.cooldowns[key])return false;
 if((key==='Q'||key==='R')&&(!target||!Number.isFinite(target.x)||!Number.isFinite(target.z)||distance(h,target)<.001))return false;
 w.mana-=s.mana;w.cooldowns[key]=w.tick+s.cooldown*HZ;
 if(key==='Q'){
 const d=distance(h,target);
 w.projectiles.push({x:h.x,z:h.z,dx:(target.x-h.x)/d,dz:(target.z-h.z)/d,left:s.range,owner:h.id});
 event(w,'cast',h.x,h.z,'Q');
 }else if(key==='W'){
 for(const u of w.units)if(u.team!==h.team&&u.hp>0&&u.kind!=='tower'&&distance(h,u)<=s.range)hurt(w,u,70,h.id);
 event(w,'pulse',h.x,h.z,s.range);
 }else if(key==='E'){h.hp=Math.min(h.maxHp,h.hp+140);event(w,'heal',h.x,h.z,140);}
 else {
 const d=distance(h,target),p=point(h.x+(target.x-h.x)*Math.min(1,s.range/d),h.z+(target.z-h.z)*Math.min(1,s.range/d));
 event(w,'blink',h.x,h.z,0);h.x=p.x;h.z=p.z;h.order=null;event(w,'blink',h.x,h.z,0);
 }
 return true;
}
export function step(w){
 if(w.result)return w;
 w.tick++;
 w.mana=Math.min(w.maxMana,w.mana+DT*2);
 if(w.tick%(HZ*25)===0)wave(w);
 const h=hero(w);
 for(const u of w.units){
 if(u.hp<=0){
 if(u.respawn&&w.tick>=u.respawn){u.hp=u.maxHp;u.x=u.team===1?-24:24;u.z=u.x;u.order=null;u.respawn=0;if(u.id==='hero')w.mana=w.maxMana;}
 continue;
 }
 if(u.pulled){
 const d=distance(u,h),step=Math.min(18*DT,Math.max(0,d-1.6));
 if(d>.001){u.x+=(h.x-u.x)*step/d;u.z+=(h.z-u.z)*step/d;}
 if(d<=step+1.6||h.hp<=0)u.pulled=false;
 continue;
 }
 if(u.kind!=='hero'){
 const t=nearest(w,u,u.kind==='tower'?u.range:9);
 if(t)u.order={type:'attack',target:t.id};
 else if(u.kind!=='tower')u.order={type:'move',x:u.team===1?32:-32,z:u.team===1?32:-32};
 else u.order=null;
 }
 if(!u.order)continue;
 if(u.order.type==='move'){if(move(u,u.order.x,u.order.z))u.order=null;}
 else{
 const t=w.units.find(v=>v.id===u.order.target&&v.hp>0);
 if(!t){u.order=null;continue;}
 if(distance(u,t)>u.range)move(u,t.x,t.z,u.range*.85);
 else if(w.tick>=u.ready){u.ready=w.tick+u.period;u.heading=Math.atan2(t.x-u.x,t.z-u.z);hurt(w,t,u.damage,u.id);event(w,'attack',u.x,u.z,t.id);}
 }
 }
 for(const p of w.projectiles){
 const travel=Math.min(20*DT,p.left);
 let target=null,along=travel+1;
 for(const u of w.units){
 if(u.team===1||u.hp<=0||u.kind==='tower')continue;
 const x=u.x-p.x,z=u.z-p.z,projection=x*p.dx+z*p.dz,side=Math.abs(x*p.dz-z*p.dx);
 if(projection>=-.7&&projection<=travel+.7&&side<.85&&projection<along){target=u;along=projection;}
 }
 if(target){hurt(w,target,100,p.owner);if(target.hp>0)target.pulled=true;p.left=0;event(w,'hook',target.x,target.z,target.id);}
 else{p.x+=p.dx*travel;p.z+=p.dz*travel;p.left-=travel;}
 }
 w.projectiles=w.projectiles.filter(p=>p.left>.001);
 w.units=w.units.filter(u=>u.hp>0||['hero','rival','tower'].includes(u.kind));
 return w;
}
