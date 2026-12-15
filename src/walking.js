// Eye-height inspection on the same mesh data used for drawing. Keep only the
// triangles near the observer. Real glazing stops the walker, decals do not.
// Steps are split into <= 65 mm increments, with a 205 mm body radius.
function makeWalker(meshes,state){
 const near=[],R=.205,station=meshes.some(o=>o.move==='bridge');
 let center=null,poseTime;
 function rebuild(x,y,z){
  center=[x,y,z];poseTime=state.time;near.length=0;
  for(const o of meshes){
   if([6,9,10].includes(o.mat.kind))continue;
   // At body distance a sensor door is fully parked. Landing doors remain
   // closed on every floor where the cab is absent.
   const leaf=o.move?.startsWith('leaf/')?passages[o.move.split('/')[1]]:null;
   const delta=pose(o,state,leaf?leaf.origin:o.move?.startsWith('carGate/')?[...LAYOUT.lift,LAYOUT.grade+state.lift+1.62]:[x,y,z+1.62]);
   const [X,Y,Z]=minus([x,y,z],delta),[cx,cy,cz]=o.center;
   if(abs(cx-X)>o.radius+1.55||abs(cy-Y)>o.radius+1.55||abs(cz-Z-.82)>o.radius+1.7)continue;
   const {vertices:v,indices:I}=o;
   for(let i=0;i<I.length;i+=3){
    const a=I[i]*8,b=I[i+1]*8,c=I[i+2]*8;
    if(min(v[a],v[b],v[c])>X+1.52||max(v[a],v[b],v[c])<X-1.52||
     min(v[a+1],v[b+1],v[c+1])>Y+1.52||max(v[a+1],v[b+1],v[c+1])<Y-1.52||
     min(v[a+2],v[b+2],v[c+2])>Z+2.41||max(v[a+2],v[b+2],v[c+2])<Z-.65)continue;
    let tri=[a,b,c].map(i=>[v[i]+delta[0],v[i+1]+delta[1],v[i+2]+delta[2]]);
    let [p,q,r]=tri,e=minus(q,p),f=minus(r,p),n=cross(e,f);
    let xx=tri.map(t=>t[0]),yy=tri.map(t=>t[1]),zz=tri.map(t=>t[2]);
    near.push({tri,p,e,f,n,l:min(...xx),r:max(...xx),b:min(...yy),t:max(...yy),low:min(...zz),high:max(...zz),floor:abs(n[2])>max(1e-8,length3(n)*.76)});
   }
  }
 }
 function height(t,x,y){
  const X=x-t.p[0],Y=y-t.p[1],D=t.n[2];
  if(abs(D)<1e-9)return;
  const u=(X*t.f[1]-Y*t.f[0])/D,v=(Y*t.e[0]-X*t.e[1])/D;
  if(u>=-1e-5&&v>=-1e-5&&u+v<=1.00001)return t.p[2]+u*t.e[2]+v*t.f[2];
 }
 function stand(x,y,z,initial=false){
  if(!center||poseTime!==state.time||abs(x-center[0])>1.20||abs(y-center[1])>1.20||abs(z-center[2])>.36)rebuild(x,y,z);
  let floor=-Infinity;
  const step=initial?.58:.19;
  for(const t of near){
   if(!t.floor||x<t.l-1e-5||x>t.r+1e-5||y<t.b-1e-5||y>t.t+1e-5||t.low>z+step||t.high<z-step)continue;
   const f=height(t,x,y);
   if(f>floor&&abs(f-z)<=step)floor=f;
  }
  if(!Number.isFinite(floor))return;
  // The sill isn't a walking surface until the bridge is level and both
  // moving gates have cleared it. The deck behind the fixed glass stays closed.
  if(station&&abs(floor)<.20&&abs(x)<14&&y>1.4-R&&y<1.85+R&&
     ((state.time??18)<POD.ready||abs(x)>.60-R))return;
  const bottom=floor+.208,top=floor+1.81;
  for(const t of near){
   if(t.high<=bottom||t.low>top||x<t.l-R||x>t.r+R||y<t.b-R||y>t.t+R)continue;
   const h=height(t,x,y);
   if(h>bottom&&h<top)return;
   if(t.low<bottom&&touchesSection(t.tri,x,y,bottom,R)||
      t.high>top&&touchesSection(t.tri,x,y,top,R))return;
   for(let i=0;i<3;i++){
    const a=t.tri[i],b=t.tri[(i+1)%3],dz=b[2]-a[2];
    if(max(a[2],b[2])<=bottom||min(a[2],b[2])>=top)continue;
    const X=x-a[0],Y=y-a[1],dx=b[0]-a[0],dy=b[1]-a[1];
    let u=clamp((X*dx+Y*dy)/(dx*dx+dy*dy||1));
    if(dz)u=clamp(u,clamp(((dz>0?bottom:top)-a[2])/dz),clamp(((dz>0?top:bottom)-a[2])/dz));
    if((X-u*dx)**2+(Y-u*dy)**2<R*R)return;
   }
  }
  return [x,y,floor];
 }
 function step(foot,delta){
  const n=max(1,Math.ceil(hypot(delta[0],delta[1])/.065)),dx=delta[0]/n,dy=delta[1]/n;
  for(let i=0;i<n;i++){
   const [x,y,z]=foot;
   foot=stand(x+dx,y+dy,z)||(abs(dx)>.00001&&stand(x+dx,y,z))||(abs(dy)>.00001&&stand(x,y+dy,z))||foot;
  }
  return foot;
 }
 return {stand,step};
}

