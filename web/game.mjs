import {createArena,hero,order,cast,step,HZ,SPELLS,distance} from '../src/arena.mjs';
const $=id=>document.getElementById(id);
const canvas=$('view'),status=$('status');
let engine,scene,shadow,fx,camera,world=createArena(),chosen=null,hover=null,acc=0,last=0,frameLast=0,frames=0,fpsTime=0,noticeUntil=0,settingsOpen=false;
const visuals=new Map(), effects=[];
const saved=(()=>{try{return JSON.parse(localStorage.getItem('gen-arena-settings')||'{}')||{};}catch{return {};}})();
const config={quality:'1',limit:'0',aa:true,shadows:true,zoom:'23',language:'ru',...saved};
const B=globalThis.BABYLON;
let targetMark,hookLine,mapctx,grounds=[];
function say(ru,en=ru){$('notice').textContent=config.language==='en'?en:ru;$('notice').style.opacity=1;noticeUntil=performance.now()+2300;}
function color(hex){return B.Color3.FromHexString(hex);}
function material(name,hex,emissive=false){const m=new B.StandardMaterial(name,scene);m.diffuseColor=color(hex);m.specularColor=new B.Color3(.08,.09,.08);if(emissive)m.emissiveColor=color(hex).scale(.7);return m;}
let mats={};
function mesh(name,kind,opts,mat,pos,parent){let m=B.MeshBuilder[kind](name,opts,scene);m.material=mat;if(parent)m.parent=parent;if(pos)m.position.set(...pos);m.isPickable=false;return m;}
function addShadow(m){shadow.addShadowCaster(m);}
function seed(n){let s=n;return()=>{s=(Math.imul(s,1664525)+1013904223)>>>0;return s/4294967296;};}
function groundTexture(){
 const tex=new B.DynamicTexture('ground',{width:512,height:512},scene,false),c=tex.getContext(),r=seed(91);
 c.fillStyle='#49633b';c.fillRect(0,0,512,512);
 for(let i=0;i<9000;i++){const v=Math.floor(50+r()*50);c.fillStyle='rgba('+v+','+(v+20)+','+(v-15)+',0.28)';c.fillRect(r()*512,r()*512,2+r()*6,1+r()*4);}
 tex.update();tex.uScale=8;tex.vScale=8;return tex;
}
function initScene(){
 engine=new B.Engine(canvas,true,{preserveDrawingBuffer:false,stencil:true,adaptToDeviceRatio:false});
 scene=new B.Scene(engine);scene.clearColor=new B.Color4(.065,.105,.08,1);scene.skipPointerMovePicking=true;
 camera=new B.ArcRotateCamera('classic',-Math.PI/2,Math.PI/3.15,32,new B.Vector3(0,0,0),scene);
 camera.mode=B.Camera.ORTHOGRAPHIC_CAMERA;camera.minZ=.1;camera.maxZ=150;scene.activeCamera=camera;
 const hemi=new B.HemisphericLight('sky',new B.Vector3(.2,1,.3),scene);hemi.intensity=.78;hemi.groundColor=color('#63734f');
 const sun=new B.DirectionalLight('sun',new B.Vector3(-.6,-1,.4),scene);sun.position=new B.Vector3(20,35,-20);sun.intensity=.85;
 shadow=new B.ShadowGenerator(1024,sun);shadow.useBlurExponentialShadowMap=true;shadow.blurKernel=12;
 mats={grass:material('grass','#49633b'),stone:material('stone','#77766a'),stoneDark:material('stoneDark','#4a5042'),tree:material('tree','#23482d'),leaf:material('leaf','#385b30'),wood:material('wood','#6b4a30'),water:material('water','#326779'),ally:material('ally','#6bb76c'),enemy:material('enemy','#b7473f'),gold:material('gold','#c8ae69'),steel:material('steel','#758996'),skin:material('skin','#aeb28b'),hero:material('hero','#625b9d'),rival:material('rival','#97464a'),ring:material('ring','#9be65a',true),red:material('red','#f05d50',true),blue:material('blue','#75b8ff',true)};
 mats.grass.diffuseTexture=groundTexture();
 const g=mesh('terrain','CreateGround',{width:82,height:82},mats.grass,[0,0,0]);g.isPickable=true;g.receiveShadows=true;grounds.push(g);
 const river=mesh('river','CreateGround',{width:7,height:112},mats.water,[0,.012,0]);river.rotation.y=-Math.PI/4;river.isPickable=true;grounds.push(river);
 const lane=mesh('lane','CreateGround',{width:8,height:105},mats.stoneDark,[0,.026,0]);lane.rotation.y=Math.PI/4;lane.isPickable=true;lane.receiveShadows=true;grounds.push(lane);
 const rnd=seed(123);
 for(let i=0;i<230;i++){
 const t=(rnd()-.5)*95,lateral=(rnd()-.5)*7.4;
 const x=(t+lateral)*Math.SQRT1_2,z=(t-lateral)*Math.SQRT1_2;
 if(Math.abs(x)>39||Math.abs(z)>39)continue;
 const slab=mesh('flagstone','CreateBox',{width:.7+rnd()*1.7,height:.065,depth:.6+rnd()*1.3},rnd()<.5?mats.stone:mats.stoneDark,[x,.055,z]);slab.rotation.y=Math.PI/4+(rnd()-.5)*.4;slab.receiveShadows=true;
 }
 // Instanced original procedural scenery, no Warcraft assets.
 const trunk=mesh('trunk','CreateCylinder',{height:2.2,diameterTop:.25,diameterBottom:.48,tessellation:7},mats.wood,[0,-100,0]);
 const leaf=mesh('foliage','CreateCylinder',{height:3.5,diameterTop:0,diameterBottom:2.9,tessellation:9},mats.tree,[0,-100,0]);
 const crown=mesh('crown','CreateCylinder',{height:2.4,diameterTop:0,diameterBottom:2.2,tessellation:8},mats.leaf,[0,-100,0]);
 for(let i=0;i<225;i++){
 const x=(rnd()-.5)*76,z=(rnd()-.5)*76;if(Math.abs(x-z)<10||Math.abs(x+z)<6)continue;
 const s=.65+rnd()*.65;
 for(const [base,y] of [[trunk,1.1],[leaf,2.4],[crown,4.0]]){const m=base.createInstance('tree-'+i+'-'+y);m.position.set(x,y*s,z);m.scaling.setAll(s);m.rotation.y=rnd()*Math.PI;m.isPickable=false;}
 }
 for(const side of [-1,1]){
 const p=side*33;
 const base=mesh('base','CreateCylinder',{height:.45,diameter:11,tessellation:8},mats.stone,[p,.24,p]);base.receiveShadows=true;
 mesh('altar','CreateCylinder',{height:2.6,diameterTop:2.3,diameterBottom:4.7,tessellation:6},mats.stoneDark,[p,1.6,p]);
 const crystal=mesh('crystal','CreatePolyhedron',{type:1,size:2.2},side===-1?mats.blue:mats.red,[p,4,p]);crystal.scaling.y=1.6;addShadow(crystal);
 }
 targetMark=mesh('target','CreateTorus',{diameter:1.3,thickness:.07,tessellation:28},mats.ring,[0,.16,0]);targetMark.setEnabled(false);
 mapctx=$('map').getContext('2d');applySettings();syncVisuals();
}
function makeVisual(u){
 const root=new B.TransformNode(u.id,scene),body=[];
 const add=(name,kind,opts,mat,pos)=>{const m=mesh(u.id+'-'+name,kind,opts,mat,pos,root);m.isPickable=true;m.metadata={unit:u.id};body.push(m);addShadow(m);return m;};
 const team=u.team===1?mats.ally:mats.enemy, big=u.kind==='hero'||u.kind==='rival';
 if(u.kind==='tower'){
 add('base','CreateCylinder',{height:.8,diameterBottom:3.8,diameterTop:3,tessellation:8},mats.stone,[0,.4,0]);
 add('shaft','CreateCylinder',{height:3.5,diameterBottom:2.2,diameterTop:1.3,tessellation:8},mats.stoneDark,[0,2.3,0]);
 add('top','CreateCylinder',{height:.6,diameter:2.5,tessellation:8},mats.stone,[0,4.2,0]);
 add('gem','CreatePolyhedron',{type:1,size:.8},u.team===1?mats.blue:mats.red,[0,5,0]);
 }else{
 const s=big?1.15:.66, armor=big?(u.team===1?mats.hero:mats.rival):team;
 const torso=add('torso','CreateSphere',{diameter:1.4*s,segments:12},armor,[0,1.3*s,0]);torso.scaling.set(1,1.05,.72);
 const head=add('head','CreateSphere',{diameter:.65*s,segments:10},mats.skin,[0,2.22*s,0]);head.scaling.y=1.14;
 add('helm','CreateCylinder',{height:.28*s,diameterTop:.3*s,diameterBottom:.7*s,tessellation:8},mats.steel,[0,2.48*s,0]);
 for(const x of [-.7,.7]){
 add('arm'+x,'CreateSphere',{diameter:.62*s,segments:8},armor,[x*s,1.43*s,.05]);
 add('boot'+x,'CreateBox',{width:.38*s,height:.75*s,depth:.52*s},mats.steel,[x*.48*s,.38*s,.05]);
 }
 const sword=add('weapon','CreateBox',{width:.17*s,height:1.55*s,depth:.18*s},mats.gold,[.9*s,1.02*s,.55*s]);sword.rotation.x=-.6;
 }
 const bar=mesh(u.id+'-hp','CreatePlane',{width:u.kind==='tower'?3:1.8,height:.13},team,[0,u.kind==='tower'?5.8:3.0,0],root);bar.billboardMode=B.Mesh.BILLBOARDMODE_ALL;
 const bg=mesh(u.id+'-hpbg','CreatePlane',{width:u.kind==='tower'?3.1:1.9,height:.21},mats.stoneDark,[0,u.kind==='tower'?5.8:3.0,0],root);bg.billboardMode=B.Mesh.BILLBOARDMODE_ALL;bg.position.z=-.03;
 const ring=mesh(u.id+'-ring','CreateTorus',{diameter:big?1.9:1.25,thickness:.065,tessellation:24},u.team===1?mats.ring:mats.red,[0,.12,0],root);ring.setEnabled(u.kind==='hero');
 return {root,body,bar,bg,ring};
}
function syncVisuals(){
 const ids=new Set(world.units.map(u=>u.id));
 for(const [id,v] of visuals)if(!ids.has(id)){v.root.dispose();visuals.delete(id);}
 for(const u of world.units){
 let v=visuals.get(u.id);if(!v){v=makeVisual(u);visuals.set(u.id,v);}
 v.root.setEnabled(u.hp>0);v.root.position.set(u.x,0,u.z);v.root.rotation.y=u.heading;
 v.bar.scaling.x=Math.max(.001,u.hp/u.maxHp);
 }
 const h=hero(world),p=world.projectiles[0];
 if(hookLine){hookLine.dispose();hookLine=null;}
 const pulled=world.units.find(u=>u.pulled);
 if(p||pulled){const t=p||pulled;hookLine=B.MeshBuilder.CreateLines('hook',{points:[new B.Vector3(h.x,1.2,h.z),new B.Vector3(t.x,1.2,t.z)]},scene);hookLine.color=color('#e4d7aa');hookLine.isPickable=false;}
 for(const e of world.events){
 if(e.type==='gold')say('+'+e.value+' золота','+'+e.value+' gold');
 if(['pulse','heal','blink','hook'].includes(e.type)){
 const m=mesh('effect','CreateTorus',{diameter:e.type==='pulse'?8:2,thickness:.12,tessellation:28},e.type==='heal'?mats.ring:mats.blue,[e.x,.25,e.z]);effects.push({m,end:performance.now()+450});
 }
 }
 world.events.length=0;
 for(let i=effects.length-1;i>=0;i--)if(performance.now()>effects[i].end){effects[i].m.dispose();effects.splice(i,1);}
}
function renderMap(){
 const c=mapctx,w=160,h=160;c.fillStyle='#15251b';c.fillRect(0,0,w,h);
 c.strokeStyle='#786a4b';c.lineWidth=7;c.beginPath();c.moveTo(6,154);c.lineTo(154,6);c.stroke();
 c.strokeStyle='#345c72';c.lineWidth=6;c.beginPath();c.moveTo(6,6);c.lineTo(154,154);c.stroke();
 for(const u of world.units)if(u.hp>0){c.fillStyle=u.id==='hero'?'#f7e6a1':u.team===1?'#69b867':'#e26a59';const x=(u.x+40)*2,z=(40-u.z)*2,s=u.kind==='tower'?6:u.id==='hero'?5:3;c.fillRect(x-s/2,z-s/2,s,s);}
 c.strokeStyle='#fff9';c.lineWidth=1;const t=camera.target;c.strokeRect((t.x+40)*2-20,(40-t.z)*2-15,40,30);
}
function ui(){
 const h=hero(world),seconds=Math.floor(world.tick/HZ);
 $('timer').textContent=String(Math.floor(seconds/60)).padStart(2,'0')+':'+String(seconds%60).padStart(2,'0');
 $('hp').textContent=Math.ceil(h.hp)+' / '+h.maxHp;$('mp').textContent=Math.floor(world.mana)+' / '+world.maxMana;
 $('hpbar').style.width=h.hp/h.maxHp*100+'%';$('mpbar').style.width=world.mana/world.maxMana*100+'%';
 $('gold').textContent=world.gold;$('kd').textContent=world.kills+'/'+world.deaths;$('lh').textContent=world.lastHits;
 for(const b of document.querySelectorAll('[data-key]')){const k=b.dataset.key,left=Math.max(0,(world.cooldowns[k]-world.tick)/HZ);b.querySelector('em').textContent=left?Math.ceil(left):'';b.classList.toggle('active',chosen===k);b.disabled=left>0||world.mana<SPELLS[k].mana||h.hp<=0;}
 if(world.result){status.hidden=false;status.textContent=(world.result==='victory'?'Победа / Victory':'Поражение / Defeat')+' — Настройки → Начать заново';}
 if(h.hp<=0&&!world.result){status.hidden=false;status.textContent='Возрождение / Respawn: '+Math.max(0,Math.ceil((h.respawn-world.tick)/HZ))+' s';}
 else if(!world.result)status.hidden=true;
 renderMap();
}
function zoom(){const half=Number(config.zoom)/2,aspect=canvas.clientWidth/Math.max(1,canvas.clientHeight);camera.orthoTop=half;camera.orthoBottom=-half;camera.orthoLeft=-half*aspect;camera.orthoRight=half*aspect;}
function applySettings(){
 engine.setHardwareScalingLevel(Number(config.quality)||1);
 if(fx){fx.dispose();fx=null;}if(config.aa)fx=new B.FxaaPostProcess('fxaa',1,camera);
 scene.shadowsEnabled=!!config.shadows;zoom();
}
function save(){try{localStorage.setItem('gen-arena-settings',JSON.stringify(config));}catch{}}
function pickPoint(){const hit=scene.pick(scene.pointerX,scene.pointerY,m=>grounds.includes(m));return hit?.hit?{x:hit.pickedPoint.x,z:hit.pickedPoint.z}:null;}
function pointFromEvent(e){const r=canvas.getBoundingClientRect();return scene.pick(e.clientX-r.left,e.clientY-r.top,m=>grounds.includes(m));}
function spell(key){
 if(key==='W'||key==='E'){if(!cast(world,key))say('Способность недоступна','Ability unavailable');return;}
 chosen=key;say('ЛКМ — указать цель; Esc — отмена','Left click to aim; Esc cancels');
 $('aim').textContent=SPELLS[key].name+' / '+key;
}
function targetSpell(p){if(!p||!chosen)return;const ok=cast(world,chosen,p);say(ok?'Способность применена':'Способность недоступна',ok?'Ability cast':'Ability unavailable');chosen=null;$('aim').textContent='Выбери цель мышью / Aim with mouse';}
function center(x,z){camera.target.set(Math.max(-32,Math.min(32,x)),0,Math.max(-32,Math.min(32,z)));}
function setupInput(){
 canvas.addEventListener('contextmenu',e=>e.preventDefault());
 canvas.addEventListener('pointermove',e=>{const r=canvas.getBoundingClientRect();hover={x:e.clientX-r.left,y:e.clientY-r.top};});
 canvas.addEventListener('pointerleave',()=>hover=null);
 canvas.addEventListener('pointerdown',e=>{
 canvas.focus();const r=canvas.getBoundingClientRect(),x=e.clientX-r.left,y=e.clientY-r.top;
 const p=scene.pick(x,y,m=>grounds.includes(m));
 if(e.button===0&&chosen){targetSpell(p.hit?{x:p.pickedPoint.x,z:p.pickedPoint.z}:null);return;}
 if(e.button!==2)return; e.preventDefault();chosen=null;
 const hit=scene.pick(x,y,m=>!!m.metadata?.unit);
 if(hit.hit&&order(world,'attack',hit.pickedMesh.metadata.unit)){say('Атака / Attack');return;}
 if(p.hit){const pt={x:p.pickedPoint.x,z:p.pickedPoint.z};order(world,'move',pt);targetMark.position.set(pt.x,.15,pt.z);targetMark.setEnabled(true);}
 });
 canvas.addEventListener('wheel',e=>{e.preventDefault();config.zoom=String(Math.max(14,Math.min(33,Number(config.zoom)+Math.sign(e.deltaY))));$('zoom').value=config.zoom;zoom();save();},{passive:false});
 $('map').addEventListener('pointerdown',e=>{const r=e.currentTarget.getBoundingClientRect();center((e.clientX-r.left)/r.width*80-40,40-(e.clientY-r.top)/r.height*80);});
 addEventListener('keydown',e=>{if(settingsOpen||e.repeat||e.target instanceof HTMLInputElement||e.target instanceof HTMLSelectElement)return;const k=e.code;
 if(['Space','KeyQ','KeyW','KeyE','KeyR','KeyS','Escape','F11'].includes(k))e.preventDefault();
 if(k==='Space'){const h=hero(world);center(h.x,h.z);}else if(k==='KeyS'){chosen=null;order(world,'stop');targetMark.setEnabled(false);}
 else if(k==='Escape'){chosen=null;}else if(k==='F11'){toggleFullscreen();}else if(/^Key[QWER]$/.test(k))spell(k.slice(-1));
 });
 for(const b of document.querySelectorAll('[data-key]'))b.onclick=()=>{spell(b.dataset.key);canvas.focus();};
 for(const id of ['quality','limit','aa','shadows','zoom','language']){const el=$(id);if(el.type==='checkbox')el.checked=!!config[id];else el.value=config[id];el.addEventListener('change',()=>{config[id]=el.type==='checkbox'?el.checked:el.value;save();applySettings();});}
 $('settings').onclick=()=>{$('panel').showModal();settingsOpen=true;hover=null;};
 $('panel').addEventListener('close',()=>{settingsOpen=false;canvas.focus();});
 $('fullscreen').onclick=toggleFullscreen;$('restart').onclick=()=>{for(const v of visuals.values())v.root.dispose();visuals.clear();world=createArena();chosen=null;center(-5,-5);$('panel').close();};
 addEventListener('resize',()=>{engine.resize();zoom();});
}
async function toggleFullscreen(){try{if(document.fullscreenElement)await document.exitFullscreen();else await document.documentElement.requestFullscreen();}catch{say('Полноэкранный режим недоступен','Fullscreen unavailable');}}
function loop(){
 const now=performance.now(),dt=Math.min(.12,(now-(last||now))/1000);last=now;
 if(!settingsOpen){
 acc+=dt;while(acc>=1/HZ){step(world);acc-=1/HZ;}
 if(hover){let x=0,z=0;if(hover.x<18)x=-1;if(hover.x>canvas.clientWidth-18)x=1;if(hover.y<18)z=1;if(hover.y>canvas.clientHeight-18)z=-1;center(camera.target.x+x*dt*14,camera.target.z+z*dt*14);}
 }
 if(now>noticeUntil)$('notice').style.opacity=0;
 const limit=Number(config.limit);if(limit&&now-frameLast<1000/limit-.5)return;frameLast=now;
 syncVisuals();scene.render();frames++;
 if(now-fpsTime>300){$('fps').textContent=Math.round(frames*1000/(now-fpsTime))+' FPS';fpsTime=now;frames=0;ui();}
}
try{if(!B)throw Error('3D CDN unavailable');initScene();setupInput();center(-5,-5);ui();status.hidden=true;engine.runRenderLoop(loop);}
catch(err){console.error(err);status.hidden=false;status.textContent='Не удалось запустить 3D. Проверь WebGL, подключение к интернету и перезагрузи страницу. / 3D unavailable: '+err.message;}
