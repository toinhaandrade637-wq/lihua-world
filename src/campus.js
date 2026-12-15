// The research floor and its promenade share one slab. The inner zone is
// open on four sides, and the outer glazing is the floor's weather enclosure.
function research(put){
 const c=LAYOUT.ring,[Lx,Ly]=LAYOUT.lift;
 const lx=Lx-LAYOUT.research[0],ly=Ly;
 const core=(a,z,e=0)=>{
  let t=clamp((z-1)/61),r=1-.33*t**1.55+.048*sin(t*PI*2),d=a+.68*t;
  let x=13*r*cos(a),y=9.35*r*sin(a);
  return [43-5*t*t+x*cos(.63*t)-y*sin(.63*t)+e*cos(d),77+2*t+x*sin(.63*t)+y*cos(.63*t)+e*sin(d),z];
 };
 const orbit=(a,z,e)=>minus(ringPoint(a,e,z),LAYOUT.research);
 const wall=new Shape(),ledges=new Shape(),lights=new Shape(),crown=new Shape(),ribs=new Shape();
 const band=(s,f,z,d,e,w,n=112)=>s.sweep(n,u=>[[z,e],[z,e+w],[z+d,e+w],[z+d,e]].map(([h,l])=>f(u*TAU,h,l)));
 // A slab runs to the outside of the shaft lining, never through the lift.
 function plate(shape,at,z,depth,margin,n=128){
  const edge=(u,h)=>at(u*TAU,h,margin);
  for(const h of [z,z-depth])shape.grid(n,1,(u,v)=>{
   let p=edge(u,h);
   if(!v)return p;
   const dx=p[0]-lx,dy=p[1]-ly,t=1/max(abs(dx)/1.205,abs(dy)/1.273);
   return [lx+dx*t,ly+dy*t,h];
  });
  shape.grid(n,1,(u,v)=>edge(u,z-depth*v));
 }
 const slabs=new Shape(),columns=new Shape(),trim=new Shape();
 for(let f=2;f<=16;f++){
  const z=floorZ(f);
  if(f!==7&&f!==8)plate(slabs,core,z,.23,-.07);
  if(f===7)continue;
  if(f!==8)band(ledges,core,z-.13,.22,-.06,.49);
  if(f===3||f===12||f===16)band(lights,core,z-.23,.084,.045,.255);
  for(let i=0;i<12;i++){
   const a=(i+.5)*TAU/12;
   columns.rod(core(a,z,-1.25),core(a,z+3.96,-1.25),.17,.17,12);
  }
 }
 for(const [start,end] of [[1.04,c-.32],[c+3.93,60.56]]){
  wall.grid(144,30,(u,v)=>core(u*TAU,mix(start,end,v)),36,(end-start)/3.96);
  for(let i=0;i<72;i++){
   const a=i*TAU/72;
   ribs.grid(1,26,(u,v)=>core(a+.005*u,mix(start,end,v),.045));
  }
 }
 // Continuous vertical blades flow into the seventh-storey shoulder at each side.
 for(const [a,w,tw,side] of [[-1.26,.33,1.05,1],[1.72,.53,1.42,1],[-2.93,.35,.92,-1],[.04,.16,1.18,1]]){
  function fin(t,u,d){
   const h=1.05+59.6*t+t**8*(4+4*cos(a+.89+u*w));
   return core(a+tw*t-.24*sin(t*PI)+u*w*(.74+.65*cos(PI*t)**2),h,d+.52*sin(PI*(u+1)*.5)+.6*sin(t*PI)**2);
  }
  for(const [s,e] of [[0,.321],[.399,1]]){
   crown.grid(18,38,(u,t)=>fin(mix(s,e,t),2*u-1,.6),6,16*(e-s));
   for(let k of [-1,1]){
    crown.grid(2,36,(u,t)=>fin(mix(s,e,t),k,-.14+.76*u));
    if(k===side)lights.grid(1,36,(u,t)=>fin(mix(s,e,t),k,.12+u*.09));
   }
  }
  crown.grid(18,2,(u,t)=>fin(1,2*u-1,-.14+t*.76));
 }
 crown.grid(128,6,(u,v)=>core(u*TAU,60.48+v*(4+4*cos(u*TAU+.89)),.28));
 crown.grid(128,2,(u,v)=>core(u*TAU,64.48+4*cos(u*TAU+.89),.28-1.55*v));
 const cap=new Shape().grid(128,1,(u,v)=>blend(core(u*TAU,60.53,.1),[38,79,60.53],v*.99999));
 for(let i=0;i<3;i++)cap.rod([37+i*1.1,78,61],[37+i*1.1,78,69.4-i*2.05],.15,.055);
 put('research • core',wall,facade);put('research • floor ribbons',ledges,silver);
 put('research • pressure fins',crown,paint('titanium rainscreen',0xe2e0d9,20,.371,.45));put('research • mullions',ribs,basalt);
 put('research • upper terrace',cap,basalt);
 put('research • floor plates',slabs,tile);put('research • perimeter posts',columns,silver);
 const deck=new Shape(),under=new Shape(),skin=new Shape(),truss=new Shape(),strut=new Shape(),roof=new Shape(),lip=new Shape();
 plate(deck,orbit,c,.38,1.38,192);
 plate(roof,orbit,c+3.96,.44,1.65,192);
 // Sloped reveals and continuous corners replace the detached visor.
 for(const [z,d] of [[c-.34,-1],[c+3.93,1]]){
  const edge=(u,t,b=0)=>{
   const a=TAU*u;
   return orbit(a,z+d*(t*.25+.37*sin(PI*.67*t)+b)+.28*t*sin(2*a+.55),1.11+2.04*t+.26*sin(a-.5)*t);
  };
  lip.grid(192,9,(u,v)=>edge(u,v));
  lip.grid(192,9,(u,v)=>edge(u,v,-.235));
  lip.grid(192,1,(u,v)=>edge(u,1,-.235*v));
  trim.grid(192,1,(u,v)=>edge(u,.995,-.081*v-.096));
 }
 skin.grid(192,1,(u,v)=>orbit(TAU*u,c+3.53*v,1),96,1);
 for(let i=0;i<108;i++){
  const a=i*TAU/108;
  truss.rod(orbit(a,c-.09,1.008),orbit(a,c+3.6,1.008),.053,.053,8);
 }
 for(const z of [c+.07,c+3.38])band(truss,orbit,z,.09,.91,.16,160);
 for(const z of [c-.19,c+3.79])band(lights,orbit,z,.054,1.16,.23,160);
 // A broad white transfer shell and dark radial reveals express the floor's load path.
 const flare=(u,v)=>{
  const a=u*TAU;
  const p=core(a-.19,15.04+.64*cos(3*a),.21),q=orbit(a,c-.44,.6);
  let f=blend(p,q,v*v);
  f[2]=mix(p[2],q[2],1-(1-v)**2.5);
  return f;
 };
 under.grid(192,21,flare);
 const collar=new Shape();
 collar.grid(176,16,(u,v)=>{
  const a=u*TAU,t=v*v,lo=orbit(a,c+3.97,-.08),hi=core(a+.23,c+6.26+1.42*sin(a+.3),.07);
  const p=blend(lo,hi,1-(1-v)**2);p[2]=mix(lo[2],hi[2],t);return p;
 });
 for(let i=0;i<8;i++){
  const a=i*TAU/8+.045;
  strut.sweep(26,t=>[[-1,0],[1,0],[1,1],[-1,1]].map(([s,h])=>{
   const p=core(a-.42+s*(.06+h*.012),1.14,-.53+h*1.18),q=orbit(a+.07+s*.054,c-.19-h*.58,-1.02+h);
   const r=blend(p,q,t*t);r[2]=mix(p[2],q[2],1-(1-t)**1.83);return r;
  }));
 }
 for(let i=0;i<36;i++)trim.grid(1,16,(u,v)=>{
  let p=flare((i+u*.03)/36,v*.82+.08);p[2]-=.019;return p;
 });
 put('research • gallery floor',deck,paint('pale terrazzo',0xded7c9,5,.49,.08));
 put('research • gallery ceiling',roof,ivory);put('research • inhabited edge',skin,air);
 put('research • swept lip',lip,shell);put('research • shoulder',collar,ivory);
 put('research • radial joints',trim,bronze);put('research • flaring buttresses',strut,shell);
 put('research • mantle',under,silver);put('research • gallery frames',truss,silver);put('research • lines',lights,gold);
 // The inherited curtain wall uses a rounded rectangle. Give its corners a
 // matching slab and roof instead of cutting through the eastern office.
 const profile=a=>Math.sign(a)*abs(a)**.69;
 const base=(a,z,e)=>[43+(25.16+e)*profile(cos(a)),77+(12.16+e)*profile(sin(a)),z];
 const cornice=new Shape(),lobby=new Shape(),trimLight=new Shape(),work=new Shape(),top=new Shape();
 band(cornice,base,.95,.7,-2.05,2.54,136);
 plate(cornice,base,1.18,.24,.06,160);
 plate(lobby,base,-4.845,.134,.03,160);
 band(trimLight,base,.88,.071,-.37,.39,136);
 // Information island in the west half of the lobby.
 const desk=(u,d,z)=>[30.98+(4.5+d)*cos(PI*(1.09+.9*u)),77+(2.9+d)*sin(PI*(1.09+.9*u)),z];
 work.sweep(44,u=>[[-.27,0],[.23,0],[.23,.99],[-.27,.99]].map(([d,h])=>desk(u,d,-4.85+h)));
 top.sweep(44,u=>[[-.39,0],[.38,0],[.38,.074],[-.39,.074]].map(([d,h])=>desk(u,d,-3.86+h)));
 trimLight.grid(44,1,(u,v)=>desk(u,.24,-4.69+.03*v));
 for(let i=0;i<3;i++){
  const p=desk(.28+.215*i,0,-3.78);
  top.box(plus(p,[0,0,.25]),[.5,.08,.27],(i-1)*.41);
  top.box(plus(p,[0,0,.07]),[.048,.04,.2]);
 }
 for(let r of [2.8,3.45]){
  trimLight.grid(88,1,(u,v)=>[30.98+r*cos(u*TAU),77+r*sin(u*TAU),-.83+v*.09]);
  for(let i=0;i<4;i++)top.rod([30.98+r*cos(i*PI/2),77+r*sin(i*PI/2),-.82],[30.98+r*cos(i*PI/2),77+r*sin(i*PI/2),.94],.018);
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
 // Glazed transoms follow the barrel roof rather than the lower end walls.
 const high=new Shape(),bars=new Shape();
 for(const [x,sill] of [[-19.4,-.59],[15.544,3.26]]){
  high.grid(24,1,(u,v)=>{const y=mix(62.2,110.42,u);return [x,y,mix(sill,vaultHeight(x,y),v)]});
  for(let j=0;j<=18;j++){
   const y=mix(62.2,110.42,j/18),h=vaultHeight(x,y)-sill;
   bars.box([x,y,sill+h/2],[.115,.062,h]);
  }
  bars.box([x,86.31,sill],[.13,48.3,.09]);
 }
 for(const y of [62.29,110.424]){
  const at=(x,v)=>[x,y,mix(.98+7.00*max(0,1-((x+1.9)/17.9)**2)**.82,vaultHeight(x,y),v)];
  high.grid(96,1,(u,v)=>at(mix(-19.4,15.544,u),v));
  for(let j=1;j<18;j++){
   const x=mix(-19.4,15.544,j/18);
   bars.rod(at(x,0),at(x,1),.045,.045,8);
  }
 }
 put('museum • upper windows',high,glass,'rooms',true);
 put('museum • window frames',bars,brushed,'rooms',true);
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
 cityRail(put);
}

// A through service with a straight approach to the platform. Beyond the
// two tangent points the line bends once into each city's transit corridor.
// Analytic arc length keeps the sides parallel and all joints on chainage.
const railHalf=1024,railLength=2*railHalf,railSpans=1024;
function guidewayAt(chain,offset=0,h=0){
 const s=chain-railHalf,sign=s<0?-1:1,r=416,straight=128;
 const d=max(0,abs(s)-straight),a=min(d/r,.415),run=d-a*r;
 const x=min(straight,abs(s))+r*sin(a)+run*cos(a);
 const y=r*(1-cos(a))+run*sin(a);
 return [sign*x-offset*sin(a),sign*y+offset*cos(a),h+8.5*ease(d/430)];
}
function avenue(x){
 if(abs(x)<128)return 0;
 const r=416,d=abs(x)-128,a=min(d,r*sin(.415));
 return Math.sign(x)*(r-sqrt(r*r-a*a)+(d-a)*Math.tan(.415));
}
function cityRail(put){
 const N=railSpans,beam=new Shape(),skirt=new Shape(),cap=new Shape(),glint=new Shape(),rim=new Shape();
 // Shared sample positions on both sides of every profile.
 function band(mesh,profile){
  for(let i=0;i<profile.length;i++)mesh.grid(N,1,(u,v)=>guidewayAt(u*railLength,...profile[(i+v)%profile.length]));
 }
 band(beam,[[-.49,-1.15],[-.94,-.62],[-.94,-.54],[.94,-.54],[.94,-.62],[.49,-1.15]]);
 band(skirt,[[-.95,-.55],[-.95,-.39],[.95,-.39],[.95,-.55]]);
 for(const side of [-1,1]){
  band(cap,[[.76,-.39],[.76,-.32],[1.07,-.32],[1.07,-.56],[.91,-.56],[.91,-.39]].map(([d,z])=>[side*d,z]));
  band(rim,[[.62,-.395],[.62,-.365],[.7,-.365],[.7,-.395]].map(([d,z])=>[side*d,z]));
  glint.grid(N,1,(u,v)=>guidewayAt(u*railLength,side*1.074,-.497+.048*v));
 }
 const piers=new Shape(),joints=new Shape(),feet=new Shape(),pins=new Shape();
 function support(s){
  const [x,y,z]=guidewayAt(s),k=.48+.017*z;
  piers.rod([x,y,-5.32],[x,y,z-1.42],k,k*.72,16);
  feet.disk(x,y,-4.58,k*1.45,k*1.45,.84,16);
  for(let side of [-1,1]){
   const p=guidewayAt(s+side*1.72,0,-1.02);
   piers.rod([x,y,z-2.78],p,k*.67,.25,12);
   joints.rod(plus(p,[0,0,-.28]),p,.303,.335,12);
   const q=guidewayAt(s,side*.98,-.78);
   pins.rod([q[0],q[1],q[2]-.055],guidewayAt(s,side*.98,-.55),.063,.063,8);
  }
  joints.rod([x,y,z-1.61],[x,y,z-.99],k*.81,k*.88,16);
 }
 for(let s=8;s<railLength;s+=16)support(s);
 for(const [name,shape,m] of [['beam',beam,ivory],['track bed',skirt,inset],['shoulders',cap,basalt],['steel',rim,silver],
  ['edge light',glint,ice],['pylons',piers,ivory],['shoes',feet,basalt],['bearings',joints,silver],['beacons',pins,gold]])
  put('intercity • '+name,shape,m,'track');
}

// Internal shaft, lining, car and landings all share the lift centre.
function indoorCore(put){
 const [x,y]=LAYOUT.lift,g=LAYOUT.grade,c=LAYOUT.ring,Y=y-1.30;
 const wall=new Shape(),steel=new Shape(),trim=new Shape(),oak=new Shape(),light=new Shape(),car=new Shape(),sides=new Shape(),glow=new Shape();
 const putCore=(name,shape,material,group='rooms')=>put('internal lift / '+name,shape,material,group);
 const high=60.51;
 for(const s of [-1,1]){
  wall.box([x+1.742*s,y+.32,(high+g)/2],[1.084,3.007,high-g]);
  steel.box([x+1.169*s,y,10.44],[.056,2.568,30.6]);
 }
 wall.box([x,y+1.55,(high+g)/2],[2.43,.556,high-g]);
 steel.box([x,y+1.25,10.44],[2.31,.053,30.6]);
 // Only the two finished floors have public openings.
 for(const [lo,hi] of [[g+2.32,c],[c+2.32,high]])
  wall.box([x,Y+.014,(lo+hi)/2],[4.568,.23,hi-lo]);
 for(const z of [g,c]){
  const H=z===g?5.78:3.52;
  const level=z===g?'01':'07';
  for(const s of [-1,1]){
   wall.box([x+1.628*s,Y+.001,z+1.16],[1.312,.18,2.32]);
   steel.box([x+s*1.549,Y-.26,z+1.215],[1.097,.063,2.43]);
   trim.box([x+s*.99,Y-.221,z+1.154],[.041,.163,2.307]);
   light.box([x+s*1.026,Y-.298,z+1.156],[.019,.012,2.265]);
   oak.box([x+2.195*s,Y-.188,z+H/2],[.192,.243,H]);
   for(let j=0;j<12;j++){
    oak.box([x+2.31*s,Y+.12+j*.253,z+H/2],[.061,.243,H]);
   }
  }
  steel.box([x,Y-.268,z+2.5],[4.21,.063,.306]);
  trim.box([x,Y-.19,z+2.32],[1.94,.247,.059]);
  oak.box([x,Y-.172,z+(H+2.65)/2],[4.23,.281,H-2.65]);
  light.box([x,Y-.328,z+2.678],[4.18,.037,.035]);
  trim.box([x+1.4,Y-.32,z+1.189],[.154,.032,.352]);
  light.box([x+1.4,Y-.345,z+1.189],[.062,.018,.062]);
  const id=graphic('floor '+level,460,532,(g,w,h)=>{
   g.fillStyle='#152e3c';g.fillRect(0,0,w,h);
   lettering(g,level,53,278,244,'#f2e0b1',600);
   lettering(g,z===c?'科研交流层':'科研楼大厅',52,385,55);
   lettering(g,z===c?'SKY GALLERY':'MAIN LOBBY',54,455,29,'#c8d7db');
  });
  putCore(level+' identity',panelAt(x-1.572,Y-.303,z+1.43,0,.736,.85),id);
  const lsign=nameplate(z===g?'七层环廊':'一层大厅',z===g?'07   /   RESEARCH LOUNGE':'01   /   RESEARCH LOBBY',[x,Y-.309,z+2.508],1.42,.253,0,'#172b36','#ffe8b9',false);
  put('lift / destination '+level,...lsign,'rooms');
  // A level metal threshold spans the reveal up to the moving floor edge.
  steel.box([x,Y-.034,z-.046],[2.06,.356,.092]);
 }
 car.box([x,y,g-.076],[2.218,2.32,.152]);
 car.box([x,y,g+2.388],[2.215,2.32,.116]);
 glow.box([x,y,g+2.315],[1.794,1.756,.038]);
 sides.box([x,y+1.153,g+1.18],[2.206,.065,2.36]);
 for(const s of [-1,1]){
  sides.box([x+1.078*s,y,g+1.18],[.054,2.31,2.36]);
  car.box([x+1.007*s,y-.979,g+1.18],[.18,.061,2.36]);
  for(let i=0;i<7;i++){
   const leaf=new Shape(),seal=new Shape(),xx=x+s*(.065+.130*i),yy=y-1.142+.018*i;
   leaf.box([xx,yy,g+1.155],[.131,.014,2.298]);
   seal.box([xx-s*.064,yy+.007,g+1.155],[.005,.002,2.288]);
   const move='carGate/'+s+'/'+i;
   put('elevator / telescoping gate',leaf,brushed,'lift',false,0,move);
   put('elevator / slide gasket',seal,basalt,'lift',false,0,move);
  }
  glow.box([x+s*1.029,y+.977,g+1.16],[.018,.053,2.31]);
  car.rod([x+s*.952,y-.888,g+.983],[x+s*.952,y+.94,g+.983],.024);
  for(const d of [-.81,.89])car.rod([x+s*.955,y+d,g+.983],[x+s*1.077,y+d,g+.983],.015);
 }
 const range=new Shape(),cursor=new Shape();
 const display=graphic('live lift gauge',128,826,(ctx,w,H)=>{
  ctx.fillStyle='#152a38';ctx.fillRect(0,0,w,H);
  for(let f=1;f<=7;f++){
   const yy=H-100-(floorZ(f)-g)*620/25.84;
   ctx.fillStyle='#7798ad';ctx.fillRect(18,yy,19,4);
   lettering(ctx,'0'+f,48,yy+16,48,f===1||f===7?'#fff0c6':'#86a2b4');
  }
 });
 for(const sign of [-1,1]){
  const px=x+1.006*sign;
  range.box([px,y-.942,g+1.542],[.138,.022,.84]);
  putCore('car display',panelAt(px,y-.929,g+1.542,PI,.128,.826),display,'lift');
  cursor.box([px+.036,y-.926,g+1.229],[.042,.004,.024]);
  glow.box([px,y-.924,g+1.051],[.084,.012,.018]);
 }
 putCore('gauge bezel',range,midnight,'lift');
 put('elevator / moving level',cursor,gold,'lift',false,0,'levelBar');
 car.rod([x-.952,y+.94,g+.983],[x+.952,y+.94,g+.983],.024);
 putCore('lining',wall,ivory);putCore('pale wood',oak,ash);putCore('steel',steel,brushed);
 putCore('control',trim,midnight);putCore('recess lighting',light,white);
 putCore('car',car,silver,'lift');putCore('car diffuser',glow,white,'lift');putCore('car panels',sides,ash,'lift');
}

function skyFloor(put){
 const z=LAYOUT.ring;
 const wall=new Shape(),wood=new Shape(),steel=new Shape(),soft=new Shape(),cove=new Shape(),trim=new Shape(),slate=new Shape(),bright=new Shape(),leaves=new Shape();
 const obj=(s,label,mat,roof=false)=>put('7F / '+label,s,mat,'rooms',roof);
 // Four broad gaps join the promenade and the transfer hall. From the outside
 // each curved bay reads as an occupied room behind the same wraparound glass.
 for(const [a,b] of [[-.92,-.39],[.42,1.10],[2.04,2.77],[3.58,4.14]]){
  const ribbon=(shape,r,bottom,thick,width)=>shape.sweep(46,u=>[[0,0],[1,0],[1,1],[0,1]].map(([v,w])=>ringPoint(mix(a,b,u),r+width*v,z+bottom+thick*w)));
  ribbon(wood,-5.43,0,.8,.87);ribbon(wall,-5.51,.78,.065,1.07);
  ribbon(steel,-5.51,.1,.06,1.11);
  for(let j=1;j<=9;j++){
   const t=mix(a,b,j/10),[x,y]=ringPoint(t,-4.98);
   for(let i=0;i<8;i++){
    const angle=i*2.39+j*.23;
    leaves.grid(4,7,(u,v)=>{
     const d=.176*(u-.5)*sin(v*PI),r=.35*v;
     return [x+cos(angle)*r-sin(angle)*d,y+sin(angle)*r+cos(angle)*d,z+.847+(.51+.26*sin(i*12.1+j))*sin(v*2.1)-.28*abs(d)];
    });
   }
  }
  ribbon(cove,-5.66,3.244,.31,1.39);ribbon(bright,-4.66,3.215,.061,.24);
  for(let i=0;i<3;i++){
   const t=mix(a,b,.12+i*.38),p=ringPoint(t,-5.95,z),q=ringPoint(t-.048,-6.62,z+3.51);
   wall.rod(p,q,.178,.326,22);steel.disk(...p.slice(0,2),z+.166,.199,.199,.166,24);
  }
 }
 // Distinct functions at the two ends. Clear floor between desks and the promenade.
 function workstation(x,y,w,d,rot){
  const local=(a,b,h)=>[x+a*cos(rot)-b*sin(rot),y+a*sin(rot)+b*cos(rot),z+h];
  const box=(s,a,b,h,W,D,H)=>s.box(local(a,b,h),[W,D,H],rot);
  box(wood,0,0,.76,w,d,.074);
  for(const a of [-1,1])box(steel,a*(w/2-.3),0,.36,.18,d-.23,.72);
  box(slate,0,0,.802,w-.51,.101,.013);
  for(const sign of [-1,1])for(let i=-1;i<=1;i++){
   const xx=i*w*.301,Y=sign*(d*.5+.39);
   box(soft,xx,Y,.47,.54,.546,.101);
   box(soft,xx,Y+sign*.236,.7,.54,.075,.467);
   for(const l of [-1,1])for(const m of [-1,1])
    steel.rod(local(xx+l*.222,Y+.205*m,.012),local(xx+l*.187,Y+.167*m,.43),.019);
   if(i===sign){
    box(wall,xx,Y-sign*.743,.812,.39,.28,.03);
    box(slate,xx,Y-sign*.878,.938,.386,.025,.263);
   }
  }
  box(cove,0,0,2.596,w-.2,.174,.111);box(bright,0,0,2.536,w-.255,.134,.024);
  for(const s of [-1,1])steel.rod(local(s*w*.37,0,2.64),local(s*w*.37,0,3.53),.009);
 }
 workstation(64.3,78.46,4.64,1.47,.26);
 workstation(59.6,83.23,4.38,1.32,.26);
 workstation(41.29,73.83,4.1,1.39,.23);
 function lounge(x,y,w){
  for(const s of [-1,1]){
   softBlock(steel,x,y+s*1.258,z,w-.2,.73,.176,.206);
   softBlock(soft,x,y+s*1.258,z+.176,w,.879,.328,.238);
   softBlock(soft,x,y+s*1.595,z+.501,w,.227,.419,.106);
  }
  for(const s of [-1,1]){
   wood.disk(x+s*.724,y,z+.489,.587,.514,.052,64);
   steel.disk(x+s*.724,y,z+.448,.233,.208,.452,36);
  }
 }
 lounge(43,80.85,3.77);lounge(58.9,68.66,3.98);
 // Inlaid line from the elevator to the city overlook.
 for(const x of [51.16,54.36])trim.box([x,66.59,z+.005],[.046,9.67,.01]);
 const board=orbitalGraphic('7F exchange','科研交流区','07   /   RESEARCH LOUNGE');
 wood.box([56.27,77.31,z+1.764],[.33,5.3,3.528]);
 for(const s of [-1,1]){
  slate.box([56.27+.19*s,77.31,z+1.71],[.052,3.63,1.82]);
  obj(panelAt(56.27+.223*s,77.31,z+1.71,s*PI/2,3.55,1.74),'floor directory '+s,board);
 }
 for(let r of [-8.1,-11.7])bright.grid(128,1,(u,v)=>ringPoint(u*TAU,r+.135*v,z+3.492));
 obj(wall,'supports',ivory);obj(wood,'meeting tables',ash);obj(steel,'hardware',brushed);
 obj(trim,'floor line',bronze);obj(soft,'upholstery',paint('ocean wool',0x577681,12,.79,.05));
 obj(cove,'acoustic baffles',midnight,true);obj(bright,'lighting',white,true);
 obj(slate,'displays',basalt);obj(leaves,'planted dividers',paint('philodendron',0x467044,7));
}
