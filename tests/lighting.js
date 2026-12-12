// Run the surface and occlusion checks without a browser or graphics driver.
const fs=require('node:fs'),assert=require('node:assert/strict');
function check(assert){
 const map=finishMap();
 assert.equal(map.byteLength,512*512*4);
 assert.deepEqual(map,finishMap());
 for(let c=0;c<4;c++){
  let lo=255,hi=0;
  for(let i=c;i<map.length;i+=4){lo=min(lo,map[i]);hi=max(hi,map[i])}
  assert.ok(lo<77&&hi>180,'missing material channel '+c);
 }
 const region=[0,0,0,.125],scene=builder();
 scene.put('test plinth',new Shape().rounded([0,0,0],[1,1,1],.03),ivory);
 scene.put('glass',new Shape().box([2,0,0],[.09,2,2]),glass);
 scene.put('open door',new Shape().box([0,2,0],[2,.09,2]),ivory,'rooms',false,0,'leaf/meeting/1');
 const meshes=groupMeshes(scene.list);
 const [origin,vol]=bakeVisibility(meshes,region);
 assert.deepEqual(origin,[-9,-7.5,-3]);
 assert.equal(vol.length,1152*720*4);
 const sample=(x,y,z,c)=>{
  const [a,b,d]=minus([x,y,z],origin).map(v=>Math.floor(v/region[3]));
  return vol[4*(a+144*(d%8)+1152*(b+120*(d>>3)))+c];
 };
 for(let channel=0;channel<3;channel++){
  assert.ok(sample(.5,0,0,channel)>5,'plinth missing at radius '+channel);
  assert.equal(sample(-6,0,0,channel),0);
 }
 assert.equal(sample(2,0,0,0),0);
 assert.equal(sample(0,2,0,0),0);
 assert.deepEqual(bakeVisibility(meshes.filter(o=>o.mat.kind!==1&&!o.move),region)[1],vol);
 assert.equal(probeRegion([0,0,1],0,0)[4],1);
 assert.equal(probeRegion([33,0,1],0,33)[4],1);
 assert.equal(probeRegion([80,-14,15],0,0),undefined);
 console.log('Relief channels, room visibility and moving occluder exclusions passed');
}
new Function('assert',['core','forms','engine'].map(k=>fs.readFileSync('src/'+k+'.js','utf8')).join('\n')+'\n('+check+')(assert)')(assert);
