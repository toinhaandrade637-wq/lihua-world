// Run from the repository root. This test needs no graphics driver or npm installation.
const fs=require('node:fs'),zlib=require('node:zlib'),crypto=require('node:crypto');
const load=name=>JSON.parse(fs.readFileSync('assets/'+name+'.json','utf8'));
const main=()=>{
 const catalog=load('catalog'),story=planStory(load('story'));
 const report={phases:{},routes:{},samples:0,passes:0,errors:0,distinct:0};
 function test(k,models,routes,labels){
  const hit=makeProbe(models),steps=report.phases[k]={};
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
   if(k.startsWith('child'))continue;
   test(k,models.concat(extra),isCampus?story.walkRoutes:story.homeRoutes,isCampus?story.phaseRouteKeys[k]:Object.keys(story.homeRoutes));
  }
 }
 report.distinct=Object.keys(report.routes).length;
 console.log(report.distinct,'routes',report.passes,'passed',report.errors,'flagged',report.samples,'samples');
 if(process.argv.includes('--save'))fs.writeFileSync('assets/audit.json',JSON.stringify(report,null,2)+'\n');
 if(report.errors)process.exitCode=1;
};
const document={createElement:()=>({getContext:()=>new Proxy({},{get:()=>()=>({data:null})})})};
const paths=['src/core','src/layout','src/forms','src/campus','src/city','src/details','tests/space'];
const src=paths.map(p=>fs.readFileSync(p+'.js','utf8')).join('\n');
new Function('fs','zlib','crypto','load','document',src+'\n('+main+')()')(fs,zlib,crypto,load,document);
