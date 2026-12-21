const run=require('./room.cjs'),assert=require('node:assert/strict')
const id=n=>n.toString(16).padStart(32,'0')
for(let size=1;size<=5;size++){
let count=2*size
function call(i,op,cmd){let v;run({method:'POST',headers:{'content-type':'application/json'},body:{room:id(size),size,mode:'All Pick',id:id(i),nick:'GEN-'+i,op,cmd}},{setHeader(){},status(){return this},json(x){v=x}});return v}
for(let i=1;i<=count;i++)assert.equal(call(i,i===1?'create':'join').state.players.length,i)
assert.equal(call(11,'join').error,'full')
for(let i=1;i<=count;i++)call(i,'act',{type:'ready'})
let ready=call(1,'poll').state.players
assert.equal(ready.filter(p=>p.ready).length,count);assert.equal(new Set(ready.map(x=>x.pos)).size,count)
call(2,'act',{type:'chat',text:'Hi'})
assert.equal(call(1,'poll').messages[0].text,'GEN-2 · Hi')
call(2,'act',{type:'map',ok:true})
let second=call(1,'poll').state.players[1]
assert.equal(second.map,true);assert.equal(second.ready,false)
call(2,'leave');assert.equal(call(1,'poll').state.players.length,count-1)
call(1,'leave');assert.equal(call(3,'poll').error,'missing')
console.log('PASS',size+'v'+size,'full + ready + chat + leave + owner close')
}
