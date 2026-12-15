// Local graphics are drawn at the resolution of the actual surface, then mapped into the scene.
function nameplate(text,subtitle,base,w,h,angle,background,ink='#fff8e2',mark=true){
 const cv=document.createElement('canvas');cv.width=1024;cv.height=192;
 const g=cv.getContext('2d');g.fillStyle=background;g.fillRect(0,0,1024,192);g.fillStyle=ink;
 const font='system-ui,"Noto Sans CJK SC","Microsoft YaHei",sans-serif';
 let l=mark?202:48;
 if(mark){
  g.lineWidth=7;g.strokeStyle=ink;g.beginPath();g.arc(103,96,54,0,TAU);g.stroke();
  g.beginPath();g.ellipse(103,96,83,22,-.53,0,TAU);g.stroke();
  g.beginPath();g.arc(171,48,10,0,TAU);g.fill();
 }
 g.font='600 80px '+font;g.fillText(text,l,103,785);
 g.font='500 32px '+font;g.fillText(subtitle,l+4,154,780);
 const p=(x,z)=>plus(base,[x*cos(angle),x*sin(angle),z]);
 const shape=new Shape().quad(p(-w/2,h/2),p(w/2,h/2),p(w/2,-h/2),p(-w/2,-h/2));
 const m=paint('sign '+text,0xffffff,10);m.bitmap=[1024,192,g.getImageData(0,0,1024,192).data];
 return [shape,m];
}
function wayfinding(put){
 const sign=(name,group,...params)=>put(name,...nameplate(...params),group);
 for(let s of [1,-1])sign('Transit • '+s,'station','航天中心     03','A E R O S P A C E    C E N T E R',[0,4.2-s*.138,3.55],6.15,.9,s===1?0:PI,'#102734','#f2ede5');
 sign('Kiosk • front','district','小  卖  部','C O R N E R     S T O R E',[-26.435,30.4,-.85],2.94,.443,PI/2,'#862b19','#ffeac2',false);
 sign('Museum • name','rooms','航天科普馆','S P A C E    M U S E U M',[0,61.53,2.94],6.01,1.06,0,'#263d45');
 const panels=new Shape().box([0,61.71,2.94],[6.26,.31,1.22]);
 put('Museum • header',panels,basalt,'rooms');
 sign('Gallery • lettering','rooms','月球基地','L U N A R    B A S E',[-31.15,56.68,-1.22],3.05,.54,0,'#38474b');
 // Each route marker has two connected surfaces. Keep the route centreline clear.
 for(const [x,y,s,t] of [[-11.5,30.5,'航天科普馆','SPACE MUSEUM'],[39.4,59.3,'科研楼','RESEARCH'],[-43.4,68.75,'航天展区','EXHIBITION'],[53.3,101.7,'仿真火星农场','MARS CROP LAB']]){
  const posts=new Shape().box([x,y,-4.01],[1.6,.18,1.72]);
  put('marker '+x,posts,basalt);
  sign('marker face '+x,'district',s,t,[x,y-.098,-3.48],1.54,.31,0,'#132938');
  put('marker light '+x,new Shape().box([x,y-.096,-3.265],[1.46,.02,.027]),gold);
 }
 const runway=new Shape(),floor=new Shape(),lines=new Shape();
 for(let i=0;i<27;i++){
  let x=i-13;
  runway.box([x,2.22,.012],[.66,.062,.012]);
  if(i%3===0)floor.box([x,2.45,.014],[.17,.022,.012]);
 }
 for(let i=0;i<2;i++)for(let s of [-1,1]){
  const x=7*s+(i?2.94:-2.94);
  lines.rod([x,16,.53],[x,21.1,-1.94],.019);
  lines.rod([x,23,-1.94],[x,28,-4.37],.019);
 }
 put('safety • guide',runway,bronze,'station');put('safety • inlay',floor,white,'station');put('stairs • light',lines,gold,'station');
 const trays=new Shape(),strips=new Shape(),bar=new Shape();
 for(let i=0;i<5;i++){
  const z=-3.64+i*.41;
  strips.box([-27.51,29.15,z+.002],[.03,2.58,.035]);
 }
 for(let i=0;i<9;i++){
  let y=28.15+i*.273;
  trays.disk(-26.29,y,-2.76,.063,.063,.194,14);
  bar.disk(-26.29,y,-2.72,.038,.038,.063,12);
 }
 put('shop • enamel',trays,clay);put('shop • metal caps',bar,silver);put('shop • inset rail',strips,white);
 // The dark vestibule and exhibition ceiling need their own light sources.
 const fixtures=new Shape(),tracks=new Shape();
 for(const x of [-12,-5.3,3,9]){
  tracks.box([x,84,5.62],[.135,35,.13]);
  for(let j=0;j<10;j++)fixtures.disk(x,68+3.4*j,5.57,.154,.154,.1,12);
 }
 put('hall • gallery lighting',fixtures,white,'rooms',true);put('hall • track',tracks,basalt,'rooms',true);
}
function interiors(key){
 const {list,put}=builder(),home=key.startsWith('home'),classroom=key.endsWith('classroom');
 installPassages(roomFor(key),put);fitDwelling(key,put);
 const oak=new Shape(),metal=new Shape(),fixtures=new Shape(),walls=new Shape(),mat=new Shape(),planter=new Shape(),greenery=new Shape();
 function plant(x,y,z,s){
  const rnd=rng(76);
  planter.disk(x,y,z+.26*s,s*.17,s*.17,.26*s,20);
  for(let j=0;j<18;j++){
   let a=j*2.4,L=.55+.7*rnd();
   greenery.grid(2,7,(u,v)=>{
    let d=v*s*L*.38,dx=(u-.5)*s*.13*sin(v*PI);
    return [x+d*cos(a)-dx*sin(a),y+d*sin(a)+dx*cos(a),z+.21*s+(.56*sin(v*2.38)+.18*v)*s*L-.033*abs(u-.5)*sin(v*PI)];
   });
  }
 }
 if(classroom){
  for(let i=0;i<7;i++)metal.box([.015,i*1.43,1.748],[.068,.065,1.81]);
  for(let k=0;k<2;k++)metal.box([.01,4.3,.93+1.64*k],[.061,8.59,.062]);
  for(let i=0;i<3;i++)for(let j=0;j<3;j++){
   let x=1.24+i*2.36,y=1.6+2.63*j;
   for(let s of [-1,1])metal.rod([x+s*.5,y,3.14],[x+s*.5,y,2.93],.011);
   metal.box([x,y,2.92],[1.43,.21,.06]);fixtures.box([x,y,2.876],[1.35,.16,.044]);
  }
  for(let k=0;k<2;k++){
   oak.box([3.625,.154,1.08+1.51*k],[5.41,.066,.069]);
   oak.box([.967+.0+5.318*k,.15,1.84],[.075,.065,1.56]);
  }
  oak.box([3.76,.71,.55],[1.6,.48,.96]);oak.box([3.76,.71,1.05],[1.73,.63,.075]);
  metal.box([3.76,.967,.58],[1.36,.03,.53]);
  for(let i=0;i<3;i++)walls.box([4.17,.8,1.105+i*.038],[.31,.24,.031],.052*i);
  for(let i=0;i<5;i++)oak.box([7.143,1.1+1.25*i,1.75],[.068,1,.82]);
  for(let i=0;i<5;i++)walls.box([7.103,1.1+1.25*i,1.75],[.068,.9,.72]);
  for(let i=0;i<10;i++)mat.box([3.6,.428+i*.86,.008],[7.19,.005,.008]);
  plant(.45,.62,0,1.42);plant(6.85,.54,0,1.07);
  const clock=new Shape(),hands=new Shape();
  clock.grid(48,1,(u,v)=>[6.67+cos(TAU*u)*.216*(1-.999*v),.09,2.27+sin(TAU*u)*.216*(1-.999*v)]);
  hands.rod([6.67,.108,2.27],[6.55,.108,2.36],.011);hands.rod([6.67,.109,2.27],[6.71,.109,2.39],.013);
  put('clock dial',clock,ivory,'rooms');put('clock hands',hands,basalt,'rooms');
 }else if(!home){
  const rug=new Shape().box([2.31,2.78,.019],[2.37,2.73,.031]);
  put('woven rug',rug,paint('flax',0x987358,8),'rooms');
  for(let x of [.68,2.93,3.43,5.65]){
   oak.box([x,6.048,1.6],[.065,.124,1.72]);
   walls.grid(42,6,(u,v)=>[x+u*.47-.24,5.89+.075*cos(u*PI*10),.13+v*2.57+.017*sin(15*u)]);
  }
  oak.box([3.1,6.046,1.88],[5.2,.09,.064]);
  for(let i=0;i<6;i++){
   oak.box([6.06,1.75, .28+i*.365],[.28,2.76,.037]);
   for(let j=0;j<12;j++)(j%2?walls:mat).box([6.02,.54+j*.08,.41+i*.365],[.158,.072,.219+(j%3)*.036]);
  }
  metal.rod([4.27,4.81,0],[4.27,4.81,1.78],.024);
  fixtures.grid(40,2,(u,v)=>[4.27+(.32-v*.14)*cos(u*TAU),4.81+(.32-v*.14)*sin(u*TAU),1.46+.38*v]);
  plant(5.55,3.286,0,1.12);plant(.72,5.35,0,1.1);
  oak.box([2.47,3.01,2.75],[2.36,.3,.1]);
  fixtures.box([2.47,3.01,2.69],[2.32,.24,.025]);
 }else{
  // Keep the window's original rocket sightline clear.
  metal.box([2.4,6.35,.83],[3.99,.25,.042]);
  for(let x of [.18,4.59])fixtures.box([x,3.24,2.932],[.025,5.98,.022]);
  for(let i=0;i<4;i++)oak.box([.23+i*.078,4.51,.1],[.025,3.49,.08]);
  plant(.68,6,.01,.87);
  for(let i=0;i<10;i++)mat.box([.318+4.36*(i%2),1.3+.45*i,2.9],[.084,.12,.043]);
 }
 // Background elevations stay behind actual glazing and are removed in the section view.
 for(let i=0;i<14;i++){
  const h=2.3+(i*47%11)*.46,bldg=new Shape();
  let corner=classroom?[-30+(i%3)*5,4*i-22,h/2-4.4]:[i*4-24,31+i%4*2,h/2-4];
  bldg.box(corner,[3.52,3.55,h]);put('distant city '+i,bldg,i%2?teal:silver,'rooms',true);
 }
 put('carpentry',oak,timber,'rooms');put('window rails',metal,basalt,'rooms');
 put('diffusers',fixtures,white,'rooms',true);put('linen',walls,ivory,'rooms');
 put('painted steel',mat,paint('enamel',0x425970),'rooms');put('stoneware',planter,clay,'rooms');
 put('indoor plants',greenery,paint('pothos',0x538046,7),'rooms');return list;
}