// Cut the triangle at each end of the body. Testing only its three original
// edges misses the middle of a wide vertical glass panel.
function touchesSection(tri,x,y,z,r){
 let a,b;
 for(let i=0;i<3;i++){
  const p=tri[i],q=tri[(i+1)%3];
  if((p[2]>z)===(q[2]>z))continue;
  const u=(z-p[2])/(q[2]-p[2]),t=[mix(p[0],q[0],u),mix(p[1],q[1],u)];
  if(a)b=t;else a=t;
 }
 if(!b)return false;
 const dx=b[0]-a[0],dy=b[1]-a[1];
 const u=clamp(((x-a[0])*dx+(y-a[1])*dy)/(dx*dx+dy*dy||1));
 return (x-a[0]-dx*u)**2+(y-a[1]-dy*u)**2<r*r;
}

// Block bounds stay in model space so they survive door, bridge and pod motion.
// Build only for meshes reached by a camera sweep. A phase can be collected
// when the scene cache releases its mesh array.
const cameraSets=new WeakMap(),CAMERA_BATCH=24*3;
function cameraBarriers(meshes){
 if(cameraSets.has(meshes))return cameraSets.get(meshes);
 const entries=[];
 for(const o of meshes){
  const gate=o.group==='station'&&(o.move==='gateE'||o.move==='gateW'||o.parts.some(([n])=>n.startsWith('station_fixed_')));
  const pod=o.group==='pod',pane=o.mat.kind===1;
  if((pane||pod||gate)&&o.group!=='garden')entries.push({o,pod,pane,gate});
 }
 cameraSets.set(meshes,entries);
 return entries;
}
function cameraBlocks(p,indices){
 const out=new Float64Array(6*Math.ceil(indices.length/CAMERA_BATCH));
 for(let k=0,j=0;k<indices.length;k+=CAMERA_BATCH,j+=6){
  let l=Infinity,r=-Infinity,b=Infinity,t=-Infinity,lo=Infinity,hi=-Infinity;
  const end=min(k+CAMERA_BATCH,indices.length);
  for(let a=k;a<end;a++){
   const i=8*indices[a];
   l=min(l,p[i]);r=max(r,p[i]);b=min(b,p[i+1]);t=max(t,p[i+1]);lo=min(lo,p[i+2]);hi=max(hi,p[i+2]);
  }
  out[j]=l;out[j+1]=r;out[j+2]=b;out[j+3]=t;out[j+4]=lo;out[j+5]=hi;
 }
 return out;
}

