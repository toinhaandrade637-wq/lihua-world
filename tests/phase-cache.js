// Compare each cached selection with an independent selection of the raw nodes.
// A name may appear more than once in the original model, so keep multiplicity.
const fs=require('node:fs'),zlib=require('node:zlib'),assert=require('node:assert/strict');
const paths=['core','layout','forms','doors','fitout','setpieces','habitat','campus','city','details'];
function test(fs,zlib,assert){
 const read=k=>JSON.parse(fs.readFileSync('assets/'+k+'.json'));
 const story=planStory(read('story')),catalog=read('catalog').campus;
 const raw=zlib.gunzipSync(Buffer.concat(catalog.files.map(f=>fs.readFileSync('assets/'+f))));
 const scene=correctedScene(decodeScene(raw.buffer.slice(raw.byteOffset,raw.byteOffset+raw.byteLength)));
 const fixed=campus(),shelf=new StageLibrary(scene,fixed),seen=new Set(),groups=new Set();
 function prepare(group){
  assert.ok(!groups.has(group));groups.add(group);
  for(const m of group.meshes){
   assert.ok(!seen.has(m));seen.add(m);
   if(m.fixed)assert.ok(!m.move&&!m.limit&&m.group!=='lift');
  }
 }
 const stage=new Map();
 for(const [j,key] of scene.keys.entries()){
  const expected=scene.nodes.filter(o=>o.mask&(1<<j)).concat(fixed);
  const view=shelf.get(key,prepare);
  assert.equal(view.stats.objects,expected.length);
  assert.equal(view.stats.triangles,expected.reduce((n,o)=>n+o.indices.length/3,0));
  const names=view.meshes.flatMap(o=>o.parts.map(([n,,size])=>n+' '+size));
  assert.deepEqual(names.sort(),expected.map(o=>o.name+' '+o.indices.length).sort());
  stage.set(key,view);
 }
 for(const [key,view] of stage)assert.equal(shelf.get(key,()=>assert.fail('second upload')),view);
 const find=(key,name)=>stage.get(key).meshes.find(m=>m.parts.some(p=>p[0]===name));
 const door=find('ep4_day','farmDoor / leaf 1');
 assert.ok(door&&!door.fixed&&door===find('ep4_repair','farmDoor / leaf 1'));
 assert.ok(find('ep4_leak','burst • wet concrete')&&!find('ep4_repair','burst • wet concrete'));
 const frames=read('views');
 assert.equal(frames[0][0],'tower');
 assert.equal(new Set(frames.map(f=>f[0])).size,frames.length);
 assert.deepEqual(frames.find(f=>f[0]==='leak')[5],frames.find(f=>f[0]==='fixJoint')[5]);
 for(const [id,,,key,,position] of frames){
  if(typeof position==='string')assert.ok(story.shots[position],id);
  const image=fs.readFileSync('stills/'+id+'.webp');
  assert.equal(image.toString('ascii',8,12),'WEBP',id);
  if(roomFor(key)==='campus')assert.ok(stage.has(key),key);
 }
 console.log(stage.size,'phases,',seen.size,'unique batches,',frames.length,'camera previews');
}
const document={createElement:()=>({getContext:()=>new Proxy({},{get:()=>()=>({data:null})})})};
new Function('fs','zlib','assert','document',paths.map(p=>fs.readFileSync('src/'+p+'.js','utf8')).join('\n')+'\n('+test+')(fs,zlib,assert)')(fs,zlib,assert,document);
