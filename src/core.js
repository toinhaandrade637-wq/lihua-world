// All design coordinates use east / north / elevation, in metres. No implicit axis swaps.
'use strict';
const PI=Math.PI,TAU=2*PI,{sin,cos,pow,sqrt,abs,max,min,exp,hypot}=Math;
const mix=(a,b,u)=>a+(b-a)*u,clamp=(x,a=0,b=1)=>max(a,min(b,x));
const blend=(a,b,t)=>a.map((v,i)=>mix(v,b[i],t)),plus=(a,b)=>a.map((v,i)=>v+b[i]),
 minus=(a,b)=>a.map((v,i)=>v-b[i]),times=(a,k)=>a.map(v=>v*k),
 dot=(a,b)=>a[0]*b[0]+a[1]*b[1]+a[2]*b[2],length3=a=>hypot(...a),
 unit=a=>times(a,1/(length3(a)||1)),cross=([x,y,z],[u,v,w])=>[y*w-z*v,z*u-x*w,x*v-y*u];
const ease=t=>(t=clamp(t),t*t*(3-2*t));
const UP=[0,0,1],ZERO=[0,0,0];
function rng(seed=7){return ()=>((seed=Math.imul(1664525,seed)+1013904223)>>>0)/4294967296}
function matmul(a,b){
 const m=new Float32Array(16);
 for(let i=0;i<16;i++)for(let k=0;k<4;k++)m[i]+=a[(i%4)+4*k]*b[(i&12)+k];
 return m;
}
function axes(eye,to){
 const f=unit(minus(to,eye)), r=unit(cross(f,abs(f[2])>.9999999?[0,1,0]:UP)), u=cross(r,f);
 return [r,u,f];
}
function view(eye,to){
 const [r,u,f]=axes(eye,to);
 return [r[0],u[0],-f[0],0,r[1],u[1],-f[1],0,r[2],u[2],-f[2],0,-dot(r,eye),-dot(u,eye),dot(f,eye),1];
}
function projection(fov,aspect,n,far){
 const y=1/Math.tan(fov*PI/360),q=n-far;
 return [y/aspect,0,0,0,0,y,0,0,0,0,(far+n)/q,-1,0,0,2*far*n/q,0];
}
function planes(m){
 return [0,1,2].flatMap(i=>[1,-1].map(sign=>{
  let p=[0,4,8,12].map(j=>m[j+3]+sign*m[j+i]);
  return times(p,1/hypot(...p.slice(0,3)));
 }));
}
function bounds(a){
 let x=Infinity,y=x,z=x,X=-x,Y=-x,Z=-x;
 for(let i=0;i<a.length;i+=8){x=min(a[i],x);y=min(a[i+1],y);z=min(a[i+2],z);X=max(a[i],X);Y=max(a[i+1],Y);Z=max(a[i+2],Z)}
 return {center:[(X+x)/2,(Y+y)/2,(Z+z)/2],half:[(X-x)/2,(Y-y)/2,(Z-z)/2],radius:hypot(X-x,Y-y,Z-z)/2};
}
// Exact axis-aligned extent on each view plane. A long corridor or slab
// should not draw the entire campus merely because its sphere hits the view.
function intersectsView(planes,object){
 const [x,y,z]=object.at,[dx,dy,dz]=object.half;
 for(const f of planes){
  if(f[0]*x+f[1]*y+f[2]*z+f[3]+abs(f[0])*dx+abs(f[1])*dy+abs(f[2])*dz<-.0002)return false;
 }
 return true;
}
function color(hex){return [16,8,0].map(s=>((hex>>s)&255)/255)}
function paint(name,hex,kind=0,rough=.56,metal=.08,alpha=1){
 return {name,col:[...color(hex),alpha],rough,metal,kind,tex:-1};
}
function importedMaterial([name,col,metal,rough,tex,em]){
 // The imported label/decal atlas uses a near-zero multiplier to mean texture only.
 if(tex>=0&&col.every(c=>c<=1/255))return {name,tex,kind:10,col:[1,1,1,1],rough:.5,metal:0};
 if(name==='office_screen')return paint('keyboard',0x364657,0,.48,.15);
 if(name==='office_carpet'||name==='floor47')return paint('carpet '+name,name==='office_carpet'?0x667581:0x837b73,11,.93,0);
 if(name==='office_felt'||name==='chair47'||name.startsWith('cloth')||name==='rug')return {...paint(name,0x435766,12,.88,0),col,tex};
 if(name==='office_ash'||name==='table47')return paint(name,name==='office_ash'?0xc8996a:0xe4d6c5,8,.39,.06);
 const kind=col[3]<.99?1:/screen|illumin|shop_light|lamp|strip_light|shelf_led|light\d*|lightbox|display_route|backlit/i.test(name)||max(...em)>.01?4:
 /pave|paving|city_stone|deck43/.test(name)?5:/wood|oak|walnut/.test(name)?8:0;
 return {name,col,metal,rough,kind,tex};
}
async function readFile(path){
 const response=await fetch(path);
 if(!response.ok)throw Error(path+' '+response.status);
 return new Uint8Array(await response.arrayBuffer());
}
async function readJSON(path){return JSON.parse(new TextDecoder().decode(await readFile(path)))}
async function loadBundle(info,progress){
 const pieces=new Array(info.files.length);
 let at=0,sum=0;
 await Promise.all([0,1,2,3].map(async()=>{
  while(at<info.files.length){
   const k=at++;pieces[k]=await readFile('assets/'+info.files[k]);
   sum+=pieces[k].length;progress(sum/info.bytes);
  }
 }));
 if(sum!==info.bytes)throw Error('模型分卷长度错误');
 const stream=new Blob(pieces).stream().pipeThrough(new DecompressionStream('gzip'));
 return decodeScene(await new Response(stream).arrayBuffer());
}
function decodeScene(buf){
 const bytes=new Uint8Array(buf),v=new DataView(buf),size=v.getUint32(0,true);
 const h=JSON.parse(new TextDecoder().decode(bytes.subarray(4,4+size)));
 let off=size+4;
 const maps=h.maps.map(len=>bytes.slice(off,off+=len));
 const mats=h.materials.map(importedMaterial);
 function channel(out,i,n){
  const p0=off,p1=off+n,p2=off+2*n,p3=off+3*n;off+=4*n;
  for(let k=0;k<n;k++,i+=8)out[i]=bytes[p0+k]|bytes[p1+k]<<8|bytes[p2+k]<<16|bytes[p3+k]<<24;
 }
 const geo=h.geometries.map(([n,q,uv])=>{
  const vertices=new Float32Array(n*8),u=new Uint32Array(vertices.buffer),indices=new Uint32Array(q);
  for(let i=0;i<3;i++)channel(u,i,n);
  for(let j=3;j<6;j++)for(let i=j;i<n*8;i+=8,off+=2)vertices[i]=v.getInt16(off,true)/32767;
  if(uv)for(let i=6;i<8;i++)channel(u,i,n);
  for(let i=0,k=0;i<q;i++,off+=2)indices[i]=k=(k+v.getUint16(off,true))&65535;
  return {vertices,indices};
 });
 if(off!==buf.byteLength)throw Error('模型解码不完整');
 const nodes=h.nodes.map(([name,g,m,mask])=>({name,...geo[g],mat:mats[m],mask,...classify(name)}));
 const keep=nodes.filter(o=>!['entry_sliding_leaf','view_proxy_sky_plane','child_front','class_back'].includes(o.name));
 for(const o of keep){
  // Furniture was originally standing through the window wall or inside a prop.
  const delta=o.name.startsWith('dining_')?[0,-.24,0]:o.name.startsWith('cardcraft_')?[-.471,.025,-.03]:
   o.name==='desk_3_0'||o.name.startsWith('deskleg30')||o.name.startsWith('classchair30')?[.37,0,0]:null;
  if(delta)o.vertices=translateNode(o,delta).vertices;
 }
 return {maps,keys:h.keys,nodes:keep};
}
function classify(n){
 const pod=n.startsWith('pod_'),gate=n.startsWith('station_gate_');
 const group=pod?'pod':n.startsWith('station')?'station':
 /^(V33_|V35_|central_track|central_guide|pier_base)/.test(n)?'track':
 /^(shop45|post45|land54|walk54|service_|ground_|outer_|bike_|cargo_|air55_|central_walk|V34_|orb51)/.test(n)?'district':'rooms';
 const roof=/(roof|vault|ceiling|skylight|sky_beam|campus_integration_shell|campus_dome_shell|view_proxy)/.test(n)||
 /^(home_left_wall|home_right_front|home_right_rear|home_entry_header|home_kitchen_wall_left|home_kitchen_wall_right|home_kitchen_header|kitchen_back|kitchen_right|home63_kitchen_side|home63_kitchen_back_return|entry_wall_left|entry_wall_right|entry_header|entry_sliding_leaf|kitchen_front|child_front|child_left_wall|class_front|class_right)$/.test(n);
 const move=pod?(/^pod_door_(glass_seal|cap_|edge_|upper_inner|upper_outer|window_outer|belt_inner|belt_outer|lower_inner|lower_outer)/.test(n)?'door':'pod'):
 gate?(n.includes('gate_-1_')?'gateW':'gateE'):n==='station_threshold_bridge'?'bridge':'';
 return {group,roof,move,seat:pod&&(/seat_[1-4]_/.test(n)||n==='pod_floor')};
}
// Time in seconds, shared by the animation, camera and pedestrian controls.
const POD={stop:8,closed:9,slide:9.8,gate:12.2,bridge:14,ready:14.9};
function motion(type,t){
 const x=39*pow(max(0,1-t/POD.stop),1.58),d=ease((t-POD.slide)/(POD.gate-POD.slide)),g=ease((t-POD.gate)/(POD.bridge-POD.gate)),b=ease((t-POD.bridge)/(POD.ready-POD.bridge));
 if(type==='pod')return [x,0,0];
 if(type==='door')return [x-1.29*(1-d),.105*(1-ease((t-POD.closed)/(POD.slide-POD.closed))),0];
 if(type==='gateW'||type==='gateE')return [(type==='gateE'?-1:1)*.66*(1-g),-.03*(1-g),0];
 if(type==='bridge')return [0,.25*(1-b),-.1*(1-b)];
 return ZERO;
}
function groupMeshes(list){
 const batches=new Map();
 for(const node of list){
  const {group,mat,move,roof,seat}=node;
  const {center,radius}=bounds(node.vertices);
  const tile=radius>45?'wide':center.map((v,i)=>Math.floor((v+(i===2?5:9))/(i===2?35:36))).join(',');
  const key=[group,mat.name,mat.tex,mat.col,mat.kind,roof?1:0,seat?1:0,move||'',tile,node.limit||0].join('/');
  if(!batches.has(key))batches.set(key,[]);
  batches.get(key).push(node);
 }
 return [...batches.values()].map(arr=>{
  const base=arr[0];
  const vertices=new Float32Array(arr.reduce((s,a)=>s+a.vertices.length,0));
  const indices=new Uint32Array(arr.reduce((s,a)=>s+a.indices.length,0));
  let at=0,j=0;
  const parts=[];
  for(const item of arr){
   parts.push([item.name,j,item.indices.length]);
   vertices.set(item.vertices,at);
   for(const v of item.indices)indices[j++]=at/8+v;
   at+=item.vertices.length;
  }
  return {...base,vertices,indices,parts,...bounds(vertices)};
 });
}