// The two light signatures stay on the moving shell. Both run outside the front
// profile, leaving the front glazing continuous and the only door on the side.
function fitShuttle(put){
 platformDetail(put);
 const trim=new Shape(),lens=new Shape();
 const led=(u,v,s,d)=>{
  const y=.29+u*.84,z=.405+.069*u+v*(.034-.012*u);
  return [-3.59+.706*y*y*.61+.032*y**4+.38*(z-.41)-d,s*y,z];
 };
 for(let s of [-1,1]){
  trim.grid(28,1,(u,v)=>led(u,v*3-1,s,.026));
  lens.grid(28,1,(u,v)=>led(.032+.93*u,v,s,.032));
 }
 // A single moulding surrounds the skylight, two warm strips under the
 // window reveals stop at the door pocket and do not move with the leaf.
 const liner=new Shape(),cove=new Shape(),rail=new Shape(),edge=new Shape();
 const seatShell=new Shape(),cloth=new Shape(),backing=new Shape(),welt=new Shape(),stands=new Shape();
 const pivot=new Shape(),amberTrim=new Shape();
 const roof=(t,d,h)=>{
  const i=Math.min(3,Math.floor(t*4)),s=(4*t-i);
  const a=PI*.5*(i+min(1,s*1.25)),x=(i===0||i===3?1:-1)*1.355,y=(i<2?1:-1)*.326;
  const v=y+d*sin(a);
  return [x-.021+d*cos(a),v,2.119-.136*v*v+h];
 };
 for(const [mesh,d,w,h] of [[rail,.241,.079,-.005],[cove,.249,.026,-.011],[liner,.231,.013,-.008]]){
  mesh.grid(80,2,(u,v)=>roof(u,d+w*v,h));
 }
 for(const r of [-1,1]){
  const y=r*.654;
  liner.rod([-1.66,y,2.071],[1.63,y,2.071],.028,.028,12);
  for(let i=0;i<3;i++){
   if(i===1&&r===1)continue;
   const x=1.32*(i-1),offset=i===2&&r>0?.176:0;
   const Y=r*(1.333-offset);
   rail.rounded([x,Y,.681],[1.28,.172,.082],.034,0,2);
   edge.rounded([x,Y-r*.087,.672],[1.133,.017,.032],.008);
   cove.rounded([x,Y-r*.097,.677],[.936,.009,.011],.004);
   liner.rounded([x,r*(1.29-offset),.326],[1.276,.073,.538],.049,0,2);
   cove.rounded([x,r*(1.252-offset),.076],[1.15,.009,.008],.003);
   for(let j=0;j<10;j++)edge.box([x-.49+j*.024,r*(1.251-offset),.171],[.01,.009,.096]);
  }
  rail.rounded([0,r*.315,.006],[4.96,.023,.011],.005);
  edge.rounded([0,r*.334,.005],[4.96,.011,.009],.004);
 }
 // Perforated microfibre overhead insert. Follow the actual roof's curvature.
 const panel=new Shape();
 panel.grid(2,24,(u,v)=>{
  const y=(v-.5)*1.112,x=(2*u-1)*(1.367+sqrt(max(0,.219**2-max(0,abs(y)-.337)**2)));
  return [x-.021,y,2.124-.136*y*y];
 });
 edge.rounded([-2.057,0,.543],[.08,1.41,.234],.038,0,2);
 rail.rounded([-2.076,0,.38],[.106,1.78,.043],.015);
 cove.rounded([-2.02,0,.375],[.016,.54,.012],.005);
 for(const x of [-.919,1.221])for(const y of [-.704,.704]){
  // Narrow pedestal, service cover, inner cushion, shell and separate head roll.
  stands.rounded([x+.036,y,.044],[.55,.452,.085],.04,0,2);
  pivot.rounded([x+.037,y,.183],[.342,.341,.296],.067,-.19,2);
  backing.rounded([x+.015,y,.343],[.506,.496,.083],.035,0,2);
  seatShell.rounded([x,y,.412],[.746,.606,.112],.05,0,3);
  seatShell.rounded([x+.279,y,.748],[.147,.604,.692],.071,.139,3);
  cloth.rounded([x-.064,y,.493],[.653,.563,.119],.058,-.045,3);
  cloth.rounded([x+.182,y,.783],[.159,.547,.552],.077,.134,3);
  welt.rounded([x+.302,y,1.043],[.201,.53,.089],.043,.14,2);
  cloth.rounded([x+.276,y,1.114],[.217,.537,.198],.096,.14,3);
  backing.rounded([x+.367,y,.784],[.042,.49,.389],.021,.139,2);
  seatShell.rounded([x+.386,y,.791],[.034,.458,.33],.016,.139,2);
  amberTrim.rounded([x+.427,y,.934],[.024,.169,.028],.012,.139);
  for(let r of [-1,1]){
   const yy=y+r*.286;
   pivot.rounded([x+.198,yy,.575],[.066,.047,.222],.021,.18,2);
   welt.rounded([x-.03,yy,.652],[.536,.052,.043],.02,-.024,2);
   backing.rounded([x-.03,yy,.632],[.48,.046,.026],.012,-.024);
   pivot.rod([x+.196,yy,.61],[x+.196,yy+r*.039,.61],.031,.031,16);
   backing.rounded([x+.364,y+r*.181,.594],[.028,.039,.063],.013,.139);
  }
  for(let j=0;j<5;j++)backing.rounded([x+.151,y,.16+j*.018],[.016,.222,.007],.003,-.19);
 }
 const lining=paint('cab lining',0x9b8470,0,.51,.17);
 const saddle=paint('saddle upholstery',0xb26a3c,12,.71,.02);
 for(const [id,mesh,material] of [['valance',liner,lining],['roof panel',panel,paint('woven headliner',0xcab49c,19,.8,.014)],
  ['rail',rail,brushed],['door reveals',edge,inset],['indirect lighting',cove,paint('honey strip',0xffbe78,4)],
  ['seat shell',seatShell,paint('seat pearl',0xbfb2a1,0,.34,.19)],['seat trim',amberTrim,bronze],
  ['seat cushion',cloth,saddle],['seat backing',backing,paint('smoked trim',0x363b41,0,.37,.17)],
  ['seat welt',welt,paint('seat piping',0x653f31,12,.62,.038)],['seat foot',stands,basalt],['seat pivot',pivot,brushed]]){
  put('pod_cabin_'+id,mesh,material,'pod',false,0,'pod');
 }
 put('pod_headlamp_gasket',trim,basalt,'pod');
 put('pod_headlamp_lens',lens,ice,'pod');
}
function galleryFitout(put){
 const c=LAYOUT.ring;
 const handrail=new Shape(),runner=new Shape(),cove=new Shape(),base=new Shape(),seats=new Shape(),ceiling=new Shape();
 for(let r of [-3.7,.6]){
  cove.grid(160,1,(u,v)=>ringPoint(u*TAU,r+v*.099,c+3.48));
  base.grid(160,1,(u,v)=>ringPoint(u*TAU,r+.16*v,c+.011));
 }
 for(let r of [-3.1,-.16])runner.grid(160,1,(u,v)=>ringPoint(u*TAU,r+.066*v,c+.018));
 const here=(u,h)=>ringPoint(u*TAU,.92,c+h);
 for(let h of [.12,.93])handrail.grid(192,1,(u,v)=>here(u,h+v*.057));
 for(let i=0;i<48;i++){
  const a=i*TAU/48;
  ceiling.grid(9,1,(u,v)=>ringPoint(a+v*.006,-4.19+5.2*u,c+3.482));
  if(![1,6,15,22,26,31,40,46].includes(i))continue;
  for(let j=0;j<4;j++){
   const r=-3.93+j*.129;
   seats.sweep(12,u=>[[0,0],[.117,0],[.117,.067],[0,.067]].map(([offset,h])=>ringPoint(a+.125*u,r+offset,c+.405+h)));
  }
  for(let d of [.01,.11])base.box(ringPoint(a+d,-3.68,c+.21),[.49,.19,.42],a+.34);
 }
 put('orbital • guard',handrail,silver);put('orbital • brass line',runner,bronze);put('orbital • recess',ceiling,basalt);
 put('orbital • coves',cove,white);put('orbital • trim',base,basalt);put('orbital • seats',seats,timber);
 skyFloor(put);
 const bands=new Shape(),floor=new Shape(),brass=new Shape();
 for(const [x,y,rx,ry] of [[66,41,8,12],[-67,69,5.6,30],[-6,130,14,4.3]]){
  const border=(u,d,z)=>[x+(rx+d)*cos(u*TAU),y+(ry+d)*sin(u*TAU),z];
  floor.grid(128,1,(u,v)=>border(u,.51+v*1.75,-4.846));
  bands.grid(128,1,(u,v)=>border(u,.16+.052*v,-4.727));
  brass.grid(128,1,(u,v)=>border(u,2.13+.082*v,-4.834));
  for(let j=0;j<50;j++)brass.grid(2,1,(u,v)=>border((j+.025*u)/50,.57+v*(j%5===0?1.3:.42),-4.833));
 }
 put('garden • dial',floor,timber,'garden');put('garden • hour',brass,bronze,'garden');put('garden • pool light',bands,white,'garden');
}

