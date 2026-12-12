// Run from the repository root. This test needs no graphics driver or npm installation.
const fs=require('node:fs'),zlib=require('node:zlib'),crypto=require('node:crypto');
const load=name=>JSON.parse(fs.readFileSync('assets/'+name+'.json','utf8'));
const main=()=>{
 const catalog=load('catalog'),story=planStory(load('story'));
 const report={openings:{},phases:{},routes:{},samples:0,passes:0,errors:0,distinct:0};
 function test(k,models,routes,labels){
  // Open the landing at each stop. The cabin moves with the rider and is
  // checked in its own frame at each height by the entrance tests.
  const parked=models.filter(o=>o.group!=='lift').map(o=>{
   if(!o.move?.startsWith('leaf/'))return o;
   const p=passages[o.move.split('/')[1]];
   return translateNode(o,pose(o,{lift:p.lift},p.origin));
  });
  const hit=makeProbe(parked),steps=report.phases[k]={};
  inspectDoors(k,models,hit,report);
  for(const key of labels){
   if(!routes[key]?.length)throw Error('Missing '+key);
   const q=checkPath(hit,routes[key]);
   if(!Number.isFinite(q.metres)||q.metres===0)throw Error('Empty path '+key);
   report.routes[key]=[q.metres,q.n];report.samples+=q.n;
   if(Object.keys(q.fail).length){report.errors++;steps[key]=q.fail;console.warn(k,key,q.fail)}
   else report.passes++;
  }
  console.log(k,labels.length,'checked,',Object.keys(steps).length,'flagged');
 }
 for(const domain of ['campus','rooms']){
  const data=catalog[domain],raw=Buffer.concat(data.files.map(f=>fs.readFileSync('assets/'+f)));
  if(crypto.createHash('sha256').update(raw).digest('hex')!==data.sha256)throw Error('Model hash mismatch');
  const bytes=zlib.gunzipSync(raw);
  let scene=decodeScene(bytes.buffer.slice(bytes.byteOffset,bytes.byteOffset+bytes.length));
  const isCampus=domain==='campus',extra=isCampus?campus():[];
  if(isCampus)scene=correctedScene(scene);
  function validate(o){
   if(!o.vertices.every(Number.isFinite)||!o.indices.every(k=>k<o.vertices.length/8)||o.indices.length%3)throw Error('Invalid geometry '+o.name);
  }
  scene.nodes.forEach(validate);extra.forEach(validate);
  for(const [i,k] of scene.keys.entries()){
   const models=scene.nodes.filter(o=>o.mask&(1<<i));
   if(!isCampus)models.push(...interiors(k).map(o=>(validate(o),o)));

   test(k,models.concat(extra),isCampus?story.walkRoutes:story.homeRoutes,isCampus?story.phaseRouteKeys[k]:k.startsWith("child")?[]:Object.keys(story.homeRoutes));
  }
 }
 report.distinct=Object.keys(report.routes).length;
 console.log(report.distinct,'routes',report.passes,'passed',report.errors,'flagged',report.samples,'samples');
 if(process.argv.includes('--save'))fs.writeFileSync('assets/audit.json',JSON.stringify(report,null,2)+'\n');
 if(report.errors)process.exitCode=1;
};
const document={createElement:()=>({getContext:()=>new Proxy({},{get:()=>()=>({data:null})})})};
const paths=['src/core','src/layout','src/forms','src/doors','src/fitout','src/setpieces','src/habitat','src/campus','src/city','src/details','tests/space','tests/passages'];
const src=paths.map(p=>fs.readFileSync(p+'.js','utf8')).join('\n');
new Function('fs','zlib','crypto','load','document',src+'\n('+main+')()')(fs,zlib,crypto,load,document);
