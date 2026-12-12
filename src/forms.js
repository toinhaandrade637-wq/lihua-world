// Parametric surfaces. Gaps in the u/v domain are deliberately open (atria and roof lights).
class Shape{
 constructor(){this.v=[];this.i=[]}
 pt(p,n,u=0,v=0){this.v.push(p[0],p[1],p[2],n[0],n[1],n[2],u,v)}
 face(a,b,c,d){this.i.push(a,b,d,b,c,d)}
 grid(nx,ny,fn,us=1,vs=1){
  const start=this.v.length/8,w=nx+1;
  const pts=[];
  for(let y=0;y<=ny;y++)for(let x=0;x<=nx;x++)pts.push(fn(x/nx,y/ny));
  for(let y=0;y<=ny;y++)for(let x=0;x<=nx;x++){
   const j=x+w*y,k=start+j;
   const du=minus(pts[x<nx?j+1:j],pts[x?j-1:j]),dv=minus(pts[y<ny?j+w:j],pts[y?j-w:j]);
   this.pt(pts[j],unit(cross(du,dv)),us*x/nx,vs*y/ny);
   if(x<nx&&y<ny)this.face(k,k+1,k+w+1,k+w);
  }
  return this;
 }
 quad(a,b,c,d,n=unit(cross(minus(b,a),minus(d,a))),u=1,v=1){
  let j=this.v.length/8;
  this.pt(a,n,0,0);this.pt(b,n,u,0);this.pt(c,n,u,v);this.pt(d,n,0,v);this.face(j,j+1,j+2,j+3);return this;
 }
 box([x,y,z],[a,b,c],ang=0){
  let X=[cos(ang)*a/2,sin(ang)*a/2,0],Y=[-sin(ang)*b/2,cos(ang)*b/2,0],Z=[0,0,c/2];
  for(let [r,u,f] of [[X,Y,Z],[Y,Z,X],[Z,X,Y]])for(let s of [1,-1]){
   const o=plus([x,y,z],times(f,s)),R=times(r,s);
   this.quad(minus(minus(o,R),u),minus(plus(o,R),u),plus(plus(o,R),u),plus(minus(o,R),u));
  }
  return this;
 }
 // Offset a rectangular core by a sphere. The six patches meet with
 // identical normals, even at the compound corners. Optional pitch about Y.
 rounded([x,y,z],[w,d,h],radius,tilt=0,steps=1){
  const r=min(radius,w*.499,d*.499,h*.499),core=[w/2-r,d/2-r,h/2-r];
  const rot=([u,v,k])=>[u*cos(tilt)+k*sin(tilt),v,k*cos(tilt)-u*sin(tilt)];
  const m=steps*2+1;
  const coord=i=>i<=steps?i/steps-1:(i-steps-1)/steps;
  for(let f=0;f<3;f++)for(let side of [-1,1]){
   let start=this.v.length/8;
   for(let j=0;j<=m;j++)for(let i=0;i<=m;i++){
    const a=(f+1)%3,b=(f+2)%3;
    const q=[0,0,0],p=[0,0,0];
    q[f]=side;q[a]=coord(i)*side;q[b]=coord(j);
    p[f]=side*core[f];p[a]=(i<=steps?-1:1)*core[a]*side;p[b]=(j<=steps?-1:1)*core[b];
    const n=unit(q);
    this.pt(plus([x,y,z],rot(plus(p,times(n,r)))),rot(n),i/m,j/m);
    const k=start+j*(m+1)+i;
    if(i<m&&j<m)this.face(k,k+1,k+2+m,k+1+m);
   }
  }
  return this;
 }
 rod(a,b,rad,end=rad,sides=8){
  const k=this.v.length/8,D=minus(b,a),d=unit(D),r=unit(cross(d,abs(d[2])>.98?[1,0,0]:UP)),u=cross(d,r);
  for(let i=0;i<=sides;i++){
   const t=i*TAU/sides,n=plus(times(r,cos(t)),times(u,sin(t)));
   this.pt(plus(a,times(n,rad)),n,i/sides,0);this.pt(plus(b,times(n,end)),n,i/sides,1);
   const j=k+i*2;if(i)this.face(j-2,j,j+1,j-1);
  }return this;
 }
 // Sweep a four-sided section along a curve. Each face keeps its own normals.
 sweep(n,fn){
  const p=Array.from({length:n+1},(_,i)=>fn(i/n));
  for(let i=0;i<4;i++)this.grid(n,1,(u,v)=>p[Math.round(u*n)][(i+v)%4]);
  this.quad(...p[0]);this.quad(...p[n].slice().reverse());return this;
 }
 disk(cx,cy,z,rx,ry,depth,n=56){
  const edge=(u,r,h)=>[cx+rx*r*cos(TAU*u),cy+ry*r*sin(TAU*u),z+h];
  this.grid(n,1,(u,v)=>edge(u,1,-depth*(1-v)));
  for(let h of [0,-depth])this.grid(n,1,(u,v)=>edge(u,v?.0001:1,h));
  return this;
 }
}
const ivory=paint('porcelain',0xeee9df,0,.34,.2),shell=paint('white titanium',0xf5f4ec,0,.28,.36),
 silver=paint('satin alloy',0xa9b7b9,0,.29,.66),bronze=paint('brass',0xc48b52,0,.27,.68),
 basalt=paint('graphite',0x2c4149,0,.32,.45),inset=paint('reveal',0x172a37,0,.43,.24),
 facade=paint('coated curtain',0x315367,2,.22,.52),teal=paint('ocean glass',0x366477,2,.24,.47),
 glass=paint('low iron',0x8fbbc7,1,.13,.2,.27),air=paint('blue glass',0x6798aa,1,.2,.33,.36),
 gold=paint('amber',0xffb258,4),white=paint('opal',0xffebc5,4),ice=paint('ice',0xa7eeff,4),
 timber=paint('teak',0xb17546,8),water=paint('water',0x397a81,3),tile=paint('limestone',0xd9d2bf,5),
 earth=paint('basalt paving',0x718188,5),moss=paint('planting',0x49633a,6),bark=paint('bark',0x654b39),
 hill=paint('ridge',0x567382,9),clay=paint('terracotta',0xc86135);
function builder(){
 const list=[];
 const put=(name,shape,mat,group='district',roof=false,limit=0,move='')=>{
  if(!shape.i.length)return;
  list.push({name,mat,group,roof,limit,move,vertices:new Float32Array(shape.v),indices:new Uint32Array(shape.i)});
 };
 return {put,list};
}