// A free camera can fly, but cannot teleport through glazing, station gates
// or the curved cabin envelope. Sweep against the current animation pose in
// object space even if the object is behind the camera or outside its frustum.
function cameraTravel(meshes,state,eye,d){
 const length=length3(d);
 if(!meshes||length<1e-8||state.seats)return d;
 const [u,v,w]=times(d,1/length),pad=.112;
 let far=length;
 // The cabin and platform leaves can be clear before the bridge is level.
 if(state.time>POD.closed&&state.time<POD.ready&&abs(v)>1e-7&&
    !state.hide?.includes('pod')&&meshes.some(o=>o.move==='bridge')){
  const t=((v>0?1.28:1.95)-eye[1])/v,atZ=eye[2]+w*t;
  if(t>=0&&t<length+pad&&abs(eye[0]+u*t)<.84&&atZ>-.03&&atZ<2.08)
   far=min(far,max(0,t-pad));
 }
 for(const entry of cameraBarriers(meshes)){
  const {o,pod,gate,pane}=entry;
  if(state.hide?.includes(o.group)||pane&&state.hide?.includes('glass')||state.solo&&!pod||state.cut&&o.roof)continue;
  const [X,Y,Z]=minus(eye,pose(o,state,eye));
  const level=gate&&Z>1.4&&Z<2.03?.68:0;
  const [x,y,z]=o.center,[a,b,c]=o.half;
  const mx=X+u*length*.5,my=Y+v*length*.5,mz=Z+w*length*.5;
  const rx=abs(u)*length*.5+pad,ry=abs(v)*length*.5+pad,rz=abs(w)*length*.5+pad+level;
  if(abs(x-mx)>a+rx||abs(y-my)>b+ry||abs(z-mz)>c+rz)continue;
  const p=o.vertices,I=o.indices,blocks=entry.blocks??=cameraBlocks(p,I);
  for(let k=0;k<I.length;k+=3){
   if(k%CAMERA_BATCH===0){
    const j=k/CAMERA_BATCH*6;
    if(blocks[j]>mx+rx||blocks[j+1]<mx-rx||blocks[j+2]>my+ry||blocks[j+3]<my-ry||
       blocks[j+4]>mz+rz||blocks[j+5]<mz-rz){
     k+=CAMERA_BATCH-3;continue;
    }
   }
   const i=I[k]*8,j=I[k+1]*8,h=I[k+2]*8;
   const A=p[i],B=p[i+1],C=p[i+2];
   const ex=p[j]-A,ey=p[j+1]-B,ez=p[j+2]-C,fx=p[h]-A,fy=p[h+1]-B,fz=p[h+2]-C;
   const px=v*fz-w*fy,py=w*fx-u*fz,pz=u*fy-v*fx,det=ex*px+ey*py+ez*pz;
   if(abs(det)<1e-11)continue;
   const nx=ey*fz-ez*fy,ny=ez*fx-ex*fz,nz=ex*fy-ey*fx;
   const clearance=min(.65,pad*sqrt(nx*nx+ny*ny+nz*nz)/abs(det));
   for(let n=0;n<=(level?1:0);n++){
    const rx=X-A,ry=Y-B,rz=Z-C-level*n;
    const t=(rx*nx+ry*ny+rz*nz)/det;
    if(t<1e-6||t>far+clearance||eye[2]+w*t-level*n>(state.cutZ??Infinity))continue;
    const alpha=(rx*px+ry*py+rz*pz)/det;
    if(alpha< -1e-6||alpha>1.000001)continue;
    const beta=(u*(ry*ez-rz*ey)+v*(rz*ex-rx*ez)+w*(rx*ey-ry*ex))/det;
    if(beta< -1e-6||alpha+beta>1.000001)continue;
    far=min(far,max(0,t-clearance));
    if(far===0)return ZERO;
   }
  }
 }
 return far===length?d:times(d,far/length);
}
