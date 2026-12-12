// Mainland research district and the east–west metropolitan corridor.
function skyline(put){
 const rand=rng(3027),G=-4.935;
 put('city • ground',new Shape().box([0,0,G-1],[3200,3200,2]),paint('urban ground',0x888884,0,.92,.02));
 put('forecourt • mineral paving',new Shape().box([3,76,-5.094],[186,164,.4]),paint('slab',0xb3aca0,5,.89,.03));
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
 const sites=[[-98,68,63,13,9],[-79,109,33,11,-6],[-58,139,24,9,6],[-31,148,34,11,1],
  [93,92,29,12,-7],[103,47,39,11,7],[72,-47,63,11,10],[40,-39,27,9,-3],[-65,-44,60,11,7],[-104,26,36,9,-5],[-143,-36,88,16,2],[147,43,84,14,-6],[185,51,51,11,-8],[169,-38,63,12,4],[-162,28,46,10,-3],[-186,-56,52,12,5],[125,-58,36,10,-5],[-127,107,79,12,-4],[147,117,60,12,-7],[101,151,53,13,2]];
 sites.forEach(([x,y,h,w,t],i)=>spire(i,x,y,G,h,w,t,i,true));
 for(let side of [-1,1])for(let i=0;i<18;i++){
  const x=side*(213+i*27),d=i%2?-1:1;
  spire('edge'+side+i,x,avenue(x)+d*(39+rand()*51),G,27+rand()**2*98,9+rand()*8,rand()*11-6,i,false);
 }
 for(let i=0;i<84;i++){
  const a=i*2.39996,r=338+rand()*172;
  const x=cos(a)*r,y=54+sin(a)*r;
  if(abs(avenue(x)-y)<49)continue;
  spire('d'+i,x,y,G,21+rand()**2*101,9+rand()*11,rand()*23-10,i,false);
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
 const islands=[[-56,51,7,9],[-77,100,5,10],[83,50,8,19],[93,117,7,10],[-28,10,4,2.5],[26,10,5.3,4],[-48,-10,9,4],[48,-10,7,5],[-73,11,11,6],[5,145,16,11],[32,144,5,6],[-15,118,6,3],[-47,119,15,10],[84,78,3.7,12],[26,48,3.5,2]];
 for(const [x,y,w,h] of islands){
  put('island '+x,new Shape().disk(x,y,-4.71,w,h,.39,44),moss,'garden');
  border(x,y,w*.88,h*.85,-4.67,75);
  for(let j=0;j<max(2,min(9,w*h/12));j++){
   let t=j*2.4,r=.68*sqrt(rand());
   tree(x+cos(t)*r*w,y+sin(t)*r*h,4.5+rand()*6,2+rand()*2.9,j===3?4:j%3,abs(x)<50&&j<3,-4.74);
  }
 }
 for(let side of [-1,1])for(let i=-17;i<=17;i++){
  const x=i*12.4+rand()*4;
  if(abs(x)<33&&side>0)continue;
  tree(x,avenue(x)+side*(11.4+rand()*2),4.7+rand()*4.3,2.1+rand()*1.4,i%3===0?3:0,false,-4.86);
 }
 for(const [x,y,h,r] of [[45,108,8,2.8],[44,114,7,3],[45,120,9,2.7],[-45.3,56,6.5,2.4],[-46,64.5,5.9,2.3],[-45,71,7.8,2.8]]){
  tree(x,y,h,r,2,true,-4.89);
 }
 // Line both sidewalks to the outlying stations. Stagger tree wells at junctions.
 for(const side of [-1,1])for(const dir of [-1,1])for(let i=0;i<18;i++){
  const x=dir*(222+i*10.7);
  if(i>=6&&i<=10)continue;
  tree(x,avenue(x)+side*11,5.1+rand()*4.7,2.5+rand()*1.35,i%4,false,-4.85);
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
 const {put,list}=builder();skyline(put);corridor(put);gardens(put);research(put);pavilions(put);wayfinding(put);services(put);galleryFitout(put);fitShuttle(put);
 // Preserve the sill under the two fixed panes beside the isolation doorway.
 put('greenhouse • fixed sill',new Shape().box([77,119.6667,-4.71],[.10,4.6666,.30]),brushed,'rooms');
 installPassages('campus',put);fitResearch(put);fitMuseum(put);
 return list.map(o=>o.name.startsWith('research •')?translateNode(o,LAYOUT.research):o.name.startsWith("pod_cabin_seat")?{...o,seat:true}:o.name.startsWith("pod_headlamp")?{...o,move:"pod"}:o);
}

// One landscaped right of way. The rail and the street use the same chainage.
// A station square, two pedestrian bridges and district stops set the scale.
function corridor(put){
 const pavement=new Shape(),road=new Shape(),lines=new Shape(),trim=new Shape(),deck=new Shape();
 const steel=new Shape(),panes=new Shape(),light=new Shape(),hall=new Shape(),rib=new Shape();
 function lane(mesh,d,w,z){
  mesh.grid(512,1,(u,v)=>{
   const [x,y]=guidewayAt((u*1.12-.06)*railLength,d+w*(v-.5));
   return [x,y,z];
  });
 }
 lane(pavement,0,32,-4.816);
 lane(pavement,16.15,10,-4.812);
 for(const s of [-1,1]){
  lane(road,18.1*s,6.5,-4.785);
  for(const edge of [-1,1]){
   lane(lines,18.1*s+edge*3.04,.074,-4.77);
   lane(trim,18.1*s+edge*3.32,.12,-4.748);
  }
  for(let i=-60;i<60;i++){
   const a=guidewayAt(railHalf+i*8,s*18.1),b=guidewayAt(railHalf+i*8+3,s*18.1);
   if(s>0&&abs(i)<2)continue;
   lines.box([(a[0]+b[0])/2,(a[1]+b[1])/2,-4.774],[3,.11,.01],Math.atan2(b[1]-a[1],b[0]-a[0]));
  }
  for(let j=-8;j<=8;j++)lines.box([j*.68,s*18.1,-4.767],[.38,6,.013]);
 }
 for(const d of [-5,5])lane(trim,d,.09,-4.80);
 for(const dir of [-1,1]){
  for(const run of [326,1009]){
   const chain=railHalf+dir*run,[x,y,z]=guidewayAt(chain);
   const a=Math.atan2(...minus(guidewayAt(chain+1),guidewayAt(chain)).slice(0,2).reverse());
   const local=(u,d,h)=>[x+u*cos(a)-d*sin(a),y+u*sin(a)+d*cos(a),z+h];
   for(let s of [-1,1]){
    deck.box(local(0,s*5,-.61),[49,7,1.22],a);
    panes.box(local(0,s*8.3,1.68),[48,.16,3.36],a);
    light.box(local(0,s*1.64,.013),[48,.13,.021],a);
    hall.box(local(0,s*7,-6.78),[34,6,12.4],a);
    for(let i=-3;i<=3;i++)steel.rod(local(i*7.6,s*7.9,0),local(i*7.6,s*7,4.54),.19,.14);
   }
   deck.sweep(40,t=>[[-26,0],[26,0],[26,.48],[-26,.48]].map(([u,h])=>local(u,t*20-10,h+4.085+2.42*sin(PI*t))));
   if(run>900)hall.box(local(dir*20,0,2.37),[7,16,8.18],a);
  }
 }
 function bridge(x1,y1,x2,y2,z,bow){
  const dx=x2-x1,dy=y2-y1,len=hypot(dx,dy);
  const p=(u,d,h)=>{
   const t=d+bow*sin(u*PI);
   return [mix(x1,x2,u)-dy/len*t,mix(y1,y2,u)+dx/len*t,z+h+.84*sin(u*PI)];
  };
  for(const h of [-.91,3.13]){
   deck.sweep(40,u=>[[-3,0],[3,0],[3,h>0?.34:.91],[-3,h>0?.34:.91]].map(([d,b])=>p(u,d,h+b)));
  }
  for(const s of [-1,1]){
   panes.grid(40,1,(u,t)=>p(u,2.71*s,t*3.16),22,1);
   light.grid(40,1,(u,t)=>p(u,3.017*s,-.35+t*.12));
   for(let i=0;i<=20;i++)steel.rod(p(i/20,s*2.72,0),p(i/20,s*2.72,3.2),.052);
  }
 }
 bridge(-143,-36,-104,26,11.2,9);bridge(147,43,169,-38,13.4,-8);
 bridge(-65,-44,-143,-36,15.9,8);bridge(72,-47,125,-58,9.4,7);
 bridge(103,47,147,43,12.5,7);bridge(-98,68,-127,107,13,7);
 // Mixed-use street frontages and lower levels continue below distant towers.
 const base=new Shape(),cornice=new Shape(),shop=new Shape(),bays=new Shape();
 for(const sign of [-1,1])for(const side of [-1,1])for(let k=0;k<18;k++){
  const x=sign*(202+k*24),y=avenue(x)+side*39.7;
  const a=Math.atan2(avenue(x+1)-avenue(x-1),2),z=3.5+2.3*sin(x*.09+side);
  const p=(d,h)=>[x-d*sin(a),y+d*cos(a),h];
  base.box(p(0,(z-5)/2),[25.2,26,z+5],a);
  for(let h of [z,z-2.89,-1.57])cornice.box(p(0,h),[25.7,27,.39],a);
  for(let h of [z-1.46,-3.2])shop.box(p(-side*13.037,h),[24.81,.105,2.43],a);
  for(let t of [-1,1]){
   const pos=p(-side*13.17,(z-5)/2);
   bays.box(plus(pos,[t*10.58*cos(a),t*10.58*sin(a),0]),[.62,.34,z+5],a);
  }
 }
 put('city • frontage',base,basalt);put('city • reveals',cornice,ivory);put('city • shops',shop,teal);put('city • bays',bays,silver);
 // Full-scale spaceflight exhibition annex and an outdoor orbital launcher exhibit.
 const x=4,y=174;
 softBlock(hall,x+31,y+5,-4.94,32,32,41,2.1);
 for(let i=0;i<10;i++)rib.box([x+17+i*3.1,y-11.08,16],[.31,.28,39.2]);
 panes.box([x+31,y-11.27,20],[29,.09,5]);
 put('annex • identity',...nameplate('星舟航天中心','X I N G Z H O U    /    S P A C E   C E N T E R',[x+31,y-11.36,20],24,4.2,0,'#263944'));
 deck.disk(x,y,-3.91,12,12,1.05,56);
 const model=new Shape(),mark=new Shape();
 model.grid(56,36,(u,t)=>{
  const r=4.12*sqrt(1-pow(clamp((t-.82)/.18),2));
  return [x+r*cos(u*TAU),y+r*sin(u*TAU),-3.91+74*t];
 });
 for(const h of [9,44,52])steel.disk(x,y,h,4.15,4.15,1.31,48);
 mark.disk(x,y,55.7,4.14,4.14,.65,48);
 for(const s of [-1,1]){
  const cx=x+s*5.87;
  model.grid(32,18,(u,t)=>{
   const r=1.85*sqrt(1-pow(clamp((t-.77)/.23),2));
   return [cx+r*cos(u*TAU),y+r*sin(u*TAU),-3.91+36*t];
  });
  mark.disk(cx,y,8,1.87,1.87,1.26,32);
  for(const d of [-1,1])rib.box([x+9+s*2,y+6+d*2,23],[.5,.5,55.7]);
 }
 for(let i=0;i<10;i++){
  const z=i*5.6-3;
  rib.box([x+9,y+6,z],[5.17,5.17,.41]);
  mark.rod([x+7,y+4,z],[x+11,y+4,z+5.6],.17);
  if(i%3===0)steel.box([x+5.47,y+4,z],[5,3,.79]);
 }
 put('annex • launcher',model,ivory);put('annex • vermilion',mark,clay);put('annex • ribs',rib,silver);
 put('corridor • annexes',hall,lacquer);put('corridor • decks',deck,ivory);
 put('corridor • balustrades',panes,teal);put('corridor • posts',steel,basalt);
 put('corridor • path',pavement,paint('grit',0xa8a49c,5,.78,.02));
 put('corridor • asphalt',road,paint('asphalt',0x53565b,0,.88,.02));
 put('corridor • markings',lines,ivory);put('corridor • curbs',trim,silver);
 put('corridor • coves',light,gold);
}