// Batch once per visibility mask. Identical architecture and material maps stay
// resident as props appear, move between tables or change state in the story.
class StageLibrary{
 constructor(scene,extras){
  this.scene=scene;this.extras=extras;
  this.phases=new Map();this.groups=new Map();
  const add=(node,mask)=>{
   if(!this.groups.has(mask))this.groups.set(mask,{nodes:[]});
   this.groups.get(mask).nodes.push(node);
  };
  for(const o of scene.nodes)add(o,o.mask);
  const always=(1<<scene.keys.length)-1;
  for(const o of extras)add(o,always);
 }
 get(key,prepare){
  if(this.phases.has(key))return this.phases.get(key);
  const index=this.scene.keys.indexOf(key);
  if(index<0)throw Error('场景不存在 '+key);
  const stage={meshes:[],small:[],stats:{objects:0,triangles:0,batches:0}};
  for(const [mask,part] of this.groups){
   if(!(mask&(1<<index)))continue;
   if(!part.meshes){
    part.meshes=groupMeshes(part.nodes);
    const shared=mask===(1<<this.scene.keys.length)-1;
    for(const m of part.meshes)m.fixed=shared&&!m.move&&!m.limit&&m.group!=='lift';
    prepare(part);
   }
   stage.stats.objects+=part.nodes.length;
   for(const m of part.meshes){
    stage.meshes.push(m);stage.stats.triangles+=m.indices.length/3;
   }
   if(part.small)stage.small.push(...part.small);
  }
  stage.stats.batches=stage.meshes.length;
  this.phases.set(key,stage);
  return stage;
 }
}
