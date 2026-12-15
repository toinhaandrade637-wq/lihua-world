// Runtime controller integration check. Run with node tests/walking.js.
const fs=require('node:fs'),zlib=require('node:zlib');
const paths=['core','layout','forms','doors','fitout','setpieces','habitat','campus','city','details','navigation','walking'];
function test(fs,zlib){
 const load=k=>JSON.parse(fs.readFileSync('assets/'+k+'.json','utf8')),catalog=load('catalog'),story=planStory(load('story'));
 function bundle(n){
  const b=zlib.gunzipSync(Buffer.concat(catalog[n].files.map(f=>fs.readFileSync('assets/'+f))));
  const s=decodeScene(b.buffer.slice(b.byteOffset,b.byteOffset+b.length));
  return n==='campus'?correctedScene(s):s;
 }
 const all=bundle('campus'),extras=campus(),rooms=bundle('rooms');
 let fails=0;
 function walker(k,lift=0){
  const set=roomFor(k)==='campus'?all:rooms;
  const i=set.keys.indexOf(k),models=set.nodes.filter(o=>o.mask&(1<<i)).concat(set===all?extras:interiors(k));
  return makeWalker(groupMeshes(models),{lift,time:18,doors:{}});
 }
 function traverse(walk,path,label){
  let foot=walk.stand(...path[0]);
  if(!foot){console.error('start',label);fails++;return}
  for(let i=1;i<path.length;i++){
   const q=path[i],d=minus(q,foot);
   foot=walk.step(foot,d);
   if(length3(minus(q,foot))>.075){console.error('blocked',label,i,q,foot);fails++;return}
  }
  console.log('pass',label);
 }
 const office=walker('ep4_morning');
 for(const k of ['officePass','officeReturn','toDesk'])traverse(office,story.walkRoutes[k],k);
 const upper=walker('early',25.84);
 for(const k of ['hubAcross','hubToLab','ringWalk'])traverse(upper,story.walkRoutes[k],k);
 for(const k of ['meetingApproach','meetingExhibit'])traverse(office,story.walkRoutes[k],k);
 for(const k of ['toRing','fromRing']){
  const path=story.walkRoutes[k];
  for(const [w,part,fl]of [[office,path.filter(p=>p[2]<0),1],[upper,path.filter(p=>p[2]>20),7]])
   traverse(w,part,k+' '+fl+'F');
 }
 // Probe the rendered timing too, including dwell and door movement at stops.
 for(const k of ['toRing','fromRing','hubAcross','meetingExhibit','officeReturn']){
  const route=routePlayer(story.walkRoutes[k],k);
  let last=-1;
  for(let i=0;i<=600;i++){
   const f=route.step(i/600),{camera,foot,metres,lift,doors}=f;
   if(![...camera.eye,...camera.to,camera.fov,lift,metres].every(Number.isFinite)||metres<last-1e-5)throw Error('unstable route '+k);
   if(lift>.03&&lift<25.81){
    if(abs(foot[2]-LAYOUT.grade-lift)>.002)throw Error('floating car '+k);
    if(['lift1','lift7'].some(id=>doorFraction(passages[id],{lift,doors},camera.eye)!==0))throw Error('open shaft '+k);
   }
   last=metres;
  }
  if(abs(last-route.length)>.002)throw Error('short route '+k);
 }
 for(const [key,items]of Object.entries({early:['pod_threshold','hall_arrive','main_to_old_gallery','stairsUp','stairsDown','forecourt','J01','J03','upper_observation','upper_gallery','meeting_room_circulation','trial_arrive','gameEntry','gameBack','stationGame','J02'],ep4_day:['enterFarm','leaveFarm','seedToBed','moonBlind'],ep4_leak:['checkWater'],ep4_repair:['checkRepair'],ep4_test:['moonTest']})){
  const w=walker(key);
  for(const k of items)traverse(w,story.walkRoutes[k],k);
 }
 const views=load('views'),lobby=walker('early');
 for(const [id,,title,k,,position,options] of views){
  if(!['stairs','stairTop','eastGallery','meeting','cabin','podExit','threshold','platformSide','invite','greeting','arrival','across','lookBack','doorway','boardGame','trialReverse','game','feedback','farm','farmInside','farmArc','farmReturn','lunarExit','lunarHall','meetingDoor','meetingApproach','meetingInside','meeting','meetingOut','spaceWindow','gallery','hub','commons','orbit','lobbyLift','officeEntry','kitchen','capsule','lunar'].includes(id))continue;
  const [x,y,z]=typeof position==='string'?story.shots[position][1]:position[0];
  const w=options?.lift?upper:k==='early'?lobby:k==='ep4_morning'?office:walker(k);
  if(!w.stand(x,y,z-1.62,true))throw Error('unusable camera '+id);
  if(id==='lobbyLift'||id==='hub'){
   const level=options?.lift?LAYOUT.ring:LAYOUT.grade;
   traverse(w,[[x,y,level],[LAYOUT.lift[0],73.4,level],[...LAYOUT.lift,level]],'board from '+id);
  }
 }
 for(const [w,at]of [[office,[54.1,76,-4.845]],[upper,[52.75,67,20.98]],[lobby,[-21.5,28.5,-4.86]],[lobby,[0,53,-4.86]],[lobby,[53,60.2,-4.86]]])
  if(!w.stand(...at))throw Error('invalid starting point '+at);
 // The same station in both directions, closed, partially open, and fully level.
 const allModels=groupMeshes(all.nodes.filter(o=>o.mask&(1<<all.keys.indexOf('early'))).concat(extras));
 const state={time:POD.closed,lift:0,doors:{}},w=makeWalker(allModels,state);
 for(const t of [9,10.1,11.9,12.95,13.9,14.8,14.8999,14.9,18]){
  state.time=t;
  for(const [from,to] of [[-.23,3.45],[3.45,-.23]]){
   const start=w.stand(0,from,0);
   if(!start)throw Error('no approach surface at '+from);
   const end=w.step(start,[0,to-from,0]);
   if(t<POD.ready?(from<1?end[1]>1.203:end[1]<2.046):abs(end[1]-to)>.01)throw Error('bridge at '+t+' s: '+end);
  }
 }
 for(const x of [-7,-2,-.56,.56,2,7]){
  if(w.step([x,3,0],[0,-4,0])[1]<2.043)throw Error('crossed fixed barrier '+x);
 }
 // Swept free-camera moves must work in one large step and many small ones.
 function sweep(start,d,t,lower,upper,axis=1){
  state.time=t;
  for(const count of [1,37]){
   let eye=start;
   for(let j=0;j<count;j++)eye=plus(eye,cameraTravel(allModels,state,eye,times(d,1/count)));
   if(eye[axis]<lower||eye[axis]>upper)throw Error('camera at '+t+'s from '+start+' ended '+eye);
  }
 }
 sweep([0,-.15,1.52],[0,6,0],POD.closed,.94,1.25);
 for(const t of [11.91,13.7,14.85]){
  sweep([0,-.15,1.52],[0,6,0],t,.94,1.25);
  sweep([0,3.12,1.52],[0,-4,0],t,2.04,2.28);
 }
 sweep([0,-.15,1.52],[0,6,0],POD.ready,5.84,5.86);
 sweep([2,3,1.62],[0,-4,0],18,1.81,2.1);
 sweep([-1.31,0,1.32],[0,3,0],18,1.01,1.32);
 sweep([-.04,0,1.28],[0,-4,0],18,-1.33,-1.0);
 sweep([0,0,1.45],[-5,0,0],18,-3.5,-2.26,0);
 sweep([0,0,1.48],[5,0,0],18,2.01,2.93,0);
 sweep([3.5,71.51,.76],[-5,0,0],18,1.59,1.68,0);
 console.log('pass screen doors, bridge and free camera sweeps');
 const wall=office.step([55,72,-4.845],[5,0,0]);
 if(wall[0]>57.73||wall[0]<57.54)throw Error('west wall '+wall);
 const cart=office.step([55,74.15,-4.845],[5,0,0]);
 if(cart[0]>56.02||cart[0]<55.89)throw Error('soil cart '+cart);
 const home=walker('home_entry');
 for(const k of ['entry_to_bedside','entry_to_kitchen','entry_to_work_zone'])traverse(home,story.homeRoutes[k],k);
 traverse(walker('childhood_home'),[[3.37,-1.2,0],[3.37,.94,0]],'past');
 traverse(walker('childhood_classroom'),[[6.35,9.9,0],[6.35,7.1,0]],'school');
 traverse(office,[[5.61,65.81,-.86],[5.61,68.34,-.848]],'meeting');
 if(fails)throw Error(fails+' routes blocked');
}
const document={createElement:()=>({getContext:()=>new Proxy({},{get:()=>()=>({data:null})})})};
new Function('fs','zlib','document',paths.map(p=>fs.readFileSync('src/'+p+'.js','utf8')).join('\n')+'\n('+test+')(fs,zlib)')(fs,zlib,document);
