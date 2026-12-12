// Curvilinear waterfront, stepped skyline, distant terrain and public landscape.
function skyline(put){
 const rand=rng(3027),G=-4.935;
 const boundary=(a,d=0,z=G)=>[(147+d)*cos(a)+3,57+(119+d)*sin(a),z];
 let land=new Shape().disk(3,57,G,147,119,3.2,144);
 put('shore • island',land,earth);
 const quay=new Shape(),rail=new Shape(),liner=new Shape();
 quay.grid(160,1,(u,v)=>boundary(TAU*u,-4.2*v,G+.08));
 quay.grid(160,1,(u,v)=>boundary(TAU*u,.12,G+.34-3*v));
 rail.grid(160,1,(u,v)=>boundary(TAU*u,.16,G+.08+.06*v));
 liner.grid(160,1,(u,v)=>boundary(TAU*u,-4.7-.22*v,G+.085));
 put('shore • promenade',quay,ivory);put('shore • marker',rail,gold);put('shore • curb',liner,basalt);
 put('estuary',new Shape().box([0,0,-7.48],[2700,2700,.4]),water);
 const pal=[facade,teal,paint('slate',0x46586d,2),paint('coast',0x5b727f,2),paint('azure',0x4b6e82,2)];
 function spire(id,x,y,z,h,w,tilt,k,near){
  const base=rand()*TAU,rot=(rand()-.5)*1.27,ny=near?26:9,n=near?42:18;
  const f=(u,t,d=0)=>{
   const a=TAU*u,r=base+rot*t,R=w*(1-.33*t**1.26+.1*sin(PI*2*t)),aa=cos(a),bb=sin(a);
   const fac=1/sqrt(sqrt(aa**4+bb**4));
   let X=(R+d)*aa*fac,Y=(.66*R+d)*bb*fac;
   return [x+tilt*t**1.7+cos(r)*X-sin(r)*Y,y+cos(r)*Y+sin(r)*X+3*t,z+h*t+pow(t,6)*w*.38*sin(a)];
  };
  const wall=new Shape().grid(n,ny,(u,t)=>f(u,t),max(12,Math.round(w*2.1)),Math.round(h/3.85));
  const trim=new Shape(),ledge=new Shape();
  trim.grid(n,1,(u,v)=>blend(f(u,1,.13),[x+tilt,y+3,z+h-.3],.999*v));
  for(let j=0;j<(near?3:1);j++){
   const t0=j*.333,w0=(.065+.035*rand());
   trim.grid(near?6:2,ny,(u,t)=>f(t0+u*w0+.042*sin(PI*t),t,.24+w*.09*sin(u*PI)));
  }
  trim.grid(n,1,(u,t)=>f(u,.974+.026*t,.15));
  if(near){
   for(let j=1;j<h/4;j++){
    const frac=j/Math.ceil(h/4);
    if(j%6===0)ledge.sweep(n,u=>[[0,.03],[0,1.05],[.55,1.05],[.55,.03]].map(([dh,r])=>f(u,frac+dh/h,r)));
    else ledge.grid(n,1,(u,v)=>f(u,frac+v*.13/h,.13));
   }
   const pad=new Shape().disk(x,y,z+4,w*1.31,w*1.19,4.1,40);
   put('city • podium '+id,pad,basalt);
   ledge.disk(x,y,z+4.2,w*1.36,w*1.26,.42,40);
  }
  put('city • glazing '+id,wall,pal[k%pal.length]);put('city • crest '+id,trim,near||k%3?ivory:silver);
  put('city • balconies '+id,ledge,silver,'district',false,420);
 }
 const sites=[[-98,55,63,13,9],[-79,109,33,11,-6],[-58,139,24,9,6],[-31,148,34,11,1],
  [93,92,29,12,-7],[103,47,39,11,7],[69,-29,48,9,11],[40,-39,27,9,-3],[-66,-27,43,9,7],[-98,12,36,9,-5]];
 sites.forEach(([x,y,h,w,t],i)=>spire(i,x,y,G,h,w,t,i,true));
 for(let i=0;i<59;i++){
  const a=i*2.39996,r=338+rand()*172;
  const x=cos(a)*r,y=54+sin(a)*r;
  spire('d'+i,x,y,-7.62,15+rand()**2*67,9+rand()*11,rand()*23-10,i,false);
 }
 for(let k=0;k<3;k++){
  const R=460+k*165;
  let ridge=new Shape().grid(320,8,(u,v)=>{
   const a=TAU*u,h=30+25*k+19*sin(6*a+k)+13*sin(14*a)+5*sin(33*a+k)+2*sin(61*a);
   return [(R+v*100)*cos(a),(R+v*100)*sin(a),-10+h*v+v*6*sin(77*a+2*v)];
  }); put('horizon '+k,ridge,hill);
 }
 // The south concourse is a pierced arch, set well behind the shuttle.
 let arch=new Shape(),cove=new Shape(),transom=new Shape();
 const af=(t,s,d)=>[1+cos(t*PI)*(22+s),-39+d+5*sin(t*PI),G+(54+s)*sin(t*PI)];
 for(let s of [-1,1]){
  arch.sweep(88,t=>[[-3,-.55],[3,-.55],[3,.55],[-3,.55]].map(([d,h])=>af(t,d,3.6*s+h)));
  cove.grid(88,1,(t,v)=>af(t,-3.05,3.6*s+v*.28));
 }
 transom.grid(88,2,(t,v)=>af(t,-2.47,-3.45+6.9*v));
 for(let i=0;i<58;i++)arch.rod(af(i/58,-2.7,-3.25),af(i/58,-2.7,3.25),.083);
 put('city • Meridian',arch,shell);put('city • Meridian inner',transom,facade);put('city • Meridian light',cove,gold);
 const viaduct=new Shape(),guide=new Shape(),columns=new Shape();
 const over=(t,d,h)=>[410*t,194+22*sin(PI*t*1.6)+d,8.5+7*t+4*sin(t*PI)+h];
 viaduct.sweep(110,u=>[[-3,0],[3,0],[2.4,1],[-2.4,1]].map(([d,h])=>over(2*u-1,d,h)));
 guide.grid(120,1,(u,v)=>over(2*u-1,-3.01,.6+v*.17));
 for(let i=-11;i<=11;i++){
  const p=over(i/11,0,0);
  columns.rod([p[0],p[1],-7.5],p,1.3,.86);
  for(let s of [-1,1])columns.rod(plus(p,[0,0,-5]),plus(p,[5*s,0,.25]),.89,.54);
 }
 put('city • north line',viaduct,ivory,'track');put('city • north marker',guide,white,'track');put('city • north supports',columns,silver,'track');
}
function gardens(put){
 const rand=rng(1958),G=-4.805;
 const leafMats=[0x557641,0x91a250,0x426a4e,0x709344,0xc46f2b,0x84913c,0x345d39].map((c,i)=>paint('foliage '+i,c,6));
 const grasses=[0x446a3c,0x628345,0x92a14c].map((c,i)=>paint('leaves '+i,c,7));
 // Build branch forks and non-coplanar compound leaf sprays with a deterministic seed.
 function tree(x,y,h,r,k=0,close=true,z=G){
  const wood=new Shape(),leaves=[new Shape(),new Shape(),new Shape()];
  let id=x.toFixed(1)+' '+y.toFixed(1),a=rand()*TAU;
  const root=[x,y,z-.12],fork=[x+.06*h*cos(a),y+.05*h*sin(a),z+.38*h];
  wood.rod(root,fork,.032*h,.020*h);
  for(let i=0;i<7;i++){
   let az=a+i*2.39996,b=(.6+rand()*.34)*(1-i*.063);
   const tip=plus(fork,[r*cos(az)*b,r*sin(az)*b,h*(.17+i*.054)]);
   const joint=plus(blend(fork,tip,.55),[.18*cos(a),.2*sin(a),-.22]);
   wood.rod(fork,joint,.017*h,.011*h,6);wood.rod(joint,tip,.012*h,.004*h,5);
   for(let j=0;j<(close?6:3);j++){
    const th=j*2.4+az;
    const p=plus(tip,[cos(th)*r*.3,sin(th)*r*.31,h*(rand()*.27-.085)]);
    if(close)wood.rod(joint,p,.006*h,.002*h,4);
    for(let s=0;s<(close?10:6);s++){
     let ang=rand()*TAU,sz=r*(.20+.155*rand())*(close?1:1.45),b=rand()*.76+.28;
     let c=plus(p,[sz*.77*cos(ang),sz*.77*sin(ang),sz*(rand()-.32)]);
     let normal=unit([cos(ang)*b,sin(ang)*b,.055+.59*rand()]);
     let u=times([-sin(ang),cos(ang),0],sz),v=times(unit(cross(normal,u)),sz*(.88+rand()*.35));
     let l=leaves[min(2,Math.floor((c[2]-z)/h*2.42+rand()-.77))]||leaves[0];
     l.quad(minus(minus(c,u),v),plus(minus(c,v),u),plus(plus(c,u),v),plus(minus(c,u),v),normal);
    }
   }
  }
  put('trunk '+id,wood,bark,'garden');
  leaves.forEach((s,i)=>put('tree '+id+' '+i,s,leafMats[(k===4?[0,4,4]:k===2?[6,2,3]:[6,0,k||3])[i]],'garden'));
 }
 function border(x,y,rx,ry,base=G,density=85){
  const foliage=[new Shape(),new Shape(),new Shape()];
  for(let j=0;j<density;j++){
   let s=sqrt(rand()),a=rand()*TAU;
   const o=[x+s*rx*cos(a),y+s*ry*sin(a),base-.065],scale=.37+rand()**2*.82,b=rand()*6;
   for(let i=0;i<8;i++){
    let th=i*2.4+b,g=scale*(.43+.5*rand()),d=g*(.35+rand()*.72),w=g*(.05+rand()*.105);
    const tip=plus(o,[d*cos(th),d*sin(th),g*(.38+rand()*.76)]);
    const m=plus(blend(o,tip,.51),[0,0,g*.25]);
    const off=[-sin(th)*w,cos(th)*w,0];
    foliage[j%3].quad(o,plus(m,off),tip,minus(m,off),unit([cos(th),sin(th),.65]));
   }
  }
  foliage.forEach((s,i)=>put('botanical border '+x,s,grasses[i],'garden',false,168));
 }
 for(const [x,y,h,r,k,a,b] of [[-11.25,46.86,5.85,2.15,2,2.16,2.11],[11,43.6,7.6,3.6,1,5.9,4.9],[-34.6,46.7,5.76,2.27,1,2.6,3.5],[38,34.5,8.7,3.8,3,5.1,3.1],[-44,31,7,4,2,4.3,3.6],[-31.4,36.3,8.5,4.65,1,2.8,2.1]]){
  tree(x,y,h,r,k,true,x===-31.4?G:-4.46);border(x,y,a,b,x===-31.4?G:-4.46,170);
 }
 const islands=[[-56,51,7,9],[-77,100,5,10],[83,50,8,19],[93,117,7,10],[-28,10,4,2.5],[26,10,5.3,4],[-48,-8,9,4],[48,-8,7,5],[-73,8,11,6],[5,145,16,11],[32,144,5,6],[-15,118,6,3],[-47,119,15,10],[84,78,3.7,12],[26,48,3.5,2]];
 for(const [x,y,w,h] of islands){
  put('island '+x,new Shape().disk(x,y,-4.71,w,h,.39,44),moss,'garden');
  border(x,y,w*.88,h*.85,-4.67,75);
  for(let j=0;j<max(2,min(9,w*h/12));j++){
   let t=j*2.4,r=.68*sqrt(rand());
   tree(x+cos(t)*r*w,y+sin(t)*r*h,4.5+rand()*6,2+rand()*2.9,j===3?4:j%3,abs(x)<50&&j<3,-4.74);
  }
 }
 for(let i=0;i<56;i++){
  let a=i*TAU/56;
  if(abs(57+106*sin(a))<8)continue;
  tree(3+135*cos(a),57+106*sin(a),5+rand()*6,3+rand()*2,i%4,false,-4.89);
 }
 // A reflecting garden on the east and west, well clear of the central route.
 for(const [x,y,w,h] of [[66,41,8,12],[-67,69,5.6,30],[-6,130,14,4.3]]){
  put('reflecting edge '+x,new Shape().disk(x,y,-4.734,w+.5,h+.5,.32,88),ivory,'garden');
  put('reflecting pool '+x,new Shape().disk(x,y,-4.71,w,h,.07,88),water,'garden');
 }
 const pathLights=new Shape(),pole=new Shape(),seat=new Shape(),slab=new Shape();
 for(const [x,y] of [[-24,39],[-10,42],[3,45],[13,33],[22,24],[-27,24],[-34,37.5],[32,55],[20,87],[-42,63],[15,54],[-11,55]]){
  pole.rod([x,y,-4.88],[x+.24,y,-1.23],.092,.055);
  pole.box([x+.49,y,-1.22],[.84,.15,.12]);
  pathLights.box([x+.53,y,-1.29],[.68,.14,.04]);
 }
 for(const [x,y,angle] of [[-12.1,42.4,.74],[6.4,47.95,.65],[13,38.2,.25],[-29.2,47,1.4],[-34,34,0],[37.4,39.6,0]]){
  for(let i=-2;i<=2;i++)seat.box([x-.13*i*sin(angle),y+.13*i*cos(angle),-4.33],[2.76,.114,.065],angle);
  slab.box([x,y,-4.6],[2.33,.46,.52],angle);
 }
 put('walkway benches',seat,timber);put('bench bases',slab,basalt);put('lighting posts',pole,silver);put('walkway lamps',pathLights,white);
}
function campus(){
 const {put,list}=builder();skyline(put);gardens(put);research(put);pavilions(put);wayfinding(put);services(put);galleryFitout(put);fitShuttle(put);
 installPassages('campus',put);fitResearch(put);fitMuseum(put);
 return list.map(o=>o.name.startsWith('research •')?translateNode(o,LAYOUT.research):o.name.startsWith("pod_headlamp")?{...o,move:"pod"}:o);
}
