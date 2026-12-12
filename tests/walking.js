// Runtime controller integration check. Run with node tests/walking.js.
const fs=require('node:fs'),zlib=require('node:zlib');
const paths=['core','layout','forms','doors','fitout','campus','city','details','walking'];
function test(fs,zlib){
 const load=k=>JSON.parse(fs.readFileSync('assets/'+k+'.json','utf8')),catalog=load('catalog'),story=planStory(load('story'));
 function bundle(n){
  const b=zlib.gunzipSync(Buffer.concat(catalog[n].files.map(f=>fs.readFileSync('assets/'+f))));
  const s=decodeScene(b.buffer.slice(b.byteOffset,b.byteOffset+b.length));
  return n==='campus'?correctedScene(s):s;
 }
 const all=bundle('campus'),extras=campus(),rooms=bundle('rooms');
 let fails=0;
 function walker(k){
  const set=roomFor(k)==='campus'?all:rooms;
  const i=set.keys.indexOf(k),models=set.nodes.filter(o=>o.mask&(1<<i)).concat(set===all?extras:interiors(k));
  return makeWalker(groupMeshes(models),{lift:0,time:18,doors:{}});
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
