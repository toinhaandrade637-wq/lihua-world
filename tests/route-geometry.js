// Check the regional through line separately from the local walking grid.
const fs=require('node:fs'),zlib=require('node:zlib'),assert=require('node:assert/strict');
const paths=['src/core','src/layout','src/forms','src/doors','src/fitout','src/setpieces','src/habitat',
 'src/campus','src/city','src/details','src/navigation','tests/space'];
function check(fs,zlib,assert){
 const read=name=>JSON.parse(fs.readFileSync('assets/'+name+'.json','utf8'));
 const catalog=read('catalog').campus,story=planStory(read('story'));
 const raw=zlib.gunzipSync(Buffer.concat(catalog.files.map(f=>fs.readFileSync('assets/'+f))));
 const scene=correctedScene(decodeScene(raw.buffer.slice(raw.byteOffset,raw.byteOffset+raw.length)));
 const outside=campus(),track=outside.filter(o=>o.group==='track');
 assert.ok(!scene.nodes.some(o=>o.group==='track'),'orphaned rail in imported model');
 assert.ok(!outside.some(o=>o.name.includes('north line')));
 const distance=(a,b)=>length3(minus(a,b));
 for(let s=0;s<railLength;s+=.25){
  const p=guidewayAt(s),q=guidewayAt(s+.25);
  assert.ok(abs(hypot(p[0]-q[0],p[1]-q[1])-.25)<.0001,'broken at '+s);
  assert.ok(abs(p[2]-q[2])<.0105,'excess grade at '+s);
  assert.ok(abs(distance(guidewayAt(s,1.07),guidewayAt(s,-1.07))-2.14)<1e-7);
 }
 for(const s of [0,railHalf-128-416*.415,railHalf-128,railHalf,railHalf+128,railHalf+128+416*.415,railLength]){
  const p=guidewayAt(s);
  assert.ok(dot(unit(minus(p,guidewayAt(s-.01))),unit(minus(guidewayAt(s+.01),p)))>.999999);
 }
 for(let i=0;i<=180;i++){
  const position=motion('pod',i/10),[x]=position;
  for(let d of [-3.63,0,3.63])assert.ok(distance(guidewayAt(railHalf+x+d),plus(position,[d,0,0]))<1e-6);
 }
 // Inspect the actual index buffer along each of the rendered spans.
 const N=railSpans;
 const mesh=k=>track.find(o=>o.name==='intercity • '+k);
 for(const key of ['beam','track bed','shoulders','steel','edge light']){
  const {vertices:V,indices:I}=mesh(key);
  const point=i=>Array.from(V.slice(i*8,i*8+3));
  assert.equal(V.length%(16*(N+1)),0);
  const strips=V.length/(16*(N+1));
  assert.equal(I.length,6*N*strips);
  for(let j=0;j<strips;j++){
   const first=2*(N+1)*j;
   for(let row of [first,first+N+1]){
    assert.ok(point(row)[0]<-900&&point(row+N)[0]>900,key+' must extend across the city');
    for(let i=0;i<N;i++){
     const a=point(row+i),b=point(row+i+1);
     assert.ok(distance(a,b)<2.015&&distance(a,b)>1.985&&a[0]<b[0],key+' gap');
     assert.ok(distance(a,guidewayAt(i*railLength/N))<1.41,key+' leaves alignment');
    }
   }
   for(let i=0;i<N;i++){
    const index=(j*N+i)*6,p=first+i;
    assert.deepEqual([...I.slice(index,index+6)],[p,p+1,p+N+1,p+1,p+N+2,p+N+1]);
   }
  }
 }
 const columns=mesh('pylons').vertices;
 const count=columns.length/8/(34+26*2);
 assert.equal(count,128);
 for(let i=0;i<count;i++){
  const at=i*(34+26*2)*8;
  assert.ok(columns[at+2]<=-5.3);
  const j=at+34*8;
  assert.ok(columns[j+10]>columns[at+2]+3.8,'pier misses beam');
 }
 console.log('Intercity route',railLength.toFixed(2),'m,',count,'piers,',N,'continuous spans per strip');
 const models=key=>scene.nodes.filter(o=>o.mask&(1<<scene.keys.indexOf(key)));
 const early=models('early');
 const inserts=outside.filter(o=>o.name.startsWith('pod_cabin_'));
 assert.ok(inserts.length>=10&&inserts.every(o=>o.group==='pod'&&o.move==='pod'));
 const seats=inserts.filter(o=>o.name.startsWith('pod_cabin_seat'));
 assert.ok(seats.length>=6&&seats.every(o=>o.seat));
 const feet=seats.find(o=>o.name==='pod_cabin_seat foot').vertices;
 const quadrants=new Set();
 for(let i=0;i<feet.length;i+=8)quadrants.add([Math.sign(feet[i]),Math.sign(feet[i+1])].join('/'));
 assert.equal(quadrants.size,4);
 assert.ok(early.every(o=>!/^pod_seat_/.test(o.name)));
 const hit=makeProbe(early.concat(outside));
 // Use a series of short segments to cross all cells of the pedestrian index.
 function clear(from,to){
  const d=minus(to,from),n=Math.ceil(length3(d)/.08);
  for(let i=0;i<n;i++)assert.equal(hit(...blend(from,to,i/n),...times(d,1/n)),undefined,'occluded near '+blend(from,to,i/n));
 }
 // Look back from the doorway at the actual printed face, never its reverse.
 const sign=early.find(o=>o.name==='reception • invitation');
 const mid=bounds(sign.vertices).center,v=sign.vertices;
 // Artwork UVs run down the page. Its readable side faces local -Y.
 const normal=unit([-v[3],-v[4],-v[5]]);
 const toward=(point,base)=>unit([point[0]-base[0],point[1]-base[1],0]);
 assert.ok(dot(normal,toward(WELCOME.doors,mid))>.999);
 assert.ok(dot(normal,toward([0,0],mid))<-.80);
 assert.ok(distance(WELCOME.desk,WELCOME.doors)>15);
 assert.ok(hypot(WELCOME.tree[0]-WELCOME.desk[0],WELCOME.tree[1]-WELCOME.desk[1])<4.4);
 assert.ok(!early.some(o=>/^outside59_|^entry64_/.test(o.name)));
 clear(plus(WELCOME.pause,[0,0,1.62]),[0,61.45,-3.26]);
 clear([.35,61.59,-3.24],atDesk(.035,-.52,1.25));
 clear([.35,61.59,-3.24],plus(mid,times(normal,.11)));
 clear([-6.95,30.03,-3.2],atDesk(.14,2.49,1.77));
 assert.equal(early.filter(o=>o.name.startsWith('game • matching map')).length,4);
 for(const key of ['pod_threshold','stationGame','hall_arrive','main_to_old_gallery','forecourt']){
  const route=routePlayer(story.walkRoutes[key],key,key);
  for(let i=0;i<=400;i++){
   const s=route.step(i/400);
   if(s.time<POD.ready)assert.equal(s.metres,0,'early movement '+key);
   if(s.foot[1]>.75&&s.foot[1]<2.12)assert.ok(abs(s.foot[0])<.391&&s.time>=POD.ready);
  }
 }
 assert.equal(models('ep4_day').filter(o=>o.name.startsWith('reception •')).length,0);
 for(const key of scene.keys.filter(k=>k.startsWith('ep4_'))){
  const set=models(key),has=p=>set.some(o=>o.name.startsWith(p));
  assert.equal(has('burst •'),key==='ep4_leak');
  assert.equal(has('isolation •'),key==='ep4_repair');
  assert.ok(has('rover • joints')&&has('rover • shielding'));
  assert.equal(has('rover • axle cap'),key==='ep4_test');
  const loose=set.filter(o=>o.name==='ep4_broken_wheel');
  assert.equal(loose.length,key==='ep4_test'?1:0);
  const wheelCount=prefix=>set.filter(o=>o.name.startsWith(prefix+'_wheel')).length;
  assert.equal(wheelCount('moon60_spare'),4);
  assert.equal(wheelCount('moon60_task_rover'),4-loose.length);
  if(loose.length){
   const {center,half}=bounds(loose[0].vertices);
   assert.ok(distance(center,[-32.877,64.675,-4.798])<.0001);
   assert.ok(abs(center[2]-half[2]+4.856)<.006);
  }
  assert.equal(has('window • track'),key!=='ep4_test');
  for(const i of [3,4,5,6,7]){
   const pots=set.filter(o=>o.name==='crop60_pot'+i+'_1');
   assert.equal(pots.length,1,key+' pot '+i);
   const [x,y]=bounds(pots[0].vertices).center;
   assert.equal(x>77,[5,6].includes(i)&&key==='ep4_repair');
   if(i===3)assert.equal(y<115,['ep4_leak','ep4_repair'].includes(key));
  }
 }
 for(const k of ['trial_arrive','stationGame','gameEntry','gameBack','J02','seedToBed','checkRepair','checkWater','moonTest','moonBlind']){
  const path=story.walkRoutes[k],route=routePlayer(path,k,k);
  let last=0,paused=0;
  for(let i=0;i<=900;i++){
   const {camera,metres,foot}=route.step(i/900);
   assert.ok(metres>=last-.00001&&Number.isFinite(camera.fov)&&distance(camera.eye,camera.to)>1,k);
   if(last===metres&&i>0&&distance(foot,WELCOME.pause)<1e-4)paused++;
   last=metres;
  }
  assert.ok(abs(last-route.length)<.001);
  if(['stationGame','trial_arrive'].includes(k))assert.ok(paused>5);
 }
 // Multiple paths can share an arrival photograph only at the same pose.
 const finalCameras=new Map();
 for(const [key,id] of Object.entries(arrivalStill)){
  const r=routePlayer(story.walkRoutes[key],key,key);
  const {camera,time}=r.step(1);
  assert.equal(time,18);assert.equal(r.arrival,id);
  const asset=fs.readFileSync('stills/'+id+'.webp');
  assert.equal(asset.toString('ascii',8,12),'WEBP');
  const prev=finalCameras.get(id);
  if(prev)assert.ok(distance(camera.eye,prev.eye)+distance(camera.to,prev.to)+abs(camera.fov-prev.fov)<1e-5,key);
  finalCameras.set(id,camera);
 }
 // No one-frame flip when leaving the recruitment desk or retracing the table route.
 for(const k of [...Object.keys(arrivalStill),'trial_to_exit']){
  const route=routePlayer(story.walkRoutes[k],k,k),n=Math.ceil(60*route.duration);
  let prev;
  for(let i=0;i<=n;i++){
   const {eye,to}=route.step(i/n).camera,aim=unit(minus(to,eye));
   if(prev)assert.ok(dot(prev,aim)>cos(4*PI/180),'heading change '+k+' '+i);
   prev=aim;
  }
 }
 console.log('Arrival sightlines, invitation stops, phase transitions and plant identities passed');
}
const document={createElement:()=>({getContext:()=>new Proxy({},{get:()=>()=>({data:null})})})};
new Function('fs','zlib','assert','document',paths.map(p=>fs.readFileSync(p+'.js','utf8')).join('\n')+'\n('+check+')(fs,zlib,assert)')(fs,zlib,assert,document);
