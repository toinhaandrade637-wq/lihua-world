// Canvas fallback for remote desktops and browsers with no hardware 3D. A depth
// buffer and near-plane clipping keep the same coordinate system and occlusion.
// Materials use diffuse lighting and sky fill here. Cinematic stills use WebGL.
class CanvasEngine{
 constructor(canvas){
  this.ctx=canvas.getContext('2d',{alpha:false});
  this.leaves=[256,256,leafMap()];this.software=true;
 }
 async setScene(scene,key,additional){
  if(this.source!==scene){
   this.maps=await Promise.all(scene.maps.map(decodeMap));
   this.source=scene;
  }
  const mask=1<<scene.keys.indexOf(key);
  const input=scene.nodes.filter(o=>o.mask&mask).concat(additional);
  this.key=key;this.meshes=groupMeshes(input);
  this.stats={objects:input.length,triangles:input.reduce((n,o)=>n+o.indices.length/3,0),batches:this.meshes.length};
  // Cull the small components independently and cache one lower detail index stream.
  this.small=input.map(o=>({...o,...bounds(o.vertices),cheap:this.cluster(o)}));
  this.space=new Float32Array(24+8*input.reduce((n,o)=>max(n,o.vertices.length/8),0));
 }
 cluster(o){
  const v=o.vertices,I=o.indices;
  if(o.group==='track'||I.length<6200||o.mat.tex>=0||o.mat.kind===6)return I;
  const map=new Map(),ids=new Uint32Array(v.length/8);
  const cell=clamp(bounds(v).radius/24,.016,.22);
  for(let k=0;k<ids.length;k++){
   let i=k*8,id=Math.round(v[i]/cell)*1e8+Math.round(v[i+1]/cell)*1e4+Math.round(v[i+2]/cell);
   if(!map.has(id))map.set(id,k);
   ids[k]=map.get(id);
  }
  let n=0;const out=new Uint32Array(I.length);
  for(let i=0;i<I.length;i+=3){
   let a=ids[I[i]],b=ids[I[i+1]],c=ids[I[i+2]];
   if(a!==b&&b!==c&&c!==a){out[n++]=a;out[n++]=b;out[n++]=c}
  }
  return out.subarray(0,n);
 }
 draw(camera,w,h,s){
  const {eye,to,fov}=camera,[right,up,front]=axes(eye,to);
  this.scale=h*.5/Math.tan(fov*PI/360);this.W=w;this.H=h;
  this.night=s.light>=2;this.amber=s.light===1;this.wet=s.light===3;this.indoor=areaRoom(this.key);
  this.sun=unit(this.amber?[-1,.41,.32]:[-.73,-.64,.94]);this.eye=eye;this.high=s.cutZ??1e4;
  const {night,amber}=this;
  function areaRoom(k){return k.startsWith('home')||k.startsWith('child')}
  if(this.image?.width!==w||this.image?.height!==h){
   this.image=this.ctx.createImageData(w,h);this.depth=new Float32Array(w*h);
   this.out=new Uint32Array(this.image.data.buffer);
  }
  this.depth.fill(0);
  const sky=night?[13,28,62]:amber?[79,119,161]:[61,129,192];
  const hz=this.hz=night?[71,92,132]:amber?[255,208,155]:[208,226,233];
  for(let i=0;i<h;i++){
   const k=clamp(1.08-front[2]*1.34-(.5*h-i)*up[2]/this.scale*1.34);
   const r=mix(sky[0],hz[0],k)|0,g=mix(sky[1],hz[1],k)|0,b=mix(sky[2],hz[2],k)|0;
   this.out.fill(0xff000000+(b<<16)+(g<<8)+r,i*w,(i+1)*w);
  }
  // During motion in a room, omit far-off geometry beyond the local site.
  // The high quality pass restores all distant silhouettes when motion stops.
  const indoor=(eye[0]>51&&eye[0]<75&&eye[1]>65&&eye[1]<89&&eye[2]<-1.6)||
   (eye[0]>1.6&&eye[0]<10.56&&eye[1]>66.6&&eye[1]<76.42&&eye[2]>-.86&&eye[2]<2.34);
  const pl=planes(matmul(projection(fov,w/h,.055,1400),view(eye,to)));
  const active=o=>!(s.hide||[]).includes(o.group)&&!(s.cut&&o.roof)&&!(s.hide?.includes('glass')&&o.mat.kind===1)&&(!s.solo||o.group==='pod')&&(!s.seats||o.seat);
  const place=o=>{o.delta=pose(o,s,eye);o.at=plus(o.center,o.delta);return o};
  this.active=this.meshes.filter(active).map(place);
  const visible=[];
  for(const o of this.small){
   if(!active(o))continue;
   const at=plus(o.center,place(o).delta),dist=o.distance=length3(minus(at,eye));
   if(!s.quality&&indoor&&dist-o.radius>47)continue;
   if(o.limit&&dist>o.limit||at[2]-o.radius>this.high||dist>2&&o.radius*this.scale/dist<(s.quality?1.2:2.1))continue;
   if(pl.every(a=>dot(a,at)+a[3]>=-o.radius))visible.push(o);
  }
  visible.sort((a,b)=>a.mat.kind===1?(b.mat.kind===1?b.distance-a.distance:1):b.mat.kind===1?-1:a.distance-b.distance);
  const T=this.space,near=.055;
  for(const o of visible){
   const vector=minus(o.delta,eye),v=o.vertices,I=o.distance>8||!s.quality?o.cheap:o.indices;
   const m=this.mat=o.mat;
   this.map=m.bitmap||this.maps[m.tex]||(m.kind===6?this.leaves:null);
   const [px,py,pz]=vector;
   const [rx,ry,rz]=right,[ux,uy,uz]=up,[fx,fy,fz]=front;
   for(let i=0;i<v.length;i+=8){
    const x=v[i]+px,y=v[i+1]+py,z=v[i+2]+pz,d=x*fx+y*fy+z*fz;
    const a=x*rx+y*ry+z*rz,b=x*ux+y*uy+z*uz;
    T[i]=a;T[i+1]=b;T[i+2]=d;T[i+3]=v[i+2]+o.delta[2];T[i+4]=v[i+6];T[i+5]=v[i+7];
    T[i+6]=a*this.scale/d+w*.5;T[i+7]=h*.5-b*this.scale/d;
   }
   for(let i=0;i<I.length;i+=3){
    const a=I[i]*8,b=I[i+1]*8,c=I[i+2]*8;
    if(T[a+2]>near&&T[b+2]>near&&T[c+2]>near&&(
     (T[a+6]<0&&T[b+6]<0&&T[c+6]<0)||(T[a+6]>=w&&T[b+6]>=w&&T[c+6]>=w)||
     (T[a+7]<0&&T[b+7]<0&&T[c+7]<0)||(T[a+7]>=h&&T[b+7]>=h&&T[c+7]>=h)))continue;
    if(T[a+3]>this.high&&T[b+3]>this.high&&T[c+3]>this.high)continue;
    if(T[a+2]<near||T[b+2]<near||T[c+2]<near){
     if(T[a+2]<near&&T[b+2]<near&&T[c+2]<near)continue;
     const poly=[a,b,c],out=[];
     for(let j=0;j<3;j++){
      const A=poly[j],B=poly[(j+1)%3],z0=T[A+2],z1=T[B+2];
      if(z0>=near)out.push(A);
      if((z0>=near)!==(z1>=near)){
       const idx=v.length+j*8,u=(near-z0)/(z1-z0);
       for(let q=0;q<6;q++)T[idx+q]=mix(T[A+q],T[B+q],u);
       T[idx+6]=T[idx]*this.scale/near+w*.5;T[idx+7]=h*.5-T[idx+1]*this.scale/near;out.push(idx);
      }
     }
     this.triangle(out[0],out[1],out[2],v,a,b,c);
     if(out.length===4)this.triangle(out[0],out[2],out[3],v,a,b,c);
    }else this.triangle(a,b,c,v,a,b,c);
   }
  }
  if(s.quality)this.edgePass();
  this.ctx.putImageData(this.image,0,0);
 }
 triangle(a,b,c,v,i,j,k){
  const t=this.space,w=this.W,h=this.H;
  const ax=t[a+6],ay=t[a+7],bx=t[b+6],by=t[b+7],cx=t[c+6],cy=t[c+7];
  const x0=max(0,Math.ceil(min(ax,bx,cx))),x1=min(w-1,Math.floor(max(ax,bx,cx)));
  if(x0>x1)return;
  const y0=max(0,Math.ceil(min(ay,by,cy))),y1=min(h-1,Math.floor(max(ay,by,cy)));
  if(y0>y1)return;
  const den=(by-cy)*(ax-cx)+(cx-bx)*(ay-cy);if(abs(den)<.035)return;
  const X=(by-cy)/den,Y=(cx-bx)/den,U=(cy-ay)/den,V=(ax-cx)/den;
  const za=1/t[a+2],zb=1/t[b+2],zc=1/t[c+2];
  const m=this.mat,col=m.col,kind=m.kind,tex=this.map;
  let nx=v[i+3]+v[j+3]+v[k+3],ny=v[i+4]+v[j+4]+v[k+4],nz=v[i+5]+v[j+5]+v[k+5];
  let inv=1/(sqrt(nx*nx+ny*ny+nz*nz)||1);
  if(nx*(this.eye[0]-v[i])+ny*(this.eye[1]-v[i+1])+nz*(this.eye[2]-v[i+2])<0)inv=-inv;
  nx*=inv;ny*=inv;nz*=inv;
  const sun=max(0,nx*this.sun[0]+ny*this.sun[1]+nz*this.sun[2]);
  let q=kind===4?2.48:kind===10?1.2:this.indoor?.79+.18*sun+.075*nz:this.night?.39+.16*sun+.09*nz:.61+.51*sun+.13*nz;
  let red=col[0]*255*q,green=col[1]*255*q,blue=col[2]*255*q;
  if(this.amber){red*=1.12;green*=.95;blue*=.84}
  if(this.night&&kind!==4){red*=.82;blue*=1.22}
  if(kind===2||kind===1){const p=.52-.43*ny+.12*nz;red+=p*35;green+=p*54;blue+=p*66}
  const zbuf=this.depth,buf=this.image.data;
  let opacity=kind===1?clamp(col[3],.19,.46):1;
  for(let y=y0;y<=y1;y++){
   let A=X*(x0-cx)+Y*(y-cy),B=U*(x0-cx)+V*(y-cy);
   for(let x=x0,p=y*w+x;x<=x1;x++,p++,A+=X,B+=U){
    const C=1-A-B;if(A<-.00001||B<-.00001||C<-.00001)continue;
    const ia=A*za,ib=B*zb,ic=C*zc,z=ia+ib+ic;
    if(z<=zbuf[p]||ia*t[a+3]+ib*t[b+3]+ic*t[c+3]>z*this.high)continue;
    let R=red,G=green,L=blue;
    if(tex||kind===2){
     const u=(ia*t[a+4]+ib*t[b+4]+ic*t[c+4])/z,vv=(ia*t[a+5]+ib*t[b+5]+ic*t[c+5])/z;
     if(tex){
      const W=tex[0],H=tex[1],T=tex[2],at=4*(clamp(Math.floor(vv*H),0,H-1)*W+clamp(Math.floor(u*W),0,W-1));
      if(T[at+3]<56)continue;
      R*=T[at]/255;G*=T[at+1]/255;L*=T[at+2]/255;
     }else{
      const cell=(Math.floor(u)*17+Math.floor(vv)*89)%71;
      if(this.night&&cell>52){R+=157;G+=112;L+=76}
      if(vv%1>.75||u%1<.028){R*=.64;G*=.72;L*=.8}
     }
    }
    if(this.night&&!this.indoor){
     const px=(ia*v[i]+ib*v[j]+ic*v[k])/z,py=(ia*v[i+1]+ib*v[j+1]+ic*v[k+1])/z;
     const shop=1/(1+.36*((px+26)**2+(py-29)**2));
     const hall=1/(1+.017*px**2+.011*(py-65)**2);
     const q=shop*4.1+hall*1.34;
     R+=q*(53+.32*R);G+=q*(29+.21*G);L+=q*(8+.07*L);
    }
    const fog=clamp((1/z-12)*.00212,0,.93);
    R=mix(R,this.hz[0],fog);G=mix(G,this.hz[1],fog);L=mix(L,this.hz[2],fog);
    const index=p*4;
    if(opacity===1)zbuf[p]=z;
    buf[index]=mix(buf[index],R,opacity);buf[index+1]=mix(buf[index+1],G,opacity);buf[index+2]=mix(buf[index+2],L,opacity);
   }
  }
 }
 edgePass(){
  const d=this.depth,out=this.image.data,w=this.W;
  for(let i=w*3+3;i<d.length-w*3-3;i++){
   const v=d[i];if(v<.005)continue;
   let s=0;
   for(let k of [-3,3,-3*w,3*w]){
    const diff=(d[i+k]-v)/v;
    if(diff>.008&&diff<.22)s+=.073;
   }
   if(s>0)for(let j=0;j<3;j++)out[i*4+j]*=1-s;
  }
 }
}
