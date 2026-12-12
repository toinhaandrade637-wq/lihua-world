// Eye-height inspection on the same mesh data used for drawing. Keep only the
// triangles near the observer. Real glazing stops the walker, decals do not.
// Steps are split into <= 65 mm increments, with a 205 mm body radius.
function makeWalker(meshes,state){
 const near=[],R=.205;
 let center=null;
 function rebuild(x,y,z){
  center=[x,y,z];near.length=0;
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
  if(!center||abs(x-center[0])>1.20||abs(y-center[1])>1.20||abs(z-center[2])>.36)rebuild(x,y,z);
  let floor=-Infinity;
  const step=initial?.58:.19;
  for(const t of near){
   if(!t.floor||x<t.l||x>t.r||y<t.b||y>t.t||t.low>z+step||t.high<z-step)continue;
   const f=height(t,x,y);
   if(f>floor&&abs(f-z)<=step)floor=f;
  }
  if(!Number.isFinite(floor))return;
  const bottom=floor+.208,top=floor+1.81;
  for(const t of near){
   if(t.high<=bottom||t.low>top||x<t.l-R||x>t.r+R||y<t.b-R||y>t.t+R)continue;
   const h=height(t,x,y);
   if(h>bottom&&h<top)return;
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
