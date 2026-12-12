// Offline geometry check. Sample at most every 16 cm and cast true triangle probes,
// not footprint tests. Vertical probes detect floor loss and horizontal overhangs,
// horizontal sweeps catch narrow partitions between consecutive samples.
function makeProbe(objects){
 const bins=new Map();
 const cell=(x,y)=>Math.floor(x)*4096+Math.floor(y);
 for(const obj of objects){
  if(obj.mat.kind===6||obj.mat.kind===9||obj.mat.kind===10||/^(city •|horizon)/.test(obj.name))continue;
  const {vertices:v,indices}=obj;
  let lo=[1e5,1e5,1e5],hi=[-1e5,-1e5,-1e5];
  for(let i=0;i<v.length;i+=8)for(let j=0;j<3;j++){lo[j]=min(lo[j],v[i+j]);hi[j]=max(hi[j],v[i+j])}
  if(lo[2]>24||hi[0]<-63||lo[0]>91||hi[1]<-5||lo[1]>150)continue;
  for(let i=0;i<indices.length;i+=3){
   let a=indices[i]*8,b=indices[i+1]*8,c=indices[i+2]*8;
   let x=v[a],y=v[a+1],z=v[a+2];
   const tri=[x,y,z,v[b]-x,v[b+1]-y,v[b+2]-z,v[c]-x,v[c+1]-y,v[c+2]-z,
    min(z,v[b+2],v[c+2]),max(z,v[b+2],v[c+2]),obj.name];
   for(let ix=max(-63,Math.floor(min(x,v[b],v[c])));ix<=min(91,max(x,v[b],v[c]));ix++)
    for(let iy=max(-5,Math.floor(min(y,v[b+1],v[c+1])));iy<=min(150,max(y,v[b+1],v[c+1]));iy++){
     const key=cell(ix,iy);
     if(!bins.has(key))bins.set(key,[]);
     bins.get(key).push(tri);
    }
  }
 }
 function hit(x,y,z,u,v,w){
  for(const t of bins.get(cell(x,y))||[]){
   if(t[10]<min(z,z+w)||t[9]>max(z,z+w))continue;
   const px=v*t[8]-w*t[7],py=w*t[6]-u*t[8],pz=u*t[7]-v*t[6],d=t[3]*px+t[4]*py+t[5]*pz;
   if(abs(d)<1e-10)continue;
   const X=x-t[0],Y=y-t[1],Z=z-t[2],a=(X*px+Y*py+Z*pz)/d;
   if(a< -1e-7||a>1.0000001)continue;
   const qx=Y*t[5]-Z*t[4],qy=Z*t[3]-X*t[5],qz=X*t[4]-Y*t[3];
   const b=(u*qx+v*qy+w*qz)/d;
   if(b< -1e-7||a+b>1.0000001)continue;
   const near=(t[6]*qx+t[7]*qy+t[8]*qz)/d;
   if(near>=0&&near<=1)return t[11];
  }
 }
 return hit;
}
function checkPath(hit,points,width=.2,height=1.81){
 let n=0,fail={},metres=0;
 for(let i=1;i<points.length;i++){
  const a=points[i-1],b=points[i],d=minus(b,a),len=length3(d),count=Math.ceil(len/.16);
  metres+=len;
  if(len<.001)continue;
  const delta=times(d,1/count),side=unit(cross(d,UP));
  for(let j=0;j<=count;j++){
   const p=blend(a,b,j/count);n++;
   for(let offset of [0,width,-width]){
    const [x,y,z]=plus(p,times(side,offset));
    const lift=abs(x-LAYOUT.lift[0])<1.21&&abs(y-LAYOUT.lift[1])<1.266&&z> -4.88;
    let floor=offset||lift||hit(x,y,z+.24,0,0,-.52);
    let name=!floor?'no-floor':hit(x,y,z+.26,0,0,height-.26);
    if(j&&!name)for(let h of [.42,1.05,1.62,height]){
     name=hit(x,y,z+h,...times(delta,-1))||hit(x-delta[0],y-delta[1],z+h-delta[2],...delta);
     if(name)break;
    }
    if(name)fail[name]??=[x,y,z].map(v=>+v.toFixed(2));
   }
  }
 }
 return {n,metres:+metres.toFixed(2),fail};
}
