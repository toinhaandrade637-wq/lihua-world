// The research centre has one tapering core and a hollow, occupied orbital gallery.
function research(put){
 const core=(a,z,e=0)=>{
  let t=clamp((z-1)/61),r=1-.33*t**1.55+.048*sin(t*PI*2),d=a+.68*t;
  let x=13*r*cos(a),y=9.35*r*sin(a);
  return [43-5*t*t+x*cos(.63*t)-y*sin(.63*t)+e*cos(d),77+2*t+x*sin(.63*t)+y*cos(.63*t)+e*sin(d),z];
 };
 let wall=new Shape(),ledges=new Shape(),lights=new Shape(),crown=new Shape(),ribs=new Shape();
 const band=(s,f,z,d,e,w,n=88)=>s.sweep(n,u=>[[z,e],[z,e+w],[z+d,e+w],[z+d,e]].map(([h,l])=>f(u*TAU,h,l)));
 wall.grid(104,44,(u,v)=>core(u*TAU,1.1+v*59.4),35,15);
 for(let i=0;i<16;i++){
  const z=1.1+i*3.96;
  band(ledges,core,z,.22,-.05,.43);
  if(i===5||i===11||i===15)band(lights,core,z-.11,.085,.03,.21);
 }
 for(let k=0;k<72;k++){
  const a=k*TAU/72;
  ribs.grid(1,24,(u,v)=>core(a+.005*u,1.1+59.4*v,.045));
 }
 for(const [a,w,tw,side] of [[-1.26,.33,1.05,1],[1.72,.53,1.42,1],[-2.93,.35,.92,-1],[.04,.16,1.18,1]]){
  function fin(t,u,d){
   const h=1.05+59.6*t+t**8*(4+4*cos(a+.89+u*w));
   return core(a+tw*t-.24*sin(t*PI)+u*w*(.74+.65*cos(PI*t)**2),h,d+.52*sin(PI*(u+1)*.5)+.6*sin(t*PI)**2);
  }
  crown.grid(16,56,(u,t)=>fin(t,2*u-1,.6));
  for(let s of [-1,1]){
   crown.grid(2,48,(u,t)=>fin(t,s,-.14+.76*u));
   if(s===side)lights.grid(1,48,(u,t)=>fin(t,s,.12+u*.1));
  }
  crown.grid(16,2,(u,t)=>fin(1,2*u-1,-.14+t*.76));
 }
 crown.grid(96,6,(u,v)=>core(u*TAU,60.48+v*(4+4*cos(u*TAU+.89)),.28));
 crown.grid(96,2,(u,v)=>core(u*TAU,64.48+4*cos(u*TAU+.89),.28-1.55*v));
 const cap=new Shape().grid(96,1,(u,v)=>blend(core(u*TAU,60.53,.1),[38,79,60.53],v*.999));
 for(let i=0;i<3;i++)cap.rod([37+i*1.1,78,61],[37+i*1.1,78,69.4-i*2.05],.15,.055);
 put('research • core',wall,facade);put('research • floor ribbons',ledges,silver);
 put('research • pressure fins',crown,shell);put('research • mullions',ribs,basalt);
 put('research • upper terrace',cap,basalt);
 // The storeys follow the rotating outer profile. Floor 1 is the staffed podium.
 // Storeys 2–16 describe structure and lease depth, without inventing story rooms.
 const slabs=new Shape(),columns=new Shape(),serviceCore=new Shape(),trim=new Shape();
 for(let floor=2;floor<=16;floor++){
  const z=floorZ(floor),h=z+3.96,mid=[42.2,77.6,z];
  for(let d of [0,-.23])slabs.grid(80,1,(u,v)=>blend(core(u*TAU,z+d,-.18),plus(mid,[0,0,d]),v*.99999));
  slabs.grid(80,1,(u,v)=>core(u*TAU,z-.23*v,-.17));
  for(let i=0;i<12;i++){
   const a=i*TAU/12;
   columns.rod(core(a,z,-1.25),core(a,h,-1.25),.17,.17,10);
  }
  for(let side of [-1,1]){
   trim.box([42.2+side*1.12,75.18,z+1.16],[1.47,.05,2.32]);
   columns.box([42.2+side*1.12,75.146,z+1.16],[.042,.034,2.32]);
  }
  trim.box([42.2,75.13,z+2.58],[4.3,.1,.13]);
 }
 serviceCore.box([42.2,77.6,30.88],[5.72,4.78,59.4]);
 put('research • floor plates',slabs,tile);put('research • riser',serviceCore,shell);
 put('research • service bays',trim,basalt);put('research • perimeter posts',columns,silver);
 const rot=.34;
 function orbit(a,h,e){
  let z=22.68;
  let x=(24+e)*cos(a),y=(18+e)*sin(a);
  return [43+x*cos(rot)-y*sin(rot),77+x*sin(rot)+y*cos(rot),z+h];
 }
 // The hollow centre, both glazing faces and lower edge can all be seen from beneath.
 let deck=new Shape(),under=new Shape(),skin=new Shape(),truss=new Shape(),strut=new Shape();
 for(let z of [-2.1,1.8]){
  band(deck,orbit,z,.40,-4.6,6.1,144);
  band(lights,orbit,z+.12,.096,1.49,.04,144);
 }
 for(let r of [1,-4.2]){
  const gap=r<0?.092:0;
  skin.grid(144,1,(u,v)=>orbit(-2.13+gap+u*(TAU-2*gap),-1.7+3.51*v,r),76,1);
  for(let i=0;i<96;i++)if(abs(i*TAU/96-TAU+2.13)>gap)truss.rod(orbit(i*TAU/96,-1.76,r+.02),orbit(i*TAU/96,1.9,r+.02),.052,.052,5);
 }
 under.grid(144,8,(u,v)=>orbit(u*TAU,-2.08-.68*sin(v*PI),-4.45+v*5.6));
 for(let i=0;i<5;i++){
  let a=i*TAU/5+.67;
  strut.sweep(28,u=>[[-1,-.31],[1,-.31],[1,.31],[-1,.31]].map(([s,h])=>{
   let p=core(a-.55+s*.22,10+.58*h,.1),q=orbit(a+s*.05,-2.23+h,-1.7);
   let r=blend(p,q,u); r[2]+=-1.5*sin(u*PI)+h*(1-u);return r;
  }));
  strut.sweep(14,u=>[[-1,0],[1,0],[1,.62],[-1,.62]].map(([s,h])=>{
   let q=orbit(a+s*.08,-1.86+h,-4.32);
   return blend(core(a-.29+s*.14,q[2],-.6),q,u);
  }));
 }
 let sail=new Shape(),sailTrim=new Shape();
 {
  const tip=(u,t,d)=>orbit(TAU*u,1.94+2.65*sin(TAU*u+.75)+d,1.4+t*1.8);
  sail.grid(144,4,(u,v)=>tip(u,v,-v*.4));sail.grid(144,1,(u,v)=>tip(u,1,-.4-v*.48));
  sailTrim.grid(144,1,(u,v)=>tip(u,1.01,-.48-v*.091));
 }
 put('research • solar shield',sail,ivory);put('research • sail trim',sailTrim,gold);
 put('research • annular gallery',skin,air);put('research • ring beams',deck,ivory);
 put('research • load transfer',strut,shell);put('research • gallery soffit',under,basalt);
 put('research • gallery frames',truss,silver);put('research • beacon course',lights,gold);
 // The inherited curtain wall uses a rounded rectangle. Give its corners a
 // matching slab and roof instead of cutting through the eastern office.
 const profile=a=>Math.sign(a)*abs(a)**.69;
 const base=(a,z,e)=>[43+(25.16+e)*profile(cos(a)),77+(12.16+e)*profile(sin(a)),z];
 const cornice=new Shape(),lobby=new Shape(),trimLight=new Shape(),work=new Shape(),top=new Shape();
 band(cornice,base,.95,.7,-2.05,2.54,136);
 for(let z of [.94,1.18])cornice.grid(136,1,(u,v)=>blend(base(u*TAU,z,.06),[43,77,z],v*.9999));
 lobby.grid(136,1,(u,v)=>blend(base(u*TAU,-4.845,.03),[43,77,-4.845],v*.9999));
 band(trimLight,base,.88,.071,-.37,.39,136);
 // Information island in the west half of the lobby.
 const desk=(u,d,z)=>[33.76+(4.5+d)*cos(PI*(1.09+.9*u)),77+(2.9+d)*sin(PI*(1.09+.9*u)),z];
 work.sweep(44,u=>[[-.27,0],[.23,0],[.23,.99],[-.27,.99]].map(([d,h])=>desk(u,d,-4.85+h)));
 top.sweep(44,u=>[[-.39,0],[.38,0],[.38,.074],[-.39,.074]].map(([d,h])=>desk(u,d,-3.86+h)));
 trimLight.grid(44,1,(u,v)=>desk(u,.24,-4.69+.03*v));
 for(let i=0;i<3;i++){
  const p=desk(.28+.215*i,0,-3.78);
  top.box(plus(p,[0,0,.25]),[.5,.08,.27],(i-1)*.41);
  top.box(plus(p,[0,0,.07]),[.048,.04,.2]);
 }
 for(let r of [2.8,3.45]){
  trimLight.grid(88,1,(u,v)=>[33.76+r*cos(u*TAU),77+r*sin(u*TAU),-.83+v*.09]);
  for(let i=0;i<4;i++)top.rod([33.76+r*cos(i*PI/2),77+r*sin(i*PI/2),-.82],[33.76+r*cos(i*PI/2),77+r*sin(i*PI/2),.94],.018);
 }
 put('research • podium',cornice,ivory,'district',true);
 put('research • staff entrance',lobby,tile,'rooms');put('research • information',work,timber,'rooms');
 put('research • reception',top,basalt,'rooms');put('research • fascia',trimLight,white,'rooms',true);
 const louvers=new Shape();
 for(let i=0;i<70;i++){
  const a=i*TAU/70;
  if(abs(cos(a))<.17)continue;
  louvers.grid(1,1,(u,v)=>base(a+.008*u,-4.78+5.8*v,.09+.35*u));
 }
 put('research • colonnade',louvers,bronze);
}
function pavilions(put){
 // A cantilever sails over the hall's original front glazing, touching down only at its sides.
 let soffit=new Shape(),skin=new Shape(),frame=new Shape(),line=new Shape(),blades=new Shape();
 const front=(u,v,d=0)=>{
  let t=2*u-1,b=1-t*t;
  let x=-1.92+(18.6+2.55*(1-v)*b)*t;
  let y=mix(54-5.2*b+2.65*sin(t*2.4),67.4,v);
  let h=1.25+9.9*b**.69+2.32*t*b+(.45-v)*2.1*b+2.35*b*sin(PI*v);
  return [x,y,h+d];
 };
 skin.grid(96,19,(u,v)=>front(u,v,.38));
 soffit.grid(96,19,(u,v)=>front(u,v,-.35),36,12);
 for(let side of [0,1]){
  frame.grid(96,1,(u,v)=>front(u,side,-.42+.88*v));
  frame.grid(14,1,(u,v)=>front(side,u,-.42+.88*v));
  // Flared abutments echo the vertical fins on the research tower.
  frame.sweep(36,t=>[[0,0],[1,0],[1,1],[0,1]].map(([z,v])=>{
   const p=front(side,.02+.58*v);
   return [p[0]+(side?1:-1)*(.4*sin(t*PI)+1.05*(z-.5)-.5*t),p[1]-(1-t)*(1.5-2*v),mix(-4.86,p[2]+.44,t)];
  }));
 }
 line.grid(96,1,(u,v)=>front(u,-.002,-.25+v*.095));
 for(let i=1;i<54;i++){
  const t=i/54;
  blades.grid(1,10,(u,v)=>front(t+.0022*u,.018+v*.66,-.39));
 }
 for(let i=0;i<=26;i++){
  const x=-19.44+i*1.35;
  if(abs(x)<2.7||abs(x+13)<1.42||x< -16.8)continue;
  const z=1.42+5.8*max(0,1-((x+1.9)/17.7)**2)**.63;
  blades.box([x,61.69,(z-4.8)/2],[.072,.36,z+4.8]);
 }
 put('museum • swept portico',skin,shell,'rooms',true);put('museum • oak liner',soffit,timber,'rooms',true);
 put('museum • folded edge',frame,ivory,'rooms',true);put('museum • light slit',line,white,'rooms',true);
 put('museum • fins',blades,bronze,'rooms',true);
 const ribs=new Shape(),glassRoof=new Shape();
 const rib=(u,v,h=0)=>{
  const a=u*PI,t=sin(a),q=sin(PI*v);
  return [-1.9+17.9*cos(a),62.3+48.2*v,1.05+9.5*t+q*4.65*t*t+h];
 };
 for(let i=0;i<15;i++)ribs.grid(52,1,(u,v)=>rib(u,(i+.063*v)/14.15,.12));
 for(let s of [0,1]){
  glassRoof.grid(12,42,(u,v)=>rib(.41+.09*(s+u),v,.05));
  skin=new Shape().grid(38,42,(u,v)=>rib(.41*u+.59*s,v));
  put('museum • vault '+s,skin,ivory,'rooms',true);
 }
 put('museum • roof frames',ribs,bronze,'rooms',true);put('museum • light well',glassRoof,teal,'rooms',true);
 const deck=new Shape(),lip=new Shape(),ceiling=new Shape(),ceilLight=new Shape(),shadow=new Shape(),runners=new Shape();
 function wing(u,v,h=0){
  const t=2*u-1,b=max(0,1-t*t);
  return [t*(19.3+2.15*cos(v*PI)),mix(-2.2-1.73*b,15.9+4.1*b,v)+1.12*t,3.25+3.6*b**.74+1.3*b*sin(v*PI)+1.28*sin(t*PI+v*1.65)+h];
 }
 for(let [start,end] of [[0,.43],[.55,1]]){
  const f=(u,v,z)=>wing(u,mix(start,end,v),z);
  deck.grid(84,20,(u,v)=>f(u,v,.35));
  ceiling.grid(84,20,(u,v)=>f(u,v,-.38),40,10);
  for(let k of [0,1]){
   lip.grid(84,2,(u,v)=>f(u,k,-.4+.78*v));lip.grid(16,1,(u,v)=>f(k,u,-.4+.78*v));
   ceilLight.grid(84,1,(u,v)=>f(u,k?-0.002+1.005:-.003,-.26+.07*v));
   shadow.grid(84,1,(u,v)=>f(u,.04+.90*k+v*.016,-.409));
  }
  for(let i=0;i<34;i++){
   let u=(i+.5)/34;
   runners.grid(1,10,(s,t)=>f(u+.002*s,t,-.406));
  }
 }
 const skylight=new Shape().grid(80,4,(u,v)=>wing(u,.43+.12*v,-.05));
 for(let i=0;i<=24;i++)lip.rod(wing(i/24,.43,-.18),wing(i/24,.55,-.18),.08);
 const buttress=new Shape();
 for(let side of [-1,1])for(let y of [4.1,12.48]){
  for(let dir of [-1,1]){
   buttress.sweep(23,u=>[[-1,-1],[1,-1],[1,1],[-1,1]].map(([x,v])=>{
    const p=[side*(15.6+.62*x),y+v*1.12,-4.87];
    const q=wing(.5+side*(dir>0?.48:.305)+x*.018,(y+2.8)/22+v*.044,-.08);
    let a=blend(p,q,u);a[0]+=side*(dir>0?-1.12:1.6)*sin(PI*u);return a;
   }));
  }
 }
 for(let s of [-1,1])for(let r of [4,10]){
  buttress.sweep(30,u=>[[-.18,0],[.18,0],[.18,.5],[-.18,.5]].map(([dx,h])=>
    [s*(r+dx),16+12*u,-.08-4.78*u+.15*sin(PI*u)+h]));
 }
 put('station • split wing',deck,shell,'station',true);put('station • glulam',ceiling,timber,'station',true);
 put('station • fascia',lip,ivory,'station',true);put('station • linear glow',ceilLight,ice,'station',true);
 put('station • negative joint',shadow,inset,'station',true);put('station • ceiling seams',runners,bronze,'station',true);
 put('station • light strip',skylight,glass,'station',true);put('station • tree columns',buttress,ivory,'station');
 // Overhead wayfinding, fixtures and a continuous under-platform skirt.
 const casing=new Shape().box([0,4.2,3.55],[6.24,.26,.94]),cables=new Shape();
 for(const x of [-2.84,2.84])cables.rod([x,4.2,3.97],wing(x/40+.5,.352,-.18),.05);
 for(const s of [-1,1])for(let i=0;i<4;i++)cables.box([s*12.9,2.75+i*2.4,-.58],[1.95,.13,.39]);
 put('station • indicators',casing,basalt,'station');put('station • hangers',cables,silver,'station');
 const rail=new Shape(),trackEdge=new Shape();
 for(let s of [-1,1]){
  const path=(x,dy,z)=>[x,dy-(x< -8?.22*((-x-8)-30*(1-exp((x+8)/30))):0),z];
  rail.sweep(96,u=>[[.78,-.71],[.99,-.6],[.99,-.32],[.78,-.32]].map(([d,h])=>path(u*332-166,s*d,h)));
  trackEdge.grid(96,1,(u,v)=>path(u*332-166,s*1,-.44+.043*v));
 }
 put('transit • track cap',rail,basalt,'track');put('transit • inlay',trackEdge,ice,'track');
}
