(()=>{
'use strict';
const $=id=>document.getElementById(id), el=(tag,cls,label)=>{const a=document.createElement(tag);if(cls)a.className=cls;if(label)a.textContent=label;return a};
function makeButton(label,click,cls='option'){
 const b=el('button',cls,label);b.onclick=click;return b;
}
const paths={
 camera:'M3 7h4l2-3h6l2 3h4v13H3ZM16 13a4 4 0 1 1-8 0 4 4 0 1 1 8 0',
 expand:'M4 9V4h5m6 0h5v5m0 6v5h-5m-6 0H4v-5',cross:'M6 6l12 12M6 18L18 6',
 layers:'m2 8 10-5 10 5-10 5zM3 12l9 5 9-5M3 16l9 5 9-5',
 path:'M8 6a2.5 2.5 0 1 1-5 0 2.5 2.5 0 1 1 5 0M8 6h9a3 3 0 0 1 0 6H7a3 3 0 0 0 0 6h9m5 0a2.5 2.5 0 1 1-5 0 2.5 2.5 0 1 1 5 0',
 frames:'M3 8V4h5m8 0h5v4m0 8v4h-5m-8 0H3v-4M6 12h12m-6-4v8',
 tune:'M4 6h4m4 0h8M4 12h10m4 0h2M4 18h3m4 0h9M8 4v4m9 2v4M9 16v4',
 down:'m6 9 6 6 6-6',left:'m15 6-6 6 6 6',right:'m9 6 6 6-6 6',
 sun:'M17 12a5 5 0 1 1-10 0 5 5 0 1 1 10 0M12 1v2m0 18v2M1 12h2m18 0h2M4 4l2 2m12 12 2 2M4 20l2-2M18 6l2-2',
 sunset:'M2 17h20M6 14a6 6 0 0 1 12 0M12 3v2M3 6l2 2M21 6l-2 2M6 21h12',
 moon:'M19 16A9 9 0 0 1 8 4a9 9 0 1 0 11 12Z',
 wet:'M5 15a4 4 0 0 1 .2-8 6 6 0 0 1 11.5 1 4 4 0 0 1 2.1 7M9 14l-2 5m7-5-3 7m7-4-1 3',
 reset:'M4 5v6h6M4.2 10A8.1 8.1 0 1 1 6 17.5',
 eye:'M2 12q10-15 20 0-10 15-20 0ZM15 12a3 3 0 1 1-6 0 3 3 0 1 1 6 0',
 eyeOff:'M3 3l18 18M8 6Q16 2 22 12l-3 4M5 8l-3 4q6 10 14 6m-6-8a3 3 0 0 0 4 4',
 play:'M7 4v16l13-8Z',pause:'M6 5h4v14H6zM14 5h4v14h-4z',check:'M5 13l5 5L20 6'
};
const icon=k=>'<svg aria-hidden="true" viewBox="0 0 24 24" fill="'+(['play','pause'].includes(k)?'currentColor':'none')+'" stroke="currentColor" stroke-width="1.65" stroke-linecap="round" stroke-linejoin="round"><path d="'+paths[k]+'"/></svg>';
for(const a of document.querySelectorAll('[data-icon]'))a.insertAdjacentHTML('afterbegin',icon(a.dataset.icon));
const canvas=$('world'),areaOf=k=>k.startsWith('home_')?1:k.startsWith('childhood_')?2:0;
const looks=['日光','黄昏','夜景','雨后'],symbols=['sun','sunset','moon','wet'],areas=['航天中心','李华的家','童年'];
const state={quality:1,time:18,light:1,hide:[],lift:0,cut:false},content=$('content');
let poster=$('poster'),pendingStill,warmStill,arrival;
let meta,catalog,audit,frames,area=0,phase='early',current,origin,camera,mode='orbit',engine,study=false,staticOnly=false,extras;
let panel='',busy=false,meter=false,points=[],playing,anim=0,redraw=true,until=0,tPrev=0,loadTimer,noteTimer,sourceCache={};
let previewFiles={},maxPixels=2200000,stillCamera;
let walker,feet,doorMotion,nearDoor,podMotion;
const podViews=['tram','cabin','podExit','threshold','platformSide'];
const previewDoors={officeEntry:'studio',rosterDoor:'schedule',researchEntry:'south',meetingDoor:'meeting',meetingInside:'meeting',meetingApproach:'meeting',farm:'farmDoor',farmReturn:'farmDoor',isolationDoor:'isolation',lobbyLift:'lift1',hub:'lift7',doorway:'hall'};
const atShuttle=()=>!study&&!area&&camera&&!state.cut&&!state.cutZ&&!state.hide.includes('pod')&&
 state.time>=POD.closed&&abs(camera.eye[0])<5&&camera.eye[1]>-1.61&&camera.eye[1]<7.6&&camera.eye[2]>0&&camera.eye[2]<2.55;
const inSill=()=>abs(camera.eye[0])<.88&&camera.eye[1]>.55&&camera.eye[1]<2.18;
function openShuttle(){
 if(podMotion||busy||playing||state.time>=POD.ready&&inSill())return;
 const opening=state.time<POD.ready,from=opening?max(state.time,POD.closed):POD.ready,to=opening?POD.ready:POD.closed;
 warmFrame(current[0]+(opening?'-open':'-closed'));
 podMotion={from,to,start:performance.now(),duration:matchMedia('(prefers-reduced-motion:reduce)').matches?0:abs(from-to)*575};
 invalidate();
}
function leaveWalk(){
 walker=feet=doorMotion=null;
 keys.clear();$('pad').hidden=true;
 $('onFoot').textContent='步行';$('onFoot').classList.remove('active');
 $('prompt').textContent='拖动旋转　·　滚轮缩放';
}
function useFeet(){
 if(busy||!engine?.key||study)return;
 if(walker){leaveWalk();invalidate();return}
 stop();dismiss();finishMeasure();
 const oldLift=state.lift,oldTime=state.time;
 if(podMotion||atShuttle()&&oldTime>POD.closed&&oldTime<POD.ready){
  note('请等舱门和过桥板停止移动');return;
 }
 const doors={};
 if(nearDoor&&(doorMotion?.to===1||doorFraction(nearDoor,state,camera.eye)>.96))doors[nearDoor.id]=1;
 cleanState({lift:oldLift>13?25.84:0,doors,time:oldTime>=POD.ready?18:oldTime>=POD.closed?POD.closed:18});
 const w=makeWalker(engine.meshes,state);
 const overhead=['line','coast','westBend','northPier','plazaPlan','galleryPlan'].includes(current[0])||(state.lift>20&&camera.eye[2]>29)||(current[0]==='officePlan'&&camera.eye[2]>2);
 let foot=overhead?null:w.stand(camera.eye[0],camera.eye[1],camera.eye[2]-1.62,true);
 if(!foot){
  const [at,target]=roomFor(phase)==='school'?[[6.35,8,0],[6,4,1.44]]:area?[[1.575,1.16,0],[2,5,1.54]]:
   oldLift>20&&camera.eye[2]>29?[[52.75,67,20.98],[49.1,75.9,22.41]]:
   current[0]==='officePlan'?[[54.1,76,-4.845],[58,76,-3.31]]:
   ['galleryPlan','meetingApproach','meetingDoor','meetingInside','meeting','meetingOut','gallery','eastGallery','stairTop','spaceWindow'].includes(current[0])?[[8.8,64.26,-.86],[5.61,66.6,.46]]:
   ['cabin','podExit'].includes(current[0])?[[0,-.22,0],[0,2.4,1.26]]:
   ['tram','platformSide','threshold'].includes(current[0])?[[0,4.5,0],[0,0,1.25]]:
   ['store','storeBack'].includes(current[0])?[[-21.5,28.5,-4.86],[-26,30.1,-3.1]]:
   ['line','coast','westBend','northPier'].includes(current[0])?[[0,5,0],[0,0,1.21]]:
   ['game','boardGame','pairPlay','trialReverse'].includes(current[0])?[[9.61,68.9,-4.86],[12.33,69,-3.74]]:
   sequence(current)==='trial'?[[-3.45,47.53,-4.82],atDesk(0,0,1.19)]:
   ['farm','farmInside','farmReturn','farmArc'].includes(current[0])?[[54.15,115,-4.848],[58,115,-3.28]]:
   ['rover','spare','lowWindow','lunarHall','lunarExit'].includes(current[0])?[[-30.25,62,-4.86],[-32,65.2,-4.31]]:
   ['console','cutSeed'].includes(current[0])?[[69.31,106.91,-4.85],[69.4,105.36,-3.74]]:
   ['leak','fixJoint','valve','sprout'].includes(current[0])?[[65.24,117.2,-4.85],[66.3,119.1,-4.02]]:
   ['airing','savePlant'].includes(current[0])?[[69.92,114.45,-4.85],[69,112.4,-3.81]]:
   ['isolationDoor','isolate'].includes(current[0])?[[78.81,117.72,-4.85],[78.77,119.6,-3.79]]:
   ['lateLunch','nightDesk'].includes(current[0])?[[71.5,74.98,-4.84],[72.27,71.98,-4.04]]:
   current[0]==='atrium'?[[0,53,-4.86],[0,62,-2.49]]:
   ['dawn','gate','night'].includes(current[0])?[[0,43,-4.86],[0,60,-2.9]]:
   [[53,60.2,-4.86],[53,65,-3.35]];
  foot=w.stand(...at);
  if(!foot){note('当前机位离地面太远，请先选择室内或地面机位');invalidate();return}
  camera={eye:plus(foot,[0,0,1.62]),to:target,fov:65};
  label(area?'室内步行':sequence(current)?current[2]:at[2]===0?(at[1]<1?'接驳舱内':'接驳站台'):at[2]===LAYOUT.upper?'科普馆二楼':at[2]>20?'七层交流区':at[0]<-20?'小卖部门前':at[0]===0?'科普馆前广场':at[1]===76?'科研办公室':'科研楼南门');
 }else{
  move([0,0,foot[2]+1.62-camera.eye[2]]);
  camera.fov=max(camera.fov,59);
 }
 walker=w;feet=foot;mode='look';
 $('onFoot').textContent='退出步行';$('onFoot').classList.add('active');
 $('prompt').textContent='WASD 移动　·　拖动转头';
 $('pad').hidden=false;
 note(atShuttle()&&state.time<POD.ready?'请先开舱门，等过桥板放平再通过':'视高 1.62 米　·　靠近时自动开门');invalidate();
}
$('onFoot').onclick=useFeet;
for(const b of $('pad').children){
 const k=b.dataset.key;
 b.onpointerdown=e=>{e.preventDefault();b.setPointerCapture(e.pointerId);keys.add(k);invalidate(true)};
 b.onpointerup=b.onlostpointercapture=b.onpointercancel=()=>keys.delete(k);
}
function syncActions(){
 const visible=!study&&!playing&&!staticOnly&&!state.solo;
 $('actions').hidden=!visible;
 if(!visible)return;
 const aim=unit(minus(camera.to,camera.eye));
 let best=Infinity;nearDoor=null;
 if(!walker&&!state.cut&&!state.cutZ&&!state.hide.includes('rooms'))for(const p of doorList(phase)){
  const d=proximity(p,camera.eye);
  if(d>7.2||d<.42||abs(camera.eye[2]-p.origin[2]-1.5)>1.65||p.lift!==null&&abs(p.lift-state.lift)>.025)continue;
  const dotView=dot(aim,unit(minus(p.xyz(0,p.offset,1.34),camera.eye)));
  if(dotView<.63)continue;
  const score=d-6*dotView;
  if(score<best){nearDoor=p;best=score}
 }
 const [x,y,z]=camera.eye,[cx,cy]=LAYOUT.lift;
 const landingView=!walker&&['lobbyLift','hub'].includes(current[0])&&length3(minus(camera.eye,current[5][0]))<.08;
 const atLift=!area&&!state.cutZ&&(landingView||abs(x-cx)<.67&&y>=cy-5.45&&y<cy+.82)&&abs(z-LAYOUT.grade-state.lift-1.62)<.32;
 const towerView=!walker&&!state.cutZ&&current[0]==='tower'&&z>2&&y<32&&x>3;
 const ride=$('ride');
 const nextRoute=!walker&&!area&&!state.cutZ&&({
  podExit:['下车到站台','pod_threshold'],cabin:['下车到站台','pod_threshold'],tram:['看进站','pod'],
  threshold:['下车到试玩桌','stationGame'],platformSide:['下车到试玩桌','stationGame'],
  stairs:['上楼去会议室','stairsUp'],stairTop:['去会议室','meetingApproach'],galleryPlan:['上楼去会议室','stairsUp'],
  meetingInside:['下楼回展厅','stairsDown'],meetingDoor:['去展台','meetingExhibit'],meetingOut:['下楼回展厅','stairsDown'],
  across:['跟着进馆','gameEntry'],lookBack:['走到试玩桌','hall_trial'],doorway:['走到试玩桌','hall_trial'],
  boardGame:['走回广场','gameBack'],pairPlay:['走回广场','gameBack'],
  invite:['跟着进馆','trial_arrive'],arrival:['跟着进馆','trial_arrive'],greeting:['跟着进馆','gameEntry'],plazaPlan:['下车到试玩桌','stationGame'],
  game:['走回广场','gameBack'],trialReverse:['走回广场','gameBack'],leak:['去关水阀','checkWater'],fixJoint:['去隔离台','checkRepair'],
  farm:['穿过温室门','enterFarm'],lunarHall:['去看低窗','moonBlind'],farmReturn:['返回工作间','leaveFarm'],
  console:['去种植区','seedToBed'],line:['看进站','pod'],soilCart:['到温室','ep4_office_to_green_door']
 })[current[0]];
 ride.hidden=!(atLift||towerView||nextRoute);
 if(!ride.hidden){
  const action=nextRoute?nextRoute[0]:towerView?'从南门上七层':state.lift>13?'回一层':'上七层';
  if(ride.textContent!==action)ride.textContent=action;
  ride.onclick=()=>{
   if(busy||playing)return;
   if(nextRoute){walk(nextRoute[1]);return}
   if(towerView){walk('toRing');return}
   const source=state.lift>13?LAYOUT.ring:LAYOUT.grade,destination=source>0?LAYOUT.grade:LAYOUT.ring;
   const path=[[x,y,source]];
   if(landingView)path.push([cx,cy-3.8,source]);
   if(y<cy-2.1)path.push([cx,cy-2,source]);
   path.push([cx,cy,source],[cx,cy,destination],[cx,cy-3.8,destination]);
   const player=routePlayer(path,destination>0?'乘梯至七层交流区':'乘梯回一层大厅');
   player.resume=!!walker;player.shortRide=true;
   start(player);label(player.title);
  };
 }
 const b=$('openDoor');
 if(atShuttle()&&!state.seats){
  const opened=state.time>=POD.ready;
  b.hidden=opened&&inSill()&&!podMotion;
  b.textContent=podMotion?(podMotion.to===POD.closed?'收回通道':boardingStage(state.time)):opened?'关舱门':'开舱门';
  b.setAttribute('aria-label',b.textContent+' · 接驳舱');b.setAttribute('aria-pressed',opened);
  b.title='右侧舱门 · 站台门 · 过桥板';
  return;
 }
 b.hidden=!nearDoor;
 if(nearDoor){
  const p=nearDoor,opened=doorFraction(p,state,camera.eye)>.5;
  const label=opened?'关门':'开门';
  if(b.textContent!==label)b.textContent=label;
  b.setAttribute('aria-label',label+' · '+p.label);
  b.title=p.label+'　净宽 '+p.width.toFixed(2)+' m　净高 '+p.height.toFixed(2)+' m';
  b.setAttribute('aria-pressed',opened);
 }
}
$('openDoor').onclick=()=>{
 if(atShuttle()){openShuttle();return}
 if(!nearDoor||busy||!engine||playing||walker)return;
 const p=nearDoor,now=doorFraction(p,state,camera.eye);
 const to=doorMotion?1-doorMotion.to:now>.5?0:1;
 if(previewDoors[current[0]]===p.id)warmFrame(current[0]+(to?'-open':''));
 doorMotion={p,from:now,to,start:performance.now(),duration:matchMedia('(prefers-reduced-motion:reduce)').matches?0:520};
 note(p.label+'　净宽 '+p.width.toFixed(2)+' m　净高 '+p.height.toFixed(2)+' m',1750);
 invalidate();
};

function software(){
 engine=new CanvasEngine(canvas);
 if(!study){
  $('dev').hidden=false;$('dev').textContent='兼容模式 · CPU 预演';
  $('dev').title='此浏览器未开启 WebGL 2。拖动时采用简化光照，精选机位保留完整渲染。';
 }
}
const sequence=frame=>frame?.[7]||'';
const slice=()=>frames.filter(f=>areaOf(f[3])===area&&sequence(f)===sequence(current));
function note(text,delay=3000){clearTimeout(noteTimer);$('status').textContent=text;noteTimer=setTimeout(()=>$('status').textContent='',delay)}
function loading(on,label){
 clearTimeout(loadTimer);busy=on;
 if(!on){$('loader').hidden=true;return}
 $('loading').textContent=label||'载入模型';$('loading').previousElementSibling.hidden=false;
 $('loader').querySelector('progress').value=.05;
 loadTimer=setTimeout(()=>$('loader').hidden=false,140);
}
function fail(error){
 console.error(error);loading(false);
 $('loader').hidden=false;$('loader').replaceChildren(el('span','',error.message||'场景读取失败'),makeButton('重试',()=>location.reload(),''));
}
const errorText='无法使用 WebGL 2，当前展示实景渲染帧';
function noGL(err){
 if(err)console.warn(err);staticOnly=true;engine=null;canvas.hidden=true;
 if(previewFiles.dawn){
  $('dev').hidden=false;$('dev').textContent=errorText;
  $('sun').hidden=true;$('snap').hidden=false;
  $('actions').hidden=true;$('tools').hidden=true;$('helpers').hidden=true;
 }else throw Error('请使用已开启硬件加速和 WebGL 2 的浏览器');
}
async function switchModel(key){
 if(staticOnly||engine.key===key)return;
 const room=areaOf(key)>0,domain=room?'rooms':'campus';
 loading(true);
 try{
  if(!sourceCache[domain]){
   let data;
   if(study)data={maps:[],keys:['early'],nodes:[]};
   else data=await loadBundle(catalog[domain],ratio=>$('loader').querySelector('progress').value=ratio*.92);
   sourceCache[domain]=room?data:correctedScene(data);
  }
  if(!room&&!extras)extras=campus().filter(o=>!study||o.group!=='pod');
  await engine.setScene(sourceCache[domain],key,room?interiors(key):extras);
  loading(false);
 }catch(e){loading(false);throw e}
}
function invalidate(moving=false){
 redraw=true;if(moving)until=performance.now()+220;
 if(!anim)anim=requestAnimationFrame(loop);
}
function paint(fast){
 if(!engine||!engine.key||!camera||busy)return;
 const w=innerWidth,h=innerHeight,q=fast?0:state.quality;
 syncActions();
 const id=current[0],doorKey=previewDoors[id],podView=podViews.includes(id);
 const opened=doorKey&&state.doors?.[doorKey]===1;
 const switched=podView&&state.time!==(current[6]?.time??18);
 const rendered=switched?id+(state.time===18?'-open':'-closed'):opened?id+'-open':id;
 const atEnd=engine.software&&arrival&&previewFiles[arrival.id]&&phase==='early'&&state.light===0&&
  !walker&&!meter&&!doorMotion&&!podMotion&&!state.hide.length&&!state.solo&&!state.seats&&!state.cut&&
  state.cutZ==null&&!state.lift&&state.time===18&&!Object.keys(state.doors).length&&
  camera.fov===arrival.camera.fov&&length3(minus(camera.eye,arrival.camera.eye))<.0001&&
  length3(minus(camera.to,arrival.camera.to))<.0001;
 const exact=engine.software&&stillCamera&&!walker&&!doorMotion&&!podMotion&&Object.keys(state.doors||{}).length===(opened?1:0)&&previewFiles[rendered]&&phase===current[3]&&!playing&&!meter&&state.light===current[4]&&
  !state.hide.length&&abs((current[6]?.lift||0)-state.lift)<.001&&!!state.cut===!!current[6]?.cut&&state.cutZ===current[6]?.cutZ&&!state.solo&&!state.seats&&(state.time===18||podView&&state.time===POD.closed)&&
  camera.fov===stillCamera.fov&&length3(minus(camera.eye,stillCamera.eye))<.0001&&length3(minus(camera.to,stillCamera.to))<.0001;
 if(atEnd||exact){
  showStill([atEnd?arrival.id:rendered]);
  if(panel==='map'&&$('plan'))drawPlan($('plan'),camera,playing?.points);
  return;
 }
 const ratio=min(engine.software?sqrt((fast?205000:q===2?2000000:940000)/(w*h)):2,devicePixelRatio*(q===2?1.44:1),sqrt((fast?490000:q===2?5600000:q===0?960000:maxPixels)/(w*h)),4096/max(w,h));
 const W=Math.round(w*ratio),H=Math.round(h*ratio);
 if(canvas.width!==W||canvas.height!==H){canvas.width=W;canvas.height=H}
 engine.draw(camera,W,H,{...state,quality:q});
 if(meter)drawMarkers();
 if(panel==='map'&&$('plan'))drawPlan($('plan'),camera,playing?.points);
 pendingStill=null;poster.hidden=true;canvas.style.opacity='1';
}
const keys=new Set();
function loop(t){
 anim=0;
 const dt=tPrev?min(.48,(t-tPrev)/1000):0;tPrev=t;
 if(podMotion&&!busy){
  const {from,to,start,duration}=podMotion,u=duration?clamp((t-start)/duration):1;
  state.time=mix(from,to,u);redraw=true;
  if(u===1){
   state.time=to===POD.ready?18:POD.closed;
   if(walker)walker=makeWalker(engine.meshes,state);
   podMotion=null;
  }
 }
 if(doorMotion&&!busy){
  const {p,from,to,start,duration}=doorMotion,u=duration?clamp((t-start)/duration):1;
  state.doors[p.id]=mix(from,to,ease(u));redraw=true;
  if(u===1){
   if(abs(to-doorFraction(p,{lift:state.lift},camera.eye))<.0001)delete state.doors[p.id];
   doorMotion=null;
  }
 }
 if(!busy&&playing?.running){
  playing.t=min(playing.duration,playing.t+dt*playing.rate);
  if(playing.t===playing.duration)playing.running=false;
  applyPlay();
  if(playing.shortRide&&!playing.running){
   const resume=playing.resume,title=state.lift>13?'七层交流区':'科研楼大厅';
   stop();mode='look';origin=cloneCam(camera);label(title);if(resume)useFeet();
  }
 }
 if(!busy&&keys.size&&!playing&&camera&&!podMotion){
  const [r,,f]=axes(camera.eye,camera.to),d=k=>+keys.has(k);
  const delta=times(plus(plus(times(f,d('w')-d('s')),times(r,d('d')-d('a'))),times(UP,d('e')-d('q'))),min(dt,.15)*(keys.has('shift')?12:area===0?3.4:1.37));
  if(walker){
   const forward=unit([f[0],f[1],0]);
   const heading=plus(times(forward,d('w')-d('s')),times(r,d('d')-d('a')));
   const dest=walker.step(feet,times(unit(heading),min(dt,.38)*(d('shift')?2.25:1.43)));
   move(minus(dest,feet));feet=dest;
   for(const key of Object.keys(state.doors)){
    const d=proximity(passages[key],camera.eye);
    if(d<.85||d>7.4)delete state.doors[key];
   }
  }else{state.doors={};doorMotion=null;move(delta)}
  until=t+220;redraw=true;
 }
 if(until&&t>=until){redraw=true;until=0}
 const moving=!!(podMotion||doorMotion||playing?.running||keys.size||t<until);
 if(redraw&&!busy){
  redraw=false;try{paint(moving)}catch(e){fail(e);return}
 }
 if(moving)anim=requestAnimationFrame(loop);
 else tPrev=0;
}
function cloneCam(c){return {eye:c.eye.slice(),to:c.to.slice(),fov:c.fov}}
function camFrom([eye,to,fov]){
 let narrow=innerWidth/innerHeight;
 if(current?.[0]==='line'&&narrow<1.62){
  // Fit both sea crossings in the live view, including portrait devices.
  const eyeScale=min(2.1,max(1,1.42/narrow));
  return {eye:plus(to,times(minus(eye,to),eyeScale)),to:to.slice(),fov:min(105,max(fov,2*Math.atan(.856/(eyeScale*narrow))*180/PI))};
 }
 if(narrow<1.15&&length3(minus(eye,to))>48&&current?.[0]!=='tower'){
  const d=minus(eye,to);
  const a=plus(to,times(d,1+.36*(1.15-narrow)));
  return {eye:a,to:to.slice(),fov:min(85,fov+8)};
 }
 return {eye:eye.slice(),to:to.slice(),fov};
}
function syncLight(){
 $('sun').innerHTML=icon(symbols[state.light])+looks[state.light]+icon('down');
}
function label(text){
 $('title').textContent=text;
 $('phase').innerHTML='';
 let ep=area?area===1?'住宅场景':'童年场景':study?'外景研究':phase==='ep4_morning'?'第 4 集 · 上午':phase==='early'?'第 3 集 · 园区':meta.phases[phase];
 if(!area&&sequence(current)==='four'&&phase===current[3])ep='第 4 集 · '+(phase==='ep4_morning'?'01 办公室':phase==='ep4_night'?(current[0]==='lateLunch'?'05 办公室':'06 夜间'):meta.phases[phase].replace('EP004 ',''));
 $('phase').append(el('span','',ep));
 if(!area&&!study&&!staticOnly)$('phase').insertAdjacentHTML('beforeend',icon('down'));
 $('phase').disabled=!!(area||study||staticOnly);
}
function updateFilm(rebuild=false){
 const list=slice(),idx=list.indexOf(current),film=$('film');
 if(rebuild||!film.childElementCount){
  film.replaceChildren();
  for(const [a,name,title] of list){
   const b=makeButton('',()=>choose(a),'still');b.dataset.id=a;b.title=title;
   if(previewFiles[a]){const img=el('img');img.alt='';img.decoding='async';img.loading='lazy';img.src=previewFiles[a];b.append(img)}
   b.append(el('span','',name));film.append(b);
  }
 }
 for(const b of film.children){
  const on=b.dataset.id===current?.[0];b.classList.toggle('active',on);b.setAttribute('aria-pressed',on);
  if(on){
   const x=b.offsetLeft-film.scrollLeft-film.offsetLeft;
   if(x<0||x+b.offsetWidth>film.clientWidth*.96)film.scrollLeft=b.offsetLeft-film.offsetLeft-film.clientWidth*.32;
  }
 }
 for(const b of $('scenes').children){
  const active=+b.dataset.area===area&&(b.dataset.sequence||'')===(sequence(current)==='four'?'':sequence(current));
  b.classList.toggle('active',active);b.setAttribute('aria-pressed',active);
 }
 const pad=n=>String(n).padStart(2,'0');
 $('counter').textContent=pad(idx+1)+' / '+pad(list.length);
}
function cleanState(props={}){
 arrival=null;podMotion=null;leaveWalk();Object.assign(state,{doors:{},time:18,cut:false,cutZ:undefined,seats:false,solo:false,lift:0,hide:[]},props);
}
// Keep the last drawn canvas or decoded photograph on screen during a load.
// Only the most recent request may replace it, even after a rapid view change.
function previewImage(id){
 const img=new Image();img.alt='';img.dataset.view=id;img.src=previewFiles[id];
 return img;
}
function warmFrame(id){
 if(engine?.software&&previewFiles[id]&&poster.dataset.view!==id)warmStill=previewImage(id);
}
function showStill([id]){
 if(!previewFiles[id]){pendingStill=null;return}
 if(poster.dataset.view===id){
  pendingStill=null;poster.hidden=false;canvas.style.opacity='0';return;
 }
 if(pendingStill?.dataset.view===id)return;
 const next=warmStill?.dataset.view===id?warmStill:previewImage(id);
 pendingStill=next;warmStill=null;
 function display(){
  if(next!==pendingStill)return;
  pendingStill=null;next.id='poster';poster.replaceWith(next);poster=next;
  canvas.style.opacity='0';
 }
 function failed(){
  if(next!==pendingStill)return;
  pendingStill=null;delete previewFiles[id];
  if(staticOnly)note('画面加载失败，请刷新重试');else invalidate();
 }
 if(next.decode)next.decode().then(display,failed);
 else if(next.complete){if(next.naturalWidth)display();else failed()}
 else{next.onload=display;next.onerror=failed}
}
async function choose(id){
 if(busy)return;
 const frame=frames.find(f=>f[0]===id);if(!frame)return;
 stop();dismiss();finishMeasure();keys.clear();
 $('actions').hidden=true;
 const old=area,priorSequence=sequence(current);current=frame;area=areaOf(frame[3]);phase=frame[3];
 const [,,title,,light,cam,opts]=frame;
 if(!study){try{history.replaceState(null,'','#'+id)}catch{}}
 cleanState(opts);state.light=light;camera=camFrom(cam);origin=cloneCam(camera);stillCamera=cloneCam(camera);
 mode=['line','coast','northPier','westBend','plazaPlan','galleryPlan','section','tower','officePlan','hubPlan','towerGarden','dawn','night','gate','tram','atrium'].includes(id)?'orbit':'look';
 if(id==='orbit')state.lift=25.84;
 syncLight();label(title);updateFilm(old!==area||priorSequence!==sequence(current));
 if(staticOnly||engine?.software||!engine?.key||engine.key!==phase)showStill(frame);
 if(staticOnly)return;
 try{await switchModel(phase);invalidate()}catch(e){fail(e)}
}
async function changePhase(k,keepView=true){
 if(busy||staticOnly)return;
 stop();dismiss();finishMeasure();
 const old=area;area=areaOf(k);phase=k;
 if(!keepView){current=slice()[0];camera=camFrom(current[5]);origin=cloneCam(camera)}
 if(k==='ep4_night')state.light=2;else if(k.startsWith('ep4_')&&state.light===2)state.light=0;
 cleanState({lift:camera.eye[2]>20&&camera.eye[2]<24&&camera.eye[1]>56&&camera.eye[0]>25?25.84:0});syncLight();updateFilm(old!==area);label(keepView?$('title').textContent:current[2]);
 try{await switchModel(k);invalidate()}catch(e){fail(e)}
}
const phaseFor={trial46:'early',trial66axis:'early',trial66back:'early',ep4office:'ep4_morning',ep4link:'ep4_day',ep4vent:'ep4_repair',ep4rescue:'ep4_leak',ep4moon:'ep4_day',post62:'postopen',exit62:'postopen'};
async function preset(k){
 if(busy)return;
 const [name,eye,to,fov,m]=meta.shots[k];
 await changePhase(phaseFor[k]||phase);
 mode=m;origin=camFrom([eye,to,fov]);camera=cloneCam(origin);
 if(['top','right','left'].includes(k))state.solo=true;
 if(k==='seat')state.seats=true;
 if(camera.eye[2]>20&&camera.eye[2]<24&&camera.eye[1]>56&&camera.eye[0]>25)state.lift=25.84;
 if(k==='routecheck')state.cut=true;
 label(name.split(' · ').at(-1));invalidate();
}
function stepFilm(dir){const items=slice();choose(items[(items.indexOf(current)+dir+items.length)%items.length][0])}
$('prev').onclick=()=>stepFilm(-1);$('next').onclick=()=>stepFilm(1);
$('film').onwheel=e=>{if(abs(e.deltaY)>abs(e.deltaX)){$('film').scrollLeft+=e.deltaY;e.preventDefault()}};
for(const b of $('scenes').children)b.onclick=()=>choose(frames.find(f=>areaOf(f[3])===+b.dataset.area&&sequence(f)===(b.dataset.sequence||''))[0]);
function toggleClean(){dismiss();finishMeasure();$('stage').classList.toggle('clean')}
$('clean').onclick=$('recover').onclick=toggleClean;
$('wide').onclick=async()=>{try{if(document.fullscreenElement)await document.exitFullscreen();else await document.documentElement.requestFullscreen()}catch{note('当前窗口不支持全屏，可按 H 隐藏界面')}};
$('reset').onclick=()=>{if(!camera)return;stop();finishMeasure();leaveWalk();podMotion=null;state.doors={};camera=cloneCam(origin);
 if(stillCamera&&length3(minus(origin.eye,stillCamera.eye))<.001){
  state.time=current[6]?.time??18;state.lift=current[6]?.lift??0;state.cutZ=current[6]?.cutZ;state.cut=!!current[6]?.cut;
 }
 invalidate()};
function download(blob,name){
 const url=URL.createObjectURL(blob),a=el('a');a.href=url;a.download=name;a.click();setTimeout(()=>URL.revokeObjectURL(url),15000);
}
$('snap').onclick=()=>{
 if(!current||busy)return;
 const name='李华_'+$('title').textContent+'_'+looks[state.light];
 if(staticOnly){const a=el('a');a.href=(pendingStill||poster).src;a.download=name+'.webp';a.click();return}
 const q=state.quality;state.quality=2;paint(false);state.quality=q;
 if(engine.software&&(pendingStill||canvas.style.opacity==='0')){
  const photo=new Image();photo.onload=()=>{const cv=el('canvas');cv.width=photo.width;cv.height=photo.height;cv.getContext('2d').drawImage(photo,0,0);cv.toBlob(b=>download(b,name+'.png'))};photo.onerror=()=>note('画面加载失败，请重试');photo.src=(pendingStill||poster).src;return;
 }
 canvas.toBlob(b=>b?download(b,name+'.png'):note('无法写出图像'));invalidate();
};
function stop(){
 if(!playing)return;
 playing=null;$('playbar').hidden=true;$('strip').hidden=false;
 if(current){state.doors={};updateFilm();label(current[2])}
 invalidate();
}
function start(player){
 if(busy)return;
 stop();dismiss();finishMeasure();keys.clear();cleanState();
 if(player.arrival&&phase==='early'&&state.light===0)warmFrame(player.arrival);
 playing={...player,t:0,rate:1,running:true};tPrev=0;
 $('strip').hidden=true;$('playbar').hidden=false;$('speed').textContent='1×';
 applyPlay();invalidate();
}
function applyPlay(){
 const p=playing,v=p.t/p.duration,f=p.step(v);
 arrival=p.arrival&&v===1&&phase==='early'?{id:p.arrival,camera:cloneCam(f.camera)}:null;
 camera=f.camera;state.time=f.time??18;state.lift=f.lift||0;
 if(p.type==='walk'){
  state.doors=f.doors||{};
  $('playLabel').textContent=p.hold&&p.t<p.hold?boardingStage(state.time):p.title;
  $('elapsed').textContent=(area?'':floorText(f.foot)+'  ·  ')+f.metres.toFixed(1)+' / '+p.length.toFixed(1)+' m';
 }else{
  $('playLabel').textContent=boardingStage(p.t);
  $('elapsed').textContent=p.t.toFixed(1)+' / '+p.duration+' s';
 }
 $('position').value=Math.round(v*10000);$('run').innerHTML=icon(p.running?'pause':'play');
 redraw=true;
}
$('run').onclick=()=>{if(!playing)return;if(playing.t>=playing.duration)playing.t=0;playing.running=!playing.running;tPrev=0;applyPlay();invalidate()};
$('stop').onclick=()=>{{const cam=cloneCam(camera);stop();camera=cam;origin=cloneCam(cam);mode='look';label('自由机位')}};
$('position').oninput=e=>{if(!playing||busy)return;playing.t=playing.duration*(+e.target.value)/10000;playing.running=false;applyPlay();invalidate()};
$('speed').onclick=()=>{const rates=[1,2,4,8,.5],p=playing;p.rate=rates[(rates.indexOf(p.rate)+1)%rates.length];$('speed').textContent=p.rate+'×'};
const roomLabels={entry_to_kitchen:'玄关到厨房',entry_to_bedside:'玄关到床边',bedside_to_kitchen:'床边到厨房',entry_to_work_zone:'玄关到工作区',mirror:'玄关到镜前',dryer:'玄关到烘干区'};
async function walk(k){
 if(busy)return;
 if(k==='pod'){
  if(phase!=='early')await changePhase('early');
  start(podPlayer());label('接驳舱进站');return;
 }
 const name=area?roomLabels[k]:meta.walkLabels[k].replace('（门头净空警告）','');
 const path=area?meta.homeRoutes[k]:meta.walkRoutes[k];
 const phaseKey=area?phase:meta.journeys[k]?.phase||meta.order.find(key=>meta.phaseRouteKeys[key].includes(k));
 if(!area&&!meta.phaseRouteKeys[phase].includes(k))await changePhase(phaseKey);
 const begin=atShuttle()?min(POD.ready,state.time):POD.closed;
 start(routePlayer(path,name,k,begin));label(area?'住宅漫游':'步行预演');
}
function dismiss(){
 panel='';$('popover').hidden=$('panel').hidden=true;
 for(const b of $('tools').children)b.classList.remove('active');
}
$('close').onclick=dismiss;
function menu(phases){
 const pop=$('popover'),show=pop.hidden||pop.classList.contains('phases')!==phases;
 dismiss();if(!show||busy)return;
 pop.hidden=false;pop.replaceChildren();pop.classList.toggle('phases',phases);
 for(const k of phases?meta.order:area?[0,1,2]:[0,1,2,3]){
  const active=k===(phases?phase:state.light);
  const op=makeButton(phases?meta.phases[k]:looks[k],()=>{
   dismiss();
   if(phases)changePhase(k);
   else {state.light=k;syncLight();invalidate()}
  },active?'active':'');
  if(!phases)op.insertAdjacentHTML('afterbegin',icon(symbols[k]));
  if(active)op.insertAdjacentHTML('beforeend',icon('check'));pop.append(op);
 }
}
$('phase').onclick=()=>menu(true);$('sun').onclick=()=>menu(false);
function openPanel(which){
 if(busy||!current)return;
 const was=panel;dismiss();if(was===which)return;
 panel=which;$('panel').hidden=false;
 $('heading').textContent={shots:'机位库',walks:'路线预演',map:'空间检查',prefs:'画面设置'}[panel];
 document.querySelector('[data-panel="'+panel+'"]').classList.add('active');
 content.replaceChildren();content.scrollTop=0;
 const add=(...args)=>content.append(...args);
 const title=t=>add(el('h3','',t)),para=t=>add(el('p','',t));
 const input=(type,name)=>{let a=el('input');a.type=type;a.setAttribute('aria-label',name);return a};
 function row(t,a){let r=el('label','row');r.append(el('span','',t),a);add(r)}
 function options(t,opts,val,fn){
  const s=el('select');
  opts.forEach(([v,n])=>s.add(new Option(n,v)));s.value=val;s.onchange=()=>fn(s.value);row(t,s);
 }
 function check(t,val,fn){let a=input('checkbox',t);a.checked=val;a.onchange=()=>{fn(a.checked);invalidate()};row(t,a)}
 function list(rows,ph,fn){
  let search=input('search',ph);search.placeholder=ph;const box=el('div');
  const update=()=>{
   box.replaceChildren();
   for(const [k,name,right] of rows){
    if(![k,name,right].join(' ').toLowerCase().includes(search.value.trim().toLowerCase()))continue;
    const b=makeButton(name,()=>fn(k));if(right)b.append(el('span','end',right));box.append(b);
   }
   if(!box.childElementCount)box.append(el('p','','没有匹配项'));
  };search.oninput=update;update();add(search,box);
 }
 if(panel==='shots'){
  const rows=frames.filter(f=>areaOf(f[3])===area).map(([id,n,title,k,,,opts,group])=>[id,title,group==='four'?'第四集 EP004':group==='trial'?'试玩 EP003':'精选']);
  if(!area&&!study)for(const [k,[name]] of Object.entries(meta.shots))rows.push(['shot/'+k,name,meta.episode[k]||'园区']);
  if(!area&&!study){
   const quick=el('div','grid');
   for(const [id,t] of [['tower','科研楼全景'],['line','城际接驳线'],['invite','广场邀约'],['game','馆内试玩'],['farm','火星农场'],['lunarHall','月球展厅'],['leak','温室漏水'],['rover','任务车测试'],['hubPlan','七层剖面'],['officeEntry','科研办公室'],['meetingDoor','会议室门口'],['spaceWindow','观察窗外']])
    quick.append(makeButton(t,()=>choose(id),''));
   add(quick);
  }
  title(areas[area]+' · '+rows.length+' 个机位');
  list(rows,'查找机位或集数',k=>k.startsWith('shot/')?preset(k.slice(5)):choose(k));
 }else if(panel==='walks'){
  if(study){para('载入完整模型后可以查看站台、驾驶舱与全部预设路线。');add(projectLink());return}
  if(area===2){para('老家和教室是独立布景。可从各自的门口步行查看。');add(makeButton('在这里步行',()=>{if(!walker)useFeet();dismiss()}));return}
  if(!area){
   if(sequence(current)==='four'){
    add(makeButton('从工作间穿过温室门',()=>walk('enterFarm')));
    add(makeButton('从控制台到种植区',()=>walk('seedToBed'),'option primary'));
    add(makeButton('从破口去关阀，再到抢救台',()=>walk('checkWater')));
    add(makeButton('检查接头，穿过侧门到隔离台',()=>walk('checkRepair')));
    add(makeButton('从月球基地南门到任务车',()=>walk('moonTest')));
   }
   add(makeButton('舱内等候 · 开门下车',()=>walk('pod_threshold')));
   add(makeButton('下车后到树边，再进馆试玩',()=>walk('stationGame'),sequence(current)==='trial'?'option primary':'option'));
   add(makeButton('树旁引导桌到馆内试玩桌',()=>walk('gameEntry')));
   add(makeButton('从科研楼南门乘梯到七层',()=>walk('toRing'),sequence(current)?'option':'option primary'));
   add(makeButton('一层展厅上楼到会议室',()=>walk('stairsUp')));
   add(makeButton('会议室下楼回展厅',()=>walk('stairsDown')));
   add(makeButton('从会议室走到航天展台',()=>walk('meetingExhibit')));
   add(makeButton('从科研楼南门走进排班室',()=>walk('officePass')));
   add(makeButton('接驳舱进站　·　侧门与过桥板',()=>walk('pod')));
  }
  const entries=area?Object.keys(roomLabels):[...new Set(['toRing','fromRing','hubAcross','hubToLab','ringWalk','meetingApproach','meetingExhibit','officePass','toDesk','officeReturn','forecourt','westCourt','eastCourt',...Object.keys(meta.journeys),...meta.phaseRouteKeys[phase],...Object.keys(meta.walkRoutes)])];
  title(entries.length+' 条路线');
  if(!area)para('当前阶段缺少的场景会自动切换至对应集数。步行速度 1.52 m/s。乘梯时先关门，到层后再开门。可拖动进度查看任意位置。');
  list(entries.map(k=>[k,(area?roomLabels[k]:meta.walkLabels[k]).replace('（门头净空警告）',''),audit.routes[k]?.[0].toFixed(1)+' m']),'搜索目的地或集数',walk);
 }else if(panel==='map'){
  if(!area){
   const plan=el('canvas');plan.id='plan';add(plan);drawPlan(plan,camera,playing?.points);
   add(makeButton('查看城际接驳线全景',()=>choose('line')));
   para('北向朝上，蓝点为机位，金线为播放中的路线。建筑轮廓为示意，尺寸请直接在三维表面量取。');
   const grid=el('div','grid');
   const floors=[
    ['园区总览',[10,61,163],[10,61,0],54,undefined],
    ['1F 地面剖切',[10,49,123],[10,76,-4.86],64,-2.1],
    ['2F 展廊与会议室',[4.1,76.59,35],[4.1,76.6,-.86],50,1.14],
    ['7F 科研环廊',[54,50,69],[53,77,21],54,23.37]
   ];
   for(const [t,eye,to,fov,h] of floors.filter((r,i)=>!study||i!==2))grid.append(makeButton(t,()=>{
    stop();dismiss();cleanState({cutZ:h,lift:h===23.37?25.84:0});camera=camFrom([eye,to,fov]);mode='orbit';origin=cloneCam(camera);label(t);invalidate();
   },''));
   add(grid);para('以站台为 ±0.00 m。广场和大厅一层为 −4.86 m，会议层为 −0.86 m，科研楼七层为 +20.98 m。');
   const list=Array.from({length:16},(_,i)=>{
    const n=i+1,z=floorZ(n),usage=n===1?'办公室':n===7?'环廊':'结构层';
    return [n,n+'F  '+usage+'   '+(z>=0?'+':'')+z.toFixed(2)+' m'];
   });
   options('科研楼分层',[['','选择楼层'],...list],'',v=>{
    if(!v)return;
    const n=+v,z=floorZ(n),at=n===1?[58,77,z]:[52,77,z],dist=n===1?42:n===7?45:25;
    stop();cleanState({cutZ:z+2.32,lift:n===7?25.84:0});
    camera={eye:plus(at,[0,-dist*.39,dist]),to:at,fov:58};origin=cloneCam(camera);mode='orbit';label('科研楼 '+n+'F');
    note(n===1?'办公室与排班区':n===7?'七层环廊':'结构层 · 仅楼板、柱网和核心筒');dismiss();invalidate();
   });
   if(!study)para('主楼采用 16 层方案，首层高 6.04 m，标准层高 3.96 m。一层大厅、办公室与七层交流区和环廊可进入，其余层显示结构。');
  }else para('独立室内布景采用本层地面作为零点，未设定与园区之间的实际距离。');
  add(makeButton('在画面中选择两点测距',()=>{
   stop();dismiss();meter=true;points=[];$('measure').hidden=false;canvas.classList.add('picking');drawMarkers();invalidate();
  },'option primary'));
  title('水平剖切');
  const slider=input('range','切面标高');slider.min=area?.05:-4.8;slider.max=area?3.5:70;slider.step=.01;slider.value=state.cutZ??slider.max;
  const line=el('div','row'),v=el('b');
  const update=()=>v.textContent=state.cutZ===undefined?'全部显示':state.cutZ.toFixed(2)+' m';
  line.append(v,makeButton('取消剖切',()=>{slider.value=slider.max;state.cutZ=undefined;update();invalidate()},''));
  slider.oninput=()=>{state.cutZ=+slider.value===+slider.max?undefined:+slider.value;update();invalidate(true)};
  update();add(line,slider);check('移除屋顶与部分遮挡墙',!!state.cut,x=>state.cut=x);
  if(!study){
   title('门洞净尺寸');
   for(const p of doorList(phase)){
    const l=el('div','row');l.append(el('span','',p.label),el('b','',p.width.toFixed(2)+' × '+p.height.toFixed(2)+' m'));add(l);
   }
   para('已检查 '+audit.distinct+' 条路线，分阶段通过 '+audit.passes+' 组，发现 '+audit.errors+' 个问题。步行时检查地面和障碍，自由机位可穿墙。');
  }
 }else{
  options('画质',[[0,'流畅'],[1,'标准'],[2,'精细']],state.quality,v=>{state.quality=+v;invalidate()});
  options('拖动方式',[['orbit','围绕目标'],['look','原地转头']],mode,v=>{if(walker&&v==='orbit')leaveWalk();mode=v});
  let angle=input('range','垂直视角');angle.min=24;angle.max=98;angle.value=camera.fov;
  let text=el('span','',camera.fov.toFixed(0)+'°');
  angle.oninput=()=>{camera.fov=+angle.value;text.textContent=angle.value+'°';invalidate(true)};
  const a=el('label','row');a.append(el('span','','垂直视角'),text);add(a,angle);
  if(engine.software)para('此设备使用 CPU 光栅化，漫游时简化了光照、雨后反射和阴影。开启 WebGL 2 可实时显示完整材质。');
  title('可见图层');
  const groups=area?[['glass','玻璃']]:[['district','城市与建筑外壳'],['garden','绿化与水景'],['glass','透明玻璃'],['station','站台'],['track','轨道'],['pod','接驳舱'],['rooms','馆内场景']];
  for(const [k,n] of groups){
   if(study&&k==='pod')continue;
   check(n,!state.hide.includes(k),show=>state.hide=show?state.hide.filter(s=>s!==k):[...state.hide,k]);
  }
  if(study)add(projectLink());
  title('操作');para('左键旋转，右键平移，滚轮缩放。双击表面切换环绕中心。WASD 移动，Q / E 升降，按住 Shift 加速。R 复位，H 隐藏界面。');
  if(engine)para(engine.stats.objects.toLocaleString()+' 个构件　·　'+engine.stats.triangles.toLocaleString()+' 个三角形');
 }
}
for(const b of $('tools').children)b.onclick=()=>openPanel(b.dataset.panel);
function drawMarkers(){
 const g=$('guides'),count=points.length;
 g.replaceChildren();
 const svg=(tag,attrs)=>{const a=document.createElementNS('http://www.w3.org/2000/svg',tag);for(let k in attrs)a.setAttribute(k,attrs[k]);g.append(a)};
 let onScreen=points.map(o=>projected(camera,o.point,innerWidth,innerHeight));
 if(count===2&&onScreen.every(Boolean)){
  const [[x1,y1],[x2,y2]]=onScreen;
  svg('line',{x1,y1,x2,y2,stroke:'#ffcf71','stroke-width':2});
 }
 for(const xy of onScreen)if(xy)svg('circle',{cx:xy[0],cy:xy[1],r:5,stroke:'#1e252a','stroke-width':2,fill:'#ffcf71'});
 const t=$('measure').firstElementChild;
 if(count<2)t.textContent=count?'选择终点　·　起点标高 '+points[0].point[2].toFixed(2)+' m':'点选起点　·　拖动可转动镜头';
 else{
  const d=minus(points[1].point,points[0].point);
  t.textContent='直线 '+length3(d).toFixed(2)+' m　平距 '+hypot(d[0],d[1]).toFixed(2)+' m　高差 '+abs(d[2]).toFixed(2)+' m';
 }
}
function finishMeasure(){if(meter)invalidate();meter=false;points=[];$('measure').hidden=true;$('guides').replaceChildren();canvas.classList.remove('picking')}
$('endMeasure').onclick=finishMeasure;
function query(e){
 const hit=querySurface(engine,camera,2*e.clientX/innerWidth-1,1-2*e.clientY/innerHeight,innerWidth/innerHeight,state.cutZ);
 if(!hit)note('这里没有可选的模型表面');return hit;
}
function travel(d){
 if(podMotion)return ZERO;
 return area||study?d:cameraTravel(engine?.meshes,state,camera.eye,d);
}
function move(d){
 if(!walker)d=travel(d);
 camera.eye=plus(camera.eye,d);camera.to=plus(camera.to,d);
}
function orbitTo(p){
 const eye=plus(camera.eye,travel(minus(p,camera.eye)));
 if(length3(minus(eye,camera.to))>.075)camera.eye=eye;
}
function zoom(amount){
 if(mode==='look')camera.fov=clamp(camera.fov*exp(amount),22,100);
 else{
  const delta=minus(camera.eye,camera.to),dist=clamp(length3(delta)*exp(amount),.18,current[0]==='line'?840:510);
  orbitTo(plus(camera.to,times(unit(delta),dist)));
 }
 invalidate(true);
}
const pointers=new Map();
let begin,dragged;
canvas.oncontextmenu=e=>e.preventDefault();
canvas.onpointerdown=e=>{
 if(!engine?.key||busy||podMotion)return;
 if(panel||!$('popover').hidden){dismiss();return}
 if(playing?.running)$('run').click();
 canvas.setPointerCapture(e.pointerId);
 begin=[e.clientX,e.clientY];pointers.set(e.pointerId,begin);dragged=pointers.size>1;
};
canvas.onpointermove=e=>{
 if(!pointers.has(e.pointerId)||busy)return;
 let pt=[e.clientX,e.clientY],old=pointers.get(e.pointerId);
 pointers.set(e.pointerId,pt);const [x,y]=minus(pt,old);
 if(!dragged&&length3(minus(begin,pt))<4)return;
 dragged=true;
 if(pointers.size>1){
  let other=[...pointers.values()].find(p=>p!==pt);
  zoom(Math.log((length3(minus(old,other))+.01)/(length3(minus(pt,other))+.01)));return;
 }
 const {eye,to}=camera,[r,u]=axes(eye,to),around=mode==='orbit';
 const d=around?minus(eye,to):minus(to,eye),l=length3(d);
 if(!walker&&(e.buttons===2||e.buttons===4||e.shiftKey))move(times(plus(times(r,-x),times(u,y)),l*1.2/innerHeight));
 else{
  const a=Math.atan2(d[1],d[0])-x*.005,p=clamp(Math.asin(clamp(d[2]/l,-1,1))+y*(around?.005:-.005),-1.564,1.564);
  const v=times([cos(a)*cos(p),sin(a)*cos(p),sin(p)],l);
  if(around)orbitTo(plus(to,v));else camera.to=plus(eye,v);
 }
 invalidate(true);
};
canvas.onpointerup=e=>{
 if(!pointers.delete(e.pointerId))return;
 if(meter&&!dragged&&!pointers.size){
  if(!engine.active?.length||canvas.style.opacity==='0')paint(false);
  const hit=query(e);if(!hit)return;if(points.length===2)points=[];points.push(hit);drawMarkers();
 }
};
canvas.onlostpointercapture=canvas.onpointercancel=e=>pointers.delete(e.pointerId);
canvas.ondblclick=e=>{
 if(meter||walker||busy||!engine?.key)return;
 const hit=query(e);if(hit){camera.to=hit.point;mode='orbit';note('已重设环绕中心');invalidate()}
};
canvas.onwheel=e=>{e.preventDefault();if(busy||!camera)return;if(playing?.running)$('run').click();zoom(clamp(e.deltaY*.0013,-.34,.34))};
window.addEventListener('keydown',e=>{
 if(e.key==='Escape'){if(walker){leaveWalk();invalidate()}dismiss();finishMeasure();$('stage').classList.remove('clean');return}
 if(e.altKey||e.metaKey||e.ctrlKey||busy||!camera||/INPUT|SELECT|TEXTAREA/.test(e.target.tagName))return;
 const k=e.key.toLowerCase();
 if(k==='h')toggleClean();else if(k==='r')$('reset').click();
 else if(k===' '&&playing&&e.target.tagName!=='BUTTON'){e.preventDefault();$('run').click()}
 else if(k==='arrowright'||k==='arrowleft')stepFilm(k==='arrowleft'?-1:1);
 else if(['w','s','a','d','q','e','shift'].includes(k)&&!staticOnly){if(playing)stop();if(!keys.size&&!tPrev)tPrev=performance.now()-16;keys.add(k);invalidate(true)}
});
window.addEventListener('keyup',e=>keys.delete(e.key.toLowerCase()));
window.addEventListener('blur',()=>{keys.clear();pointers.clear();tPrev=0});
window.addEventListener('resize',()=>invalidate(true));
document.addEventListener('visibilitychange',()=>{if(document.hidden&&playing?.running)$('run').click();invalidate()});
function projectLink(){
 const a=el('a','','仓库首页 · 完整场景入口');a.href='https://github.com/toinhaandrade637-wq/lihua-world#readme';a.target='_blank';a.rel='noopener';return a;
}
async function init(){
 loading(true,'准备场景');
 [meta,catalog,frames,audit]=await Promise.all(['story','catalog','views','audit'].map(k=>readJSON('assets/'+k+'.json?v=76')));
 planStory(meta);
 for(const f of frames){
  if(typeof f[5]==='string')f[5]=meta.shots[f[5]].slice(1,4);
  const key='stills/'+f[0]+'.webp?v=76';
  if(globalThis.HOSTED_STILLS)previewFiles[f[0]]=key;
  if(globalThis.HOSTED_STILLS&&(previewDoors[f[0]]||podViews.includes(f[0]))){
   const variant=f[0]+(podViews.includes(f[0])&&!f[6]?.time?'-closed':'-open');
   previewFiles[variant]='stills/'+variant+'.webp?v=76';
  }
 }
 if(globalThis.HOSTED_STILLS)for(const id of Object.values(arrivalStill))previewFiles[id]='stills/'+id+'.webp?v=77';
 if(globalThis.HOSTED_STILLS===undefined){
  try{const res=await fetch('assets/'+catalog.campus.files[0],{method:'HEAD'});study=!res.ok||res.headers.get('content-type')?.includes('text/html')}catch{study=true}
  if(study){
   frames=frames.filter(f=>['dawn','tower','orbit','gate','night'].includes(f[0]));
   $('dev').hidden=false;$('dev').replaceChildren('公开版 · 参数化外景',projectLink());
   for(const b of $('scenes').children)b.disabled=+b.dataset.area!==0||!!b.dataset.sequence;
  }
 }
 const first=frames.find(f=>f[0]===location.hash.slice(1))||frames[0];
 window.addEventListener('hashchange',()=>choose(location.hash.slice(1)));
 showStill(first);
 await new Promise(resolve=>requestAnimationFrame(resolve));
 const gl=canvas.getContext('webgl2',{antialias:false,alpha:false,powerPreference:'high-performance'});
 if(gl){
  try{engine=engine||new Engine(gl)}catch(e){noGL(e)}
 }else software();
 canvas.onwebglcontextlost=e=>{e.preventDefault();stop();showStill(current);noGL()};
 canvas.onwebglcontextrestored=()=>location.reload();
 if(!document.fullscreenEnabled)$('wide').hidden=true;
 loading(false);await choose(first[0]);
 if(!previewFiles.dawn&&engine){
  // Public source checkouts can generate thumbnails directly from the model.
  const pending=slice().filter(f=>f[3]===phase);
  const work=()=>{
   if(!pending.length||busy||playing||!engine?.key||engine.key!=='early')return;
   const frame=pending.shift(),b=Array.from($('film').children).find(b=>b.dataset.id===frame[0]);
   if(!b)return;
   const [eye,to,fov]=frame[5],cv=el('canvas');cv.width=240;cv.height=135;
   canvas.width=240;canvas.height=135;
   engine.draw({eye,to,fov},240,135,{light:frame[4],quality:0,time:frame[6]?.time??18});
   cv.getContext('2d').drawImage(canvas,0,0);
   const img=el('img');img.alt='';img.src=cv.toDataURL('image/webp');b.prepend(img);paint(false);
   if(study)setTimeout(work,260);
  };
  setTimeout(work,460);
 }
}
init().catch(fail);
})();