// The station screen doors and the vehicle leaf have independent guide rails.
// Their bands, free edges and glazing are attached to the moving parts.
function platformDetail(put){
 const stripes=new Shape(),stiles=new Shape(),band=new Shape(),line=new Shape(),tread=new Shape();
 const frit=paint('printed ivory frit',0xf5ead1,0,.61,.07);
 for(const s of [-1,1]){
  const edge=new Shape(),gate=new Shape(),mark=new Shape(),link=s===1?'gateE':'gateW';
  for(const x of [.67,1.25])edge.box([s*x,1.834,.751],[.022,.057,1.484]);
  gate.box([s*.96,1.835,.968],[.57,.032,.084]);
  mark.box([s*.96,1.835,.89],[.57,.032,.018]);
  for(const y of [1.813,1.857])for(const t of [-1,1])
   mark.rod([s*.925,y,.966+.028*t],[s*.997,y,.966],.008);
  put('platform / moving stile '+s,edge,basalt,'station',false,0,link);
  put('platform / moving band '+s,gate,amber,'station',false,0,link);
  put('platform / moving arrow '+s,mark,frit,'station',false,0,link);
  const x=s*7.3;
  band.box([x,1.731,.968],[13.4,.032,.084]);
  stripes.box([x,1.731,.89],[13.4,.034,.017]);
  for(let j=0;j<=8;j++){
   const p=s*(.616+13.368*j/8);
   stiles.box([p,1.731,.743],[.035,.047,1.481]);
   stiles.box([p,1.731,.157],[.075,.068,.291]);
  }
  for(let j=0;j<7;j++)stripes.box([s*(1.52+.086*j),1.73,.968],[.026,.039,.052]);
  line.box([s*.607,1.747,1.247],[.016,.04,.383]);
  for(let j=0;j<6;j++)tread.box([s*(j+.5)*.095,1.415,.002],[.026,.208,.004]);
 }
 put('platform / fixed stiles',stiles,brushed,'station');
 put('platform / fixed frit',stripes,frit,'station');
 put('platform / fixed band',band,midnight,'station');
 put('platform / light guides',line,ice,'station');
 put('platform / bridge tread',tread,inset,'station',false,0,'bridge');
 // Follow the sloping door glass, rather than placing straight mullions in midair.
 const frame=new Shape(),mark=new Shape(),seal=new Shape(),edge=new Shape();
 const curve=z=>1.35-.109*(z-.77)-.239*(z-.77)**2;
 for(const s of [-1,1]){
  for(let j=0;j<18;j++){
   const a=.771+.958*j/18,b=.771+.958*(j+1)/18;
   frame.rod([1.29+.569*s,curve(a)-.009,a],[1.29+.569*s,curve(b)-.009,b],.024,.024,10);
  }
  seal.box([1.29+s*.571,1.326,.666],[.037,.05,.191]);
  for(const z of [.798,1.696])frame.box([1.29,curve(z)+s*.011,z],[1.147,.018,.046]);
  for(const z of [.903,.934])mark.box([1.29,curve(z)+s*.012,z],[1.087,.009,z>.92?.008:.019]);
  for(const h of [.118,.158])edge.box([s*.616,1.285,h],[.03,.194,.027]);
  edge.box([s*.612,1.16,.011],[.028,.31,.018]);
 }
 put('pod / sliding door surround',frame,inset,'pod',false,0,'door');
 put('pod / sliding door reveal',seal,basalt,'pod',false,0,'door');
 put('pod / sliding glass print',mark,frit,'pod',false,0,'door');
 put('pod / sill returns',edge,amber,'pod',false,0,'pod');
}
