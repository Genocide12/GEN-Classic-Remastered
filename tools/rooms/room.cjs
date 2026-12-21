const rooms=new Map()
const valid=x=>typeof x==='string'&&/^[a-f0-9]{32}$/.test(x)
const end=(res,body)=>res.status(200).json(body)
module.exports=function(req,res){
 res.setHeader('Cache-Control','private, no-store')
 if(req.method!=='POST'||!String(req.headers['content-type']).startsWith('application/json'))return res.status(400).json({error:'invalid'})
 const {room,id,op,nick,size,mode,cmd}=req.body||{}
 if(!valid(room)||!valid(id))return res.status(400).json({error:'invalid'})
 const now=Date.now(),limit=180000
 for(let [k,r] of rooms)if(now-r.owner.seen>limit)rooms.delete(k)
 let r=rooms.get(room)
 if(!r&&op==='create'&&rooms.size<100&&Number.isInteger(size)&&size>0&&size<=5&&typeof mode==='string'&&mode.length<32){
 r={size,mode,players:new Map(),owner:{seen:now},seq:0,messages:[],version:0};rooms.set(room,r)
 }else if(op==='create')return end(res,{error:'retry'})
 if(!r)return end(res,{error:'missing'})
 for(const [key,p] of r.players)if(now-p.seen>limit){r.players.delete(key);r.version++}
 let player=r.players.get(id)
 if(!player&&['join','create'].includes(op)){
 const list=[...r.players.values()]
 if(list.length===r.size*2)return end(res,{error:'full'})
 if(typeof nick!=='string'||!nick.trim()||nick.length>20||list.some(p=>p.nick.toLowerCase()===nick.trim().toLowerCase()))return end(res,{error:'nick'})
 let pos=0;while(list.some(p=>p.pos===pos))pos=pos>=r.size?pos-r.size+1:pos+r.size
 player={id:++r.seq,nick:nick.trim(),pos,map:req.body.map===true,ready:false,seen:now}
 r.players.set(id,player);if(op==='create')r.owner=player;r.version++
 }
 if(!player)return end(res,{error:'missing'})
 player.seen=now
 if(op==='leave'){r.players.delete(id);if(player===r.owner)rooms.delete(room);r.version++;return end(res,{left:true})}
 if(cmd?.type==='chat'&&typeof cmd.text==='string'&&cmd.text.trim()&&(!player.chat||now-player.chat>300)){
 player.chat=now;r.messages.push({n:++r.version,text:player.nick+' · '+cmd.text.trim().slice(0,180)});r.messages=r.messages.slice(-30)
 }
 if(cmd?.type==='map'&&typeof cmd.ok==='boolean'&&player.map!==cmd.ok){player.map=cmd.ok;player.ready=false;r.version++}
 if(cmd?.type==='ready'){player.ready=typeof cmd.value==='boolean'?cmd.value:!player.ready;r.version++}
 if(cmd?.type==='move'&&Number.isInteger(cmd.pos)&&cmd.pos>=0&&cmd.pos<r.size*2&&![...r.players.values()].some(p=>p.pos===cmd.pos)){
 player.pos=cmd.pos;player.ready=false;r.version++
 }
 return end(res,{me:player.id,version:r.version,messages:r.messages,state:{size:r.size,mode:r.mode,players:[...r.players.values()].map(({id,nick,pos,ready,map})=>({id,nick,pos,ready,map}))}})
}
