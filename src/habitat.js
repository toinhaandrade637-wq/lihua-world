// Finished levels and material families for the two exhibition workshops.
// All distances are metres. The western bay adds floor area without moving
// the tagged specimens, pipe break or doors on the main staff route.
const inox=paint('satin stainless',0xaca397,16,.35,.79),
 oxide=paint('kiln enamel',0xac5732,0,.51,.15),
 gunmetal=paint('rolled steel',0x534d47,16,.41,.65),
 plaster=paint('lime plaster',0xdbccb5,18,.87,.012),
 terrazzo=paint('honed terrazzo',0xb1aaa1,15,.53,.05),
 regolith=paint('basalt aggregate',0x817873,17,.91,.05),
 soffit=paint('acoustic board',0xe1d7c9,19,.85,.01),
 clearLite=paint('neutral glass',0xa6abaa,1,.18,.21,.19),
 loam=paint('laterite',0x7e4931,13,.94,.012);
function labFinish(n,m){
 if(/^green59_cart_wheel/.test(n))return paint('rubber caster',0x353636,0,.85,.025);
 if(n==='ep4_soil_cart_load')return loam;
 if(n==='pod_floor')return paint('flocked rubber',0x515255,12,.78,.025);
 if(n.startsWith('pod_')&&m.name==='ochre_composite')return paint('ochre enamel',0xeeaa39,0,.248,.217);
 if(/^moon60_(task_rover|spare)_body/.test(n))return paint('thermal cladding',0xb7b0a2,0,.48,.28);
 if(/^moon60_(task_rover|spare)_(hub|chassis)/.test(n))return brushed;

 if(n==='green59_hall_floor'||n==='small64_floor')return terrazzo;
 if(/^(green59_(outer_wall|roof_band)|green65_south_(sill|upper|return)|small64_(west_top|front_|east|rear_|gable|swept)|moon60_window_(left|right|header|sill))/.test(n)&&m.kind===0)return plaster;
 if(/^green59_(redsoil)|^crop60_soil/.test(n))return loam;
 if(/^green59_(inner_|end|cart_|bed_|irrigation|locked|sky_|growlight\d)|^green65_south_mullion|^construction64_cart/.test(n)&&m.kind===0)return inox;
 if(/^green59_.*glass|^green65_south_glass/.test(n))return clearLite;
 if(/^construction64_(ceiling_|partial_ceiling)/.test(n))return n.includes('partial')?soffit:gunmetal;
 if(/^moon60_rock/.test(n))return regolith;
 if(/^crop60_pot/.test(n))return paint('bisque',0xc8b89e,18,.72,.08);
}
// Rounded corners in the plane of a wall, with a continuous return and reveal.
function surround(mesh,origin,width,height,r,band,depth,angle=0){
 const at=(u,d,k)=>{
  const i=min(3,Math.floor(u*4)),a=(i+min(1,(4*u-i)*1.125))*PI/2;
  const x=(i===0||i===3?1:-1)*(width/2-r)+(r+k)*cos(a);
  const z=(i<2?1:-1)*(height/2-r)+(r+k)*sin(a);
  return plus(origin,[x*cos(angle)-d*sin(angle),x*sin(angle)+d*cos(angle),z]);
 };
 mesh.sweep(36,t=>[at(t,-depth/2,0),at(t,depth/2,0),at(t,depth/2,band),at(t,-depth/2,band)]);
}
function plantAtlas(){
 return graphic('Mars habitat interpretation',1000,620,(g,w,h)=>{
  g.fillStyle='#263539';g.fillRect(0,0,w,h);
  const r=rng(247);
  for(let i=0;i<38;i++){
   g.fillStyle='rgb('+(136+2*i)+','+(83+i)+','+(54+i)+')';
   g.beginPath();g.arc(782,292,209-i*3,0,TAU);g.fill();
  }
  for(let i=0;i<230;i++){
   const a=r()*TAU,d=185*sqrt(r());
   g.fillStyle=i%2?'#59251a29':'#dbb68c30';g.beginPath();
   g.ellipse(782+cos(a)*d,292+sin(a)*d,7+r()*24,1+r()*7,a*.09,0,TAU);g.fill();
  }
  g.strokeStyle='#fae9c8';g.lineWidth=2;g.beginPath();g.ellipse(782,292,266,76,-.6,0,TAU);g.stroke();
  lettering(g,'仿真火星农场',48,107,65,'#fff0d9',600);
  lettering(g,'MARS   /   CROP LAB',53,156,26,'#eac69f');
  lettering(g,'01     块茎与萌发',52,550,31);
  lettering(g,'SOLANUM TUBEROSUM',54,586,18,'#c6c9bb');
  for(let i=0;i<7;i++){
   const x=170+i*31,y=285+54*cos(i);
   g.strokeStyle='#98af7e';g.lineWidth=4;g.beginPath();g.moveTo(260,416);g.lineTo(x,y);g.stroke();
   g.fillStyle=i%2?'#b1b77c':'#759877';g.beginPath();g.ellipse(x,y,35,18,i*.72,0,TAU);g.fill();
  }
  for(let i=0;i<5;i++){
   g.fillStyle=i%2?'#d89954':'#ebb46e';g.beginPath();g.ellipse(160+i*52,435+sin(i*6.8)*20,42,25,i*.9,0,TAU);g.fill();
  }
 });
}
function habitat(put){
 const z=-4.848,r=rng(8024),wall=new Shape(),floor=new Shape(),windows=new Shape(),frame=new Shape(),steel=new Shape();
 const rubber=new Shape(),lamps=new Shape(),pipes=new Shape(),brass=new Shape(),lightBox=new Shape();
 const sill=new Shape(),foil=new Shape(),soil=new Shape(),trays=new Shape();
 const green=[new Shape(),new Shape(),new Shape(),new Shape()],stems=new Shape(),crop=new Shape(),red=new Shape();
 const raw=paint('potato skin',0xe2af6d,18,.83,.01);
 const angle=PI/2;
 // Retain the two corner piers and both employee entrances. Southern and
 // northern return walls close the new west bay against the existing shell.
 floor.box([52,113.4,z-.071],[4,16,.142]);
 wall.box([54.15,104.2,-1.36],[.30,2.4,7]);
 wall.box([54.15,122,-1.36],[.30,1.2,7]);
 for(const y of [105.55,121.25])wall.box([52.09,y,-1.36],[4.42,.30,7]);
 wall.box([50.15,113.4,z+.396],[.30,15.4,.792]);
 wall.box([50.15,113.4,1.963],[.30,15.4,.354]);
 windows.box([50.15,113.4,.724],[.037,15.3,2.125]);
 frame.box([50.15,113.4,-.34],[.28,15.4,.135]);
 for(let i=0;i<=16;i++){
  frame.box([50.15,105.7+.9625*i,.724],[.164,i%4?.05:.23,2.13]);
 }
 // A shallow skylight in the return bay, with its own mullions and flashings.
 for(const y of [106.2,120.6])wall.box([52,y,2.30],[4,1.6,.32]);
 windows.box([52,113.4,2.28],[4,12.8,.051]);
 for(let i=0;i<=8;i++)frame.box([52,107+i*1.6,2.20],[4,.104,.246]);
 for(const x of [50.07,51.98,53.94])steel.box([x,113.4,2.28],[.14,13,.18]);
 function windowsAt(x,y0,w,count,base,head){
  const h=head-base,mid=(head+base)/2;
  for(let i=0;i<count;i++){
   const y=y0+w*(i+.5);
   windows.box([x,y,mid],[.035,w,h]);
   surround(frame,[x+.086,y,mid],w-.22,h-.20,.28,.109,.19,angle);
   surround(steel,[x+.135,y,mid],w-.24,h-.22,.27,.033,.088,angle);
   for(let j=-1;j<=1;j++)steel.box([x+.02,y+j*w/4,mid],[.078,.042,h]);
   frame.box([x+.08,y,mid+.65],[.145,w,.092]);
   sill.box([x+.16,y,base],[.47,w,.12]);
   for(const s of [-1,1])wall.box([x,y+s*(w*.5-.055),mid],[.28,.115,h]);
  }
 }
 windowsAt(50.15,105.7,3.85,4,z+.79,-.34);
 // Enlarged clerestory in the moon workshop. Projection panel occupies the last bay.
 wall.box([-39.73,65,-4.246],[.24,16,1.228]);
 windowsAt(-39.73,57,3.4,3,-3.632,-.58);
 wall.box([-39.73,69.76,-2.106],[.24,5.12,3.052]);
 // The east airlock wall has four actual cut-outs, with inset glass
 // and a shadowed cylindrical return on both sides of each opening.
 const pz=-1.93;
 for(let j=0;j<4;j++){
  const y=105.9375+j*5.875;
  const point=(u,r,x)=>[80.85+x,y+r*cos(TAU*u),pz+r*sin(TAU*u)];
  const circle=(a,b)=>wall.box([80.85,y,(a+b)/2],[.30,5.875,b-a]);
  circle(-4.86,pz-1.09);circle(pz+1.09,2.14);
  for(const s of [-1,1]){
   wall.box([80.85,y+s*2.01375,pz],[.30,1.8475,2.18]);
   wall.grid(64,1,(u,v)=>point(u,mix(.83,1.09/max(abs(cos(TAU*u)),abs(sin(TAU*u))),v),s*.15));
   frame.grid(64,1,(u,v)=>point(u,.755+.126*v,s*.17));
   frame.grid(64,1,(u,v)=>point(u,.881,s*mix(.15,.17,v)));
   for(let i=0;i<16;i++){
    const a=i/16;
    steel.rod(point(a,.821,s*.169),point(a,.821,s*.183),.016,.016,6);
   }
  }
  steel.grid(64,1,(u,v)=>point(u,.754,.351*(v-.5)));
  windows.grid(64,1,(u,v)=>point(u,.754*v,.02));
 }
 for(let x=66;x<81;x+=3.75){
  const y=126.10;
  for(let h of [z+.49,z+2.18])steel.box([x,y,h],[.085,.084,.28]);
  frame.rod([x,y,z],[x,y,z+2.55],.028);
 }
 for(let i=0;i<2;i++){
  const y=116.54+i*1.192;
  frame.box([79.195,y,z+1.049],[.031,1.16,1.917]);
  for(let j=0;j<7;j++)steel.box([79.174,y,z+1.742-.027*j],[.025,.72,.014]);
  steel.box([79.157,y+.437,z+1.135],[.038,.045,.301]);
 }
 put('farm • sector',...nameplate('隔离观察','M A R S   /   0 2',[76.883,116.167,-2.08],1.84,.346,-angle,'#49382b'));
 frame.box([76.925,116.167,-2.08],[.072,1.86,.357]);
 // Cabinet threshold, low guard tubes, seals, and slotted floor drain.
 surround(frame,[57.835,115,z+1.17],2.01,2.34,.165,.116,.226,angle);
 surround(steel,[57.70,115,z+1.17],2.214,2.545,.27,.043,.042,angle);
 frame.box([57.76,115,z+2.66],[.32,2.35,.15]);
 lamps.box([57.59,115,z+2.621],[.028,1.41,.084]);
 for(const x of [57.95,58.06]){
  for(const y of [111,119]){
   frame.box([x,y,z+.344],[.035,5.67,.029]);
   steel.box([x,y,z+.375],[.046,5.67,.022]);
  }
 }
 steel.box([58,115,z+2.987],[.18,2.51,.48]);
 put('farm • interior lintel',...nameplate('种植工作间','E X I T   /   C R O P   L A B',[58.096,115,z+2.987],2.49,.467,angle,'#403d36','#ffefd3'));
 put('farm • illuminated lintel',...nameplate('仿真火星农场','M A R S    /    C R O P   L A B',[57.901,115,z+2.987],2.49,.467,-angle,'#403d36','#ffefd3'));
 rubber.box([57.71,116.33,z+1.35],[.15,.23,.405]);
 lightBox.box([57.626,116.33,z+1.435],[.028,.124,.135]);
 lamps.box([57.626,116.33,z+1.28],[.016,.109,.023]);
 for(const x of [55.09,59.5,75.96]){
  rubber.box([x,115,z+.002],[.135,12,.004]);
  for(const s of [-1,1])frame.box([x+s*.066,115,z+.006],[.019,12,.01]);
  for(let j=0;j<215;j++)frame.box([x,109+j*.056,z+.006],[.119,.035,.01]);
 }
 // Exhibition console tilted back about the long edge. The label is in world space.
 const q=(u,v,d=0)=>[57.02+.56*v-d*.83,117.63-u,z+1.16+.83*v+d*.56];
 frame.box([57.07,117.63,z+.037],[.67,1.38,.074]);
 for(let k of [-1,1])frame.box([57.12,117.63+k*.526,z+.57],[.154,.088,1.08]);
 for(const [mesh,w,h,d] of [[frame,.792,.507,-.075],[rubber,.75,.466,0],[foil,.732,.449,.01]]){
  mesh.quad(q(-w,h,d),q(w,h,d),q(w,-h,d),q(-w,-h,d));
  if(mesh===frame)for(let s of [-1,1]){
   mesh.quad(q(s*w,-h,d),q(s*w,h,d),q(s*w,h,.004),q(s*w,-h,.004));
   mesh.quad(q(-w,s*h,d),q(w,s*h,d),q(w,s*h,.004),q(-w,s*h,.004));
  }
 }
 steel.quad(q(.793,.508,-.082),q(-.793,.508,-.082),q(-.793,-.508,-.082),q(.793,-.508,-.082));
 put('farm • touchscreen',foil,plantAtlas());
 // Separate comparison stock from the six numbered story specimens.
 function plant(x,y,h,size){
  const base=[x,y,h];
  for(let a=0;a<4;a++){
   const t=a*2.4+r()*.63,k=size*(.61+r()*.39),d=k*(a?.48:.08);
   const at=u=>[x+d*cos(t)*u*u,y+d*sin(t)*u*u,h+k*u];
   stems.rod(base,at(.58),.006,.0045,5);stems.rod(at(.58),at(1),.0045,.002,5);
   for(let i=0;i<7;i++){
    const p=at(.32+.109*i),b=t+PI*i+r()*.4,L=k*(.25+r()*.25),w=L*(.197+.092*r()),tilt=r()*.52-.25;
    const leaf=green[Math.min(3,Math.floor(.42*i+r()*1.2))];
    leaf.grid(8,4,(u,v)=>{
     const f=L*u,g=w*(2*v-1)*pow(max(0,sin(PI*u)),.71)*(1+.104*sin(20*u));
     return plus(p,[f*cos(b)-g*sin(b),f*sin(b)+g*cos(b),L*(.353*sin(u*PI*.93)-.18*u*u+tilt*u)+abs(g)*.39+sin(6*u)*g*.23]);
    });
   }
  }
 }
 for(const side of [-1,1]){
  const y=115+side*4.89;
  for(let b=0;b<3;b++){
   const x=63.15+5*b;
   // Rear channel carries unnumbered mature plants, front row stays accessible.
   for(let j=0;j<13;j++)plant(x-1.88+j*.313,y+side*.565,-4.305,.47+r()*.396);
   for(let i=0;i<4;i++){
    frame.box([x-1.92+1.28*i,y,z+.067],[.088,1.44,.133]);
    steel.box([x-1.92+1.28*i,y-side*.76,z+.296],[.086,.033,.44]);
   }
   for(let u of [-1,1])pipes.rod([x+u*1.86,y,-2.89],[x+u*1.86,y,-.91],.018);
  }
  // Short raised propagation benches visible through the entry glass.
  const by=115+side*4.29;
  trays.box([58.59,by,z+.86],[.83,3.88,.15]);
  soil.box([58.59,by,z+.94],[.74,3.79,.035]);
  for(let j=0;j<10;j++)plant(58.63,by-1.66+j*.365,z+.95,.44+r()*.49);
  for(let sy of [-1,1])for(let sx of [-1,1]){
   const x=58.59+sx*.322,y=by+sy*1.8;
   frame.rod([x,y,z],[x,y,z+.85],.029);
  }
 }
 // The steel arch and gasket meet at the same ellipse as the glass barrel.
 // Vertical returns carry the upper panes over the two main door stiles.
 for(const [x,offsets] of [[58,[-5.017,-3.033,-1.05,1.05,3.033,5.017]],[77,[-4.666,-2.333,0,2.333,4.666]]]){
  for(const t of offsets){
   const height=2.30*sqrt(1-t*t/49);
   frame.rounded([x,115+t,-2.46+height/2],[.098,.076,height+.036],.009);
   for(let s of [-1,1]){
    steel.box([x+.051*s,115+t,-2.46+height/2],[.011,.043,height]);
    if(t!==0&&abs(t)>1.05)steel.box([x+.061*s,115+t,-3.524],[.012,.032,2.093]);
   }
  }
  for(const s of [-1,1]){
   steel.grid(64,1,(u,v)=>[x+s*.0486,115+(6.97-.042*v)*cos(PI*u),-2.46+(2.277-.04*v)*sin(PI*u)]);
   steel.box([x+s*.062,115,-2.473],[.012,13.933,.032]);
  }
 }
 // Recessed latches, skid guards, seams and castor hubs on the two racks.
 for(const s of [-1,1]){
  const y=112.175+s*.585;
  for(let sx of [-1,1]){
   const x=57.115+sx*.395;
   for(const t of [-1,1]){
    steel.rounded([x,y+t*.042,z+.096],[.059,.009,.088],.004);
    pipes.rod([x,y,z+.058],[x,y+t*.053,z+.058],.021,.021,12);
   }
   steel.rod([x,y,z+.138],[x,y,z+.202],.041,.037,12);
   for(let h of [.749,.917])pipes.rod([x,y,z+h],[x,y,z+h+.032],.031,.031,12);
  }
  for(const h of [.2,.854]){
   steel.rounded([57.11,y+s*.063,z+h],[.92,.053,.077],.012);
   pipes.rounded([57.11,y+s*.088,z+h+.019],[.903,.02,.017],.006);
  }
 }
 for(let j=0;j<6;j++){
  const x=63.15+5*(j%3),side=j<3?-1:1,y=115+side*4.89;
  for(let i=0;i<3;i++){
   const px=x+1.315*(i-1);
   steel.rounded([px,y-side*.763,z+.276],[1.157,.023,.196],.006);
   frame.rounded([px,y-side*.783,z+.276],[1.133,.028,.172],.009);
   for(let s of [-1,1])pipes.rod([px+.524*s,y-side*.794,z+.278],[px+.524*s,y-side*.804,z+.278],.021,.021,6);
  }
  // Low drip line just inside the raised rim, away from the numbered pots.
  rubber.rod([x-2.066,y+side*.41,-4.302],[x+2.066,y+side*.41,-4.302],.013,.013,7);
 }
 // Both ends of the glazing carry a seal and a second, recessed mullion face.
 for(let j=0;j<=6;j++)for(const s of [-1,1]){
  const x=58+19*j/6,y=115+7*s;
  steel.box([x,y+.071*s,z+1.2],[.029,.046,2.4]);
  frame.box([x,y+.082*s,z+1.2],[.078,.029,2.4]);
 }
 for(const y of [108.12,121.88]){
  for(let i=0;i<3;i++)pipes.rod([54.2,y+i*.145,1.67],[80.72,y+i*.145,1.67],.056+i*.017,.056+i*.017,12);
  for(let x=55;x<80;x+=3){
   frame.box([x,y+.17,1.5],[.078,.71,.073]);
   for(let s of [-1,1])pipes.rod([x,y+.17+s*.31,1.5],[x,y+.17+s*.31,2.2],.015);
  }
 }
 for(let i=0;i<4;i++){
  const y=107.75+3.78*i;
  const cx=51.02;
  if(i===2)continue;
  frame.box([cx,y,z+.773],[.845,2.02,.096]);steel.box([cx,y,z+.28],[.725,1.93,.055]);
  for(let sx of [-1,1])for(let sy of [-1,1]){
   const p=[cx+.34*sx,y+.91*sy,z+.065];
   frame.rod(p,plus(p,[0,0,.81]),.024);rubber.rod(plus(p,[-.04,0,0]),plus(p,[.04,0,0]),.066,.066,12);
  }
  for(let j=-2;j<=2;j++){
   const v=y+j*.34;
   red.rod([cx,v,z+.82],[cx,v,z+1.05],.109,.144,16);
   frame.disk(cx,v,z+1.06,.149,.149,.025,16);
   soil.disk(cx,v,z+1.063,.136,.136,.01,16);plant(cx,v,z+1.065,.33+.2*r());
  }
 }
 function crate(x,y,h,length=.68){
  const d=.48;
  for(let a of [-1,1]){
   for(let k=0;k<4;k++){
    const zz=h+.044+k*.078;
    brass.rounded([x+a*(length/2-.015),y,zz],[.033,d,.061],.005);
    brass.rounded([x,y+a*(d/2-.015),zz],[length-.04,.032,.061],.005);
   }
   for(let b of [-1,1])brass.box([x+a*(length/2-.052),y+b*.195,h+.166],[.052,.043,.331]);
  }
  trays.box([x,y,h+.035],[length-.046,d-.04,.07]);
  for(let j=0;j<3;j++)for(let i=0;i<5;i++)for(let k=0;k<3;k++){
   const px=x+(i-2)*.114+r()*.018,py=y+(j-1)*.138+.011*sin(i+j),pz=h+.114+k*.086+.035*r();
   crop.grid(8,6,(u,v)=>{
    const lat=(v-.5)*PI,sz=.055+.006*sin(TAU*u*2+.4*i)+.005*cos(3*lat+k+j);
    return [px+sz*cos(lat)*cos(TAU*u),py+.075*cos(lat)*sin(TAU*u),pz+.049*sin(lat)];
   });
  }
 }
 crate(57.09,112.2,-4.012);crate(57.09,111.91,-4.665);crate(56.98,118.86,z);
 for(const s of [-1,1]){
  const from=[56.72,112.17+.59*s,-3.833],to=[57.5,112.17+.59*s,-3.833];
  frame.rod(from,to,.026);
  for(const v of [-4.66,-4.01])frame.box([57.11+s*.44,112.17,v+.04],[.041,1.31,.08]);
 }
 // Reflected ceiling edge, recesses, kick plates and two short light rails.
 for(let j=0;j<4;j++){
  const y=108.43+j*4.17;
  for(const x of [56.3,78.78]){
   frame.box([x,y,2.021],[2.32,.29,.216]);
   lamps.box([x,y,1.901],[2.18,.163,.036]);
  }
 }
 for(let side of [-1,1]){
  const y=115+side*6.85;
  pipes.rod([58.05,y,z+.205],[76.97,y,z+.205],.052,.052,12);
  for(let k=0;k<6;k++){
   let x=59.58+k*19/6;
   trays.box([x,y,z+.125],[3.097,.09,.25]);
   for(let h of [-.037,.037])steel.box([x,y-side*.05,z+.13+h],[2.87,.023,.024]);
  }
 }
 for(const [mesh,name,m] of [[wall,'lime return',plaster],[floor,'bay',terrazzo],[windows,'daylight',clearLite],
  [frame,'frames',inox],[steel,'seals',gunmetal],[rubber,'mat',inset],[sill,'sill',plaster],[lamps,'lamps',white],
  [lightBox,'access',ice],[pipes,'supply',brushed],[brass,'harvest crates',paint('crate',0xbe9157,8,.64,.04)],
  [trays,'trays',inox],[soil,'growing medium',loam],[crop,'tubers',raw],[red,'terracotta',oxide],[stems,'stalks',paint('stalk',0x71752d,7)]]){
  put('habitat • '+name,mesh,m);
 }
 green.forEach((s,i)=>put('farm • leaves '+i,s,paint('solanum '+i,[0x405126,0x617329,0x849344,0x9d9f46][i],7,.82,.02)));
 deskDetails(put);lunarWorkshop(put);
}
// The lunar panel is a flush floor inlay. The physical rover wheels contact
// the slab, and the low opening stays unobstructed from the south door.
function lunarWorkshop(put){
 const floor=new Shape(),painted=new Shape(),duct=new Shape(),tubes=new Shape(),lit=new Shape(),frame=new Shape(),trim=new Shape();
 const x=-31.87,y=65.27,z=-4.856;
 const edge=u=>4.03+.39*sin(u*3)+.16*cos(7*u)+.24*sin(9*u)+.08*cos(18*u);
 const polar=(a,r,h)=>[x+r*cos(a),y+r*sin(a),h];
 floor.grid(192,1,(u,v)=>polar(u*TAU,edge(u*TAU)*v,z));
 painted.grid(192,1,(u,v)=>polar(u*TAU,edge(u*TAU)-.035*v,z+.002));
 for(const d of [2.01,2.087,3.491])painted.grid(144,1,(u,v)=>polar(TAU*u,d+v*.023,z+.003));
 for(let j=0;j<120;j++){
  const a=TAU*j/120;
  painted.box(polar(a,3.391,z+.0035),[j%5?.074:.183,.019,.003],a);
 }
 for(let j=0;j<4;j++){
  const a=PI*(.5*j+.25);
  const p=polar(a,3.07,z+.003);
  for(const q of [0,PI/2])painted.box(p,[.235,.022,.003],q);
 }
 surround(trim,[-30.25,57.125,-3.642],2.495,2.555,.23,.18,.23);
 surround(frame,[-30.25,57.166,-3.642],2.84,2.896,.397,.062,.205);
 surround(frame,[-25.65,72.767,-3.643],3.844,2.625,.217,.104,.098);
 put('moon • exit',...nameplate('出口   Exit','01    /    S O U T H',[-30.25,57.15,-1.806],1.47,.28,PI,'#473f37'));
 put('moon • north exit',...nameplate('展厅北门','L U N A R    /    0 1',[-25.65,72.82,-1.858],1.67,.313,0,'#433b35'));
 for(let s of [-1,1]){
  frame.box([-30.25+s*2.35,57.189,-3.042],[.14,.145,.84]);
  lit.box([-30.25+s*2.35,57.266,-3.042],[.074,.032,.734]);
 }
 // Backs of both signs.
 frame.box([-30.25,57.117,-1.806],[1.48,.051,.291]);frame.box([-25.65,72.858,-1.858],[1.68,.054,.32]);
 const cover=new Shape();
 for(let i=0;i<4;i++){
  const px=-32.02+2.18*i;
  for(let j=0;j<11;j++){
   if(i===2&&j>5&&j<10)continue;
   cover.box([px,57.836+j*1.417,-.415],[2.148,1.384,.086]);
  }
  if(i===0||i===3)for(let k=0;k<3;k++){
   const yy=59.77+k*5.21;
   frame.box([px,yy,-.465],[.165,3.56,.051]);
   lit.box([px,yy,-.496],[.108,3.45,.023]);
  }
 }
 for(let i=0;i<3;i++){
  const px=-37.72+i*.46;
  tubes.rod([px,57.14,-.017],[px,72.84,-.017],.103,.103,14);
  for(let j=0;j<8;j++)frame.rod([px,57.41+j*2,-.017],[px,57.5+j*2,-.017],.126);
 }
 duct.box([-34.15,65,-.031],[1.038,15.72,.47]);
 for(let i=0;i<15;i++){
  const py=57.84+i;
  frame.box([-34.15,py,-.033],[1.077,.061,.516]);
  if(i%3===0){
   frame.box([-35.83,py,-.368],[4.64,.073,.136]);
   for(const px of [-38,-33.66])tubes.rod([px,py,-.352],[px,py,.41],.023);
  }
 }
 for(const [mesh,k,m] of [[frame,'anodized',gunmetal],[lit,'lighting',white],[trim,'door liner',oxide],[duct,'duct',inox],
 [tubes,'services',brushed],[floor,'regolith floor',regolith],[painted,'calibration rings',paint('mineral paint',0xe1d7bc,18,.8,.01)],[cover,'panels',soffit]])put('moon • '+k,mesh,m);
 // Research staff area, same desk before and after the night shift.
 const lamp=new Shape(),shade=new Shape(),stem=new Shape(),notes=new Shape(),pages=new Shape(),clips=new Shape();
 lamp.disk(72.06,71.65,-3.62,.119,.119,.019,32);
 shade.rod([72.06,71.65,-3.59],[72.06,71.65,-3.514],.153,.065,32);
 shade.disk(72.06,71.65,-3.514,.066,.066,.018,32);
 for(const [a,b] of [[72.06,71.65],[73.812,71.61]]){
  stem.disk(a,b,-4.059,.143,.143,.011,24);
 }
 for(let i=0;i<4;i++){
  pages.box([73.873,72.049,-4.036+i*.045],[.33,.241,.04],i*.084);
  notes.box([73.873,72.049,-4.013+i*.045],[.344,.256,.007],i*.084);
 }
 for(let i=0;i<5;i++){
  const x=72.78+.107*i,y=71.551,h=-3.717+.018*sin(i*1.8);
  notes.box([x,y+.015,h],[.085,.006,.079],0);
  for(let j=0;j<3;j++)clips.box([x-.005,y+.02,h+.019-j*.015],[.056-j*.009,.004,.003]);
 }
 put('office • task shade',shade,gunmetal);put('office • task light',lamp,white);
 put('office • lamp foot',stem,inox);put('office • notes',notes,paint('straw',0xdcb773,0,.79,.01));
 put('office • papers',pages,porcelain);put('office • ink',clips,midnight);
}
function buildSite(put){
 const dust=new Shape(),posts=new Shape(),rails=new Shape(),pad=new Shape(),box=new Shape(),caps=new Shape(),lamp=new Shape(),clamp=new Shape();
 const r=rng(2301),z=-4.86;
 // Drape cotton sheets over unfinished display cases. Folds taper at the crown.
 for(const [x,y,w,d,h] of [[-37.85,66.11,1.35,2.18,1.77],[-24.68,59.18,1.79,2.39,1.5],[-24.65,61.25,1.48,1.67,1.13]]){
  const cover=(u,v)=>{
   const a=TAU*u,tx=cos(a),ty=sin(a),s=1/pow(tx**10+ty**10,.1);
   const t=max(0,(v-.16)/.84),fold=.044*sin(a*14+v*.6)+.027*cos(a*21-1.6*v);
   const scale=min(1,v/.16)*(.95+.18*t+.057*sin(PI*t)+fold*(.11+.89*t));
   return [x+tx*s*w*.54*scale,y+ty*s*d*.54*scale,z+.043+h*(1-t)+.032*sin(a*9)*t*t+.03*fold];
  };
  dust.grid(90,25,cover);
  for(let s of [-1,1])for(let b of [-1,1])caps.box([x+s*(w*.5-.09),y+b*(d*.5-.09),z+.082],[.12,.12,.155]);
 }
 const x=-24.46,y=66.08;
 for(const a of [-1,1])for(const b of [-1,1]){
  const p=[x+.65*a,y+1.324*b,z+.115];
  rails.rod(p,plus(p,[0,0,3.42]),.038,.038,10);
  caps.rod(plus(p,[-.081,0,0]),plus(p,[.081,0,0]),.113,.113,16);
  for(let i=0;i<4;i++)clamp.rod(plus(p,[0,0,.735*i+.06]),plus(p,[0,0,.735*i+.173]),.059);
 }
 for(let s of [-1,1]){
  for(let j=0;j<5;j++){
   const h=z+.23+j*.778;
   rails.rod([x+.65*s,y-1.324,h],[x+.65*s,y+1.324,h],.033);
   posts.rod([x-.65,y+1.324*s,h],[x+.65,y+1.324*s,h],.037);
  }
  rails.rod([x-.602,y+1.31*s,z+.29],[x-.602,y-1.31*s,z+2.45],.026);
 }
 for(let i=0;i<6;i++)posts.rod([x-.63,y+1.324,z+.565+.31*i],[x+.66,y+1.324,z+.565+.31*i],.025);
 pad.box([x,y,z+2.49],[1.46,2.956,.079]);
 for(let j=0;j<3;j++){
  const x=-26.72,y=59.22+j*1.45,h=.73+r()*.43;
  box.box([x,y,z+h/2+.096],[1.25,1.34,h]);
  for(let a of [-1,1]){
   pad.box([x+a*.46,y,z+.057],[.129,1.33,.114]);
   rails.box([x,y+a*.548,z+h+.107],[1.27,.062,.027]);
   rails.box([x-.633,y+a*.548,z+.096+h*.5],[.021,.064,h]);
  }
  posts.box([x-.644,y,z+h*.78],[.019,.64,.114]);
  for(let i=0;i<5;i++)caps.box([x-.66,y-.24+.12*i,z+h*.78],[.019,.06,.11]);
 }
 // Task light, inspection tags, and a spare acoustic panel against the partition.
 for(let j=0;j<4;j++){
  const x=-28.49+j*.149;
  pad.box([x,72.617-j*.06,z+1.285],[1.12,.052,2.57]);
 }
 const p=[-29.57,71.83,z+1.12];
 for(let i=0;i<3;i++)rails.rod(p,plus(p,[.43*cos(i*TAU/3),.43*sin(i*TAU/3),-1.12]),.023);
 rails.rod(p,plus(p,[0,0,1]),.025);
 for(let i of [-1,1]){
  caps.box([p[0]+i*.175,p[1],z+2.09],[.328,.14,.279]);
  lamp.box([p[0]+i*.175,p[1]-.076,z+2.09],[.27,.026,.21]);
 }
 for(const [mesh,k,m] of [[dust,'dust covers',paint('drop cloth',0xd6c1a1,12,.96,.01)],[posts,'ladder',amber],[rails,'rails',inox],
 [pad,'sheet',ash],[box,'cases',paint('packing board',0xb48752,8,.69,.05)],[caps,'wheels',inset],[clamp,'couplings',oxide],[lamp,'floodlight',white]])put('site • '+k,mesh,m);
}
// At the lamp the leaf ribs, soil line, hand tools and keyboard are in
// focus. Keep all of them on the same L-shaped bench across work shifts.
function deskDetails(put){
 const pot=new Shape(),compost=new Shape(),leaf=new Shape(),tip=new Shape(),stem=new Shape();
 const plastic=new Shape(),alum=new Shape(),trim=new Shape(),ceramic=new Shape();
 const rand=rng(9812),X=72.02,Y=72.66,Z=-4.07;
 const lathe=(mesh,x,y,z,path,n=48)=>mesh.grid(n,path.length-1,(u,v)=>{
  const [d,h]=path[Math.round(v*(path.length-1))];
  return [x+d*cos(TAU*u),y+d*sin(TAU*u),z+h];
 });
 lathe(pot,X,Y,Z,[[.001,.001],[.074,.001],[.078,.015],[.089,.028],[.102,.164],[.11,.167],[.111,.178],[.107,.182],[.098,.182],[.095,.157]]);
 for(let i=0;i<40;i++){
  const a=TAU*i/40;
  pot.rod([X+.088*cos(a),Y+.088*sin(a),Z+.032],[X+.101*cos(a),Y+.101*sin(a),Z+.162],.0025,.0025,5);
 }
 compost.disk(X,Y,Z+.165,.097,.097,.01,32);
 for(let j=0;j<15;j++){
  const a=j*2.41,c=cos(a),s=sin(a),h=.079+.013*j+rand()*.05,d=.107-.004*j,k=.112+rand()*.076;
  const end=[X+d*c,Y+d*s,Z+.162+h],tilt=.28+rand()*.68;
  stem.rod([X+.012*c,Y+.012*s,Z+.161],end,.0041,.002,6);
  (j%3?leaf:tip).grid(11,4,(u,v)=>{
   const f=k*u*tilt,t=2*v-1;
   const w=.288*k*t*pow(max(0,sin(PI*u)),.69)*(1+.07*sin(27*u));
   return plus(end,[f*c-w*s,f*s+w*c,k*(.41*sin(u*PI)+(.83-tilt)*u-.11*u*u)-abs(w)*.47]);
  });
 }
 // Key caps, frame and knurled lamp rim.
 for(let j=0;j<6;j++)for(let i=0;i<19;i++){
  if(j===5&&i>4&&i<11)continue;
  const space=j===5&&i===4;
  plastic.box([72.887+i*.031+(space?.093:0),71.776+j*.031,-4.045],[space?.212:.027,.025,.011]);
 }
 alum.rounded([73.17,71.971,Z+.013],[.616,.016,.018],.006);
 for(let i=0;i<2;i++)trim.disk(72.06,71.65,-3.577+i*.017,.146-.02*i,.146-.02*i,.007,52);
 alum.rod([72.06,71.65,-4.038],[72.06,71.65,-3.995],.038,.027,18);
 lathe(alum,72.06,71.65,-3.624,[[.125,0],[.156,.003],[.156,.019],[.153,.022]]);
 // Small pencil cup and a chart pencil resting against the pad.
 lathe(ceramic,72.434,71.545,Z,[[.001,.002],[.051,.002],[.058,.128],[.051,.131],[.047,.012]]);
 for(let j=0;j<7;j++){
  const a=j*2.39,t=cos(a),s=sin(a),k=.154+rand()*.068;
  const p=[72.434+.055*t,71.545+.055*s,Z+k];
  (j%2?trim:plastic).rod([72.434+.008*t,71.545+.008*s,Z+.01],p,.005,.005,8);
  alum.rod(p,plus(p,[.003*t,.003*s,.011]),.005,.001,7);
 }
 put('office • stoneware',pot,paint('matte slip',0xb4a696,18,.65,.04));
 put('office • topsoil',compost,loam);put('office • foliage',leaf,paint('shade leaf',0x345333,7));
 put('office • leaf buds',tip,paint('tip',0x72833e,7));put('office • stalk',stem,paint('stem',0x57602c,7));
 put('office • aluminium',alum,inox);put('office • pen cup',ceramic,gunmetal);
 put('office • trim',trim,bronze);put('office • keys',plastic,inset);
}
