// Built-in joinery, finishes and lighting are authored on the finished floor plane.
// Rounds are true geometry; the atlas for each instrument belongs to that instrument.
const ash=paint('rift ash',0xc59566,8,.44,.05),walnut=paint('oiled walnut',0x935a38,8,.48,.06);
const midnight=paint('ink lacquer',0x294155,0,.34,.27),fogBlue=paint('felt blue',0x597789,12,.88,.015);
const lacquer=paint('pearl lacquer',0xe3ded2,0,.38,.21),brushed=paint('pewter',0x778591,0,.31,.73);
const porcelain=paint('bone china',0xf2e6d2,0,.27,.03),amber=paint('saffron',0xe59443,0,.38,.18);
function softBlock(s,x,y,z,w,d,h,r=.05){
 r=min(r,d*.49,w*.49,h*3);
 const pt=(u,v)=>{
  const id=min(3,Math.floor(u*4)),t=(id+clamp((4*u-id)*1.25))*PI/2;
  const [a,b]=[[1,1],[-1,1],[-1,-1],[1,-1]][id];
  const [dr,dz]=[[.011,0],[0,.011],[0,h-.011],[.011,h]][v];
  return [x+(w*.5-r)*a+(r-dr)*cos(t),y+(d*.5-r)*b+(r-dr)*sin(t),z+dz];
 };
 s.grid(40,3,(u,v)=>pt(u,Math.round(3*v)));
 for(const v of [0,3])s.grid(40,1,(u,t)=>blend(pt(u,v),[x,y,z+(v?h:0)],t*.99999));
}
function graphic(name,w,h,fn){
 const c=document.createElement('canvas');c.width=w;c.height=h;
 const g=c.getContext('2d');
 fn(g,w,h);
 const m=paint(name,0xffffff,10,.5,0);
 m.bitmap=[w,h,g.getImageData(0,0,w,h).data];
 return m;
}
function lettering(g,t,x,y,size,tint='#f6f2e5',weight=500){
 g.fillStyle=tint;g.font=weight+' '+size+'px "Noto Sans CJK SC","Microsoft YaHei",system-ui,sans-serif';g.fillText(t,x,y);
}
function panelAt(x,y,z,angle,w,h){
 const p=(u,v)=>[x+w*(u-.5)*cos(angle),y+w*(u-.5)*sin(angle),z+h*(.5-v)];
 return new Shape().quad(p(0,0),p(1,0),p(1,1),p(0,1));
}
function orbitalGraphic(name,caption,sub){
 return graphic(name,1200,600,(g,w,h)=>{
  g.fillStyle='#112433';g.fillRect(0,0,w,h);g.lineWidth=1;g.strokeStyle='#253e4e';

  for(let i=0;i<20;i++){
   const r=12+i*13;g.beginPath();g.arc(857,295,r,0,TAU);g.stroke();
  }
  g.fillStyle='#273e4e';g.beginPath();g.arc(857,295,126,0,TAU);g.fill();
  g.fillStyle='#759aa5';g.beginPath();g.arc(857,295,126,-1.8,1.36);g.ellipse(830,300,49,125,-.21,1.6,4.74,true);g.fill();
  for(let j=0;j<3;j++){
   const t=-.63+j*.48;g.lineWidth=2.2;g.strokeStyle=['#efb064','#b4d4d8','#517786'][j];
   g.beginPath();g.ellipse(857,295,319,111+j*17,t,0,TAU);g.stroke();
   g.fillStyle=g.strokeStyle;g.beginPath();g.arc(857+319*cos(t),295+319*sin(t),8,0,TAU);g.fill();
  }
  g.fillStyle='#e9aa58';g.fillRect(61,67,48,5);
  lettering(g,'航天中心    /    AEROSPACE CENTER',60,123,22,'#becdd0');
  lettering(g,caption,56,266,59,'#fbf6e8',600);lettering(g,sub,60,322,24,'#9ebcc7');
  g.fillStyle='#365060';g.fillRect(60,390,385,2);
  for(let i=0;i<3;i++){g.fillStyle=i===1?'#edaa54':'#59869b';g.fillRect(60,422+i*30,[279,182,335][i],9)}
 });
}
function fitResearch(put){
 const a=new Shape(),b=new Shape(),dark=new Shape(),metal=new Shape(),cove=new Shape(),lit=new Shape(),backing=new Shape(),glasswork=new Shape();
 const mount=(name,s,m,roof=false)=>put('research interior / '+name,s,m,'rooms',roof);
 const sign=(title,en,at,w,h,theta,col='#233d4b')=>mount(title,...nameplate(title,en,at,w,h,theta,col,'#fff5dc',false));
 const z=-4.838;
 // The office is a room inside the taller glazed podium. Continue its enclosure
 // up to the structural slab, with a recessed band above the staff entrance.
 for(const [x,y,W,D] of [[58.09,77,.181,13],[66.5,70.59,16.98,.18],[66.5,83.41,16.98,.18],[74.91,77,.18,13]]){
  backing.box([x,y,-.233],[W,D,2.294]);
 }
 for(const y of [70.62,83.38])metal.box([58.002,y,-1.918],[.16,.134,5.66]);
 for(const y of [72.82,80.19]){
  const span=y<76?4.36:6.38;
  a.box([57.944,y,-3.24],[.106,span,3.19]);
  for(let j=0;j<Math.floor(span/.41);j++)dark.box([57.885,y-span/2+.21+.41*j,-3.24],[.013,.015,3.19]);
 }
 dark.box([57.85,76,-1.978],[.28,4.64,.716]);metal.box([57.85,76,-1.618],[.31,4.68,.038]);
 sign('科研办公室','R E S E A R C H    S T U D I O',[57.702,76,-2.016],2.61,.51,-PI/2);
 sign('排班室','S C H E D U L I N G',[60.7,77.884,-2.175],1.64,.31,0);
 sign('科研楼','R E S E A R C H    C E N T E R',[53,64.848,-.22],5.7,1.06,0);
 sign('温室通道','G R E E N H O U S E',[53.65,88.743,-1.895],2.92,.48,PI);
 sign('种植温室','G R O W I N G    H A L L',[56.12,102.883,-2.003],2.49,.41,0);
 dark.box([53.65,88.938,-1.895],[3.12,.364,.55]);
 dark.box([56.12,102.95,-2.003],[2.61,.118,.47]);
 // Flush reader, door indicator and a recessed kick rail. Keep the transfer
 // zone at the inside corner completely clear at full leaf extension.
 for(const [x,y,t] of [[57.85,78.47,0],[58.21,74.47,1],[59.23,77.856,2],[59.34,78.097,3]]){
  const sx=[-1,1,0,0][t],sy=[0,0,-1,1][t];
  dark.box([x,y,z+1.21],sx?[.074,.185,.295]:[.185,.074,.295]);
  lit.box([x+.04*sx,y+.04*sy,z+1.262],sx?[.01,.106,.016]:[.106,.01,.016]);
 }
 for(const [x,y,w,d]of [[66.5,70.702,16.63,.044],[66.5,83.298,16.63,.044],[58.199,72.83,.038,4.27],[58.199,80.16,.038,6.26],[74.8,77,.04,12.56],[64.27,80.6,.04,5.35],[59.07,77.88,1.73,.04],[62.77,77.88,2.65,.04]]){
  dark.box([x,y,z+.052],[w,d,.104]);
 }
 // The east light now has true reveals, drop shades, a sill and an inset runway.
 a.box([74.77,77,-4.21],[.37,12.63,.05]);
 dark.box([74.72,77,-1.832],[.17,12.63,.18]);
 for(let i=0;i<5;i++){
  const y=71.96+2.52*i,d=[.26,.12,.39,.24,.56][i];
  glasswork.box([74.706,y,-1.92-d/2],[.018,2.44,d]);
  metal.box([74.706,y,-1.92-d],[.044,2.45,.028]);
 }
 for(const y of [70.77,83.23]){
  a.box([66.5,y,-1.784],[16.47,.155,.328]);
  lit.box([66.5,y,-1.95],[16.3,.099,.019]);
  for(const x of [59.3,62.3,65.3,68.3,71.3,74.3])metal.box([x,y<77?70.711:83.288,-3.292],[.014,.022,2.67]);
 }
 // Low drawing library and a communal project island. Clear route runs along y=76.
 const islandX=68.48,islandY=77.995;
 softBlock(dark,islandX,islandY,z,3.97,.91,.129,.175);
 softBlock(b,islandX,islandY,z+.129,4.23,1.11,.726,.193);
 softBlock(a,islandX,islandY,z+.855,4.39,1.21,.067,.212);
 for(const y of [77.431,78.558]){
  for(let i=0;i<4;i++)metal.box([67.25+i*.82,y,z+.432],[.012,.014,.595]);
  dark.box([68.46,y,z+.66],[3.89,.019,.023]);
 }
 // Tackable wall behind the access reader. An inset keeps the entrance corner clear.
 dark.box([58.226,72.625,z+1.58],[.081,2.65,1.51]);
 mount('crop cycle',panelAt(58.27,72.625,z+1.58,PI/2,2.57,1.43),orbitalGraphic('crop wall','空间植物实验','ORBITAL BOTANY   /   STUDIO'));
 // The north partition aligns with the scheduling opening. Place the
 // instrument cabinet beyond the end of the retracted track.
 softBlock(dark,63.46,77.63,z,1.1,.467,.085,.056);
 softBlock(b,63.46,77.63,z+.085,1.17,.538,.795,.064);
 softBlock(a,63.46,77.63,z+.88,1.19,.55,.045,.04);
 for(const h of [.28,.53,.78])metal.box([63.46,77.356,z+h],[.82,.016,.023]);
 dark.box([63.48,77.873,z+1.55],[.68,.046,.832]);
 mount('specimen',panelAt(63.48,77.845,z+1.55,0,.626,.775),graphic('plant specimen',540,672,(g,w,h)=>{
  g.fillStyle='#ebdfca';g.fillRect(0,0,w,h);
  lettering(g,'01   /   GLYCINE',49,71,24,'#374851',600);
  g.strokeStyle='#526b5c';g.lineWidth=5;g.beginPath();g.moveTo(212,583);g.quadraticCurveTo(227,321,315,187);g.stroke();
  for(let i=0;i<6;i++){
   g.fillStyle=i%2?'#5f7d6a':'#8b9f71';g.beginPath();g.ellipse(210+17*i+(i%2?80:-57),467-60*i,90,40,(i%2?-1:1)*.76,0,TAU);g.fill();
  }
 }));
 const top=z+.922;
 for(let i=0;i<4;i++)b.box([67.58+.015*i,78,top+.005+i*.009],[.97,.62,.009],-.04+i*.025);
 for(let i=0;i<3;i++)a.rod([68.29+i*.132,77.69,top+.058],[68.29+i*.132,78.44,top+.058],.058,.058,24);
 for(let s of [-1,1]){
  dark.rod([islandX+1.56*s,islandY,-1.6],[islandX+1.56*s,islandY,-2.318],.012);
 }
 softBlock(cove,islandX,islandY,-2.374,3.84,.23,.105,.095);
 softBlock(lit,islandX,islandY,-2.387,3.69,.166,.032,.071);
 const archive=new Shape();
 for(const [x,y,w] of [[69.64,71.026,3.05],[69.27,82.963,8.66]]){
  dark.box([x,y,z+.069],[w-.15,.507,.138]);
  a.box([x,y,z+.9],[w,.61,.06]);b.box([x,y,z+.497],[w-.04,.556,.731]);
  for(let i=0;i<Math.floor(w/.7);i++){
   const X=x-w/2+.35+.7*i,Y=y+(y>77?-.284:.284);
   metal.box([X,Y,z+.751],[.18,.024,.025]);metal.box([X+.336,Y,z+.501],[.009,.01,.72]);
   if(i%4===2)for(let j=0;j<5;j++)(j%3===0?a:archive).box([X-.24+.088*j,y,z+1.107],[.081,.29,.354],.006*j);
  }
 }
 // Small objects are supported by the real desktops. Leave the diary drawer and meal clear.
 for(const [i,x,y] of [[0,71.8,71.35],[1,61,71.35],[2,65,71.35],[3,65,79.5],[4,69,79.5]]){
  lit.disk(x+.26,y+.30,-3.618,.113,.113,.012,20);
  for(let j=1;j<=4;j++)metal.box([x+1.365,y+.4+.041*j,-4.049],[.55,.007,.006]);
  softBlock(metal,x+1.827,y+.62,-4.068,.071,.119,.033,.034);
  if(i===0||i===3){
   const X=x+(i===0?.866:.545),Y=y+.673;
   b.disk(X,Y,-3.932,.053,.053,.138,26);dark.disk(X,Y,-3.929,.044,.044,.009,22);
   b.grid(18,8,(u,v)=>[X+.044+(.045+.009*cos(v*TAU))*sin(PI*u),Y+.009*sin(TAU*v),-3.998+(.044+.009*cos(v*TAU))*cos(u*PI)]);
  }
 }
 // Planter at the unused corner, well outside the work chair and walk paths.
 const leaves=new Shape(),planters=new Shape(),random=rng(591);
 for(const [x,y,s]of [[59.07,71.67,.96],[73.77,81.78,1.1],[69.91,78,.38],[56.54,81.89,1.43],[49.74,71.4,1.57]]){
  const Z=s<.5?top:x<58?-4.845:z;
  planters.disk(x,y,Z+.53*s,.267*s,.267*s,.53*s,36);
  dark.disk(x,y,Z+.536*s,.241*s,.241*s,.02*s,28);
  for(let i=0;i<22;i++){
   const t=2.399*i,L=(.46+random()*.95)*s,r=(.2+random()*.34)*s;
   leaves.grid(4,10,(u,v)=>{
    const R=r*v,d=(u-.5)*.225*s*sin(v*PI);
    return [x+cos(t)*R-sin(t)*d,y+sin(t)*R+cos(t)*d,Z+.53*s+L*(v-.48*v**4)+.3*v*s-.44*abs(d)];
   });
  }
 }
 mount('fluted base',planters,porcelain);mount('alocasia',leaves,paint('alocasia',0x456c48,7));
 mount('binders',archive,midnight);mount('ash',a,ash);mount('ceramic',b,lacquer);mount('brushed steel',metal,brushed);
 mount('skirting and readers',dark,midnight);mount('office bulkhead',backing,ivory,true);
 mount('linen shades',glasswork,paint('natural linen',0xd7ccba,12));mount('baffles',cove,inset,true);mount('task lighting',lit,white);
 // Ribs define the scale of the six-metre-high lobby. A real lift car replaces the bare platform.
 const wall=new Shape(),rim=new Shape(),spots=new Shape(),plinth=new Shape();
 for(const x of [50.7,55.74]){
  rim.box([x,77,.825],[.3,22.25,.246]);spots.box([x,77,.693],[.172,22.21,.032]);
  plinth.box([x,77,-4.841],[.056,21.58,.006]);
 }
 for(const y of [70.3,83.76]){
  softBlock(plinth,43.8,y,-4.846,5.03,1.32,.39,.51);
  softBlock(wall,43.8,y,-4.459,5.23,1.46,.094,.57);
 }
 for(const x of [38.2,48.14])for(const y of [70.2,83.8]){
  rim.disk(x,y,.952,.29,.29,5.8,40);plinth.disk(x,y,-4.456,.304,.304,.39,40);
 }
 mount('public bench',wall,ash);mount('lobby columns',rim,ivory);mount('transit axis',plinth,bronze);mount('lobby lighting',spots,white,true);

}
function fitMuseum(put){
 const trim=new Shape(),oak=new Shape(),fabric=new Shape(),light=new Shape(),rail=new Shape(),paper=new Shape();
 const mount=(name,s,m,roof=false)=>put('meeting / '+name,s,m,'rooms',roof);
 // 4.72 × 1.78 table is parallel to X. The east display is on its long axis.
 const y=71.51;
 fabric.box([10.515,y,.715],[.082,5.04,3.117]);
 for(const side of [-1,1]){
  oak.box([10.502,y+side*3.584,.713],[.105,2.12,3.1]);
  for(let i=0;i<14;i++)trim.box([10.441,y+side*(2.589+.151*i),.706],[.019,.016,3.065]);
  light.box([10.434,y+side*2.537,.702],[.028,.023,2.95]);
  rail.box([6.053,y+side*.745,1.914],[4.97,.105,.102]);
  light.box([6.053,y+side*.745,1.848],[4.938,.072,.034]);
  for(const x of [3.59,8.51])trim.rod([x,y+side*.745,1.94],[x,y+side*.745,2.289],.011);
  for(const x of [4.37,6.03,7.69]){
   trim.box([x,y+side*.182,-.064],[.32,.069,.013]);
   if(x===6.03||side===1)continue;
   const cy=y+side*.562;
   paper.box([x,cy,-.06],[.25,.34,.02],.064);trim.box([x+.163,cy,-.063],[.014,.19,.014],.1);
   paper.disk(x+.41,cy,-.003,.051,.051,.067,20);trim.disk(x+.41,cy,0,.043,.043,.007,20);
  }
 }
 trim.box([10.392,y,.784],[.15,3.73,1.954]);
 mount('east screen',panelAt(10.312,y,.784,-PI/2,3.6,1.819),orbitalGraphic('meeting display','航天科普馆','SPACE MUSEUM   /   ORBITAL LAB'));
 oak.box([10.355,y,-.344],[.275,4.54,.316]);rail.box([10.345,y,-.167],[.295,4.593,.045]);
 for(let i=0;i<5;i++){
  const x=2.54+1.74*i;
  fabric.box([x,76.354,.85],[1.69,.109,2.55]);
  trim.box([x,76.292,-.559],[1.696,.035,.073]);
 }
 for(const [X,Y,w,d] of [[6.03,76.391,8.86,.04],[10.52,y,.04,9.71],[3.265,66.71,3.33,.04],[8.393,66.71,4.26,.04]]){
  rail.box([X,Y===66.71?66.734:Y,-.79],[w,d,.115]);
 }
 oak.box([1.706,y,-.435],[.29,8.89,.089]);
 for(const x of [1.83,10.204]){
  rail.box([x,71.535,2.183],[.284,9.67,.214]);light.box([x,71.535,2.069],[.14,9.65,.02]);
 }
 mount('task rail',rail,brushed);mount('valance',oak,walnut);mount('felt panels',fabric,fogBlue);
 mount('pendant',light,white,true);mount('equipment',trim,inset);mount('paper',paper,porcelain);
 meetingLanding(put);museumGallery(put);spaceExhibits(put);
 // Transit information stays on the actual console. Maintain the original route display above.
 const seatInfo=graphic('shuttle service',1152,192,(g,w,h)=>{
  g.fillStyle='#112637';g.fillRect(0,0,w,h);
  lettering(g,'星舟航天中心',36,83,59);lettering(g,'请从右侧舱门离开',39,148,34,'#acced5');
  lettering(g,'晚 4 分钟',502,86,47,'#ffcb75');lettering(g,'全程 14 站',502,144,32);
  lettering(g,'今日 300 次',816,105,49,'#f5eac9');
 });
 const screen=panelAt(-2.011,0,.54,PI/2,1.267,.16);
 put('pod_service_indicator',screen,seatInfo,'pod',false,0,'pod');
}
function fitDwelling(key,put){
 const place=roomFor(key),home=place==='home',school=place==='school',p=passages[place];
 const backing=new Shape(),trim=new Shape(),finish=new Shape(),strip=new Shape();
 const add=(key,s,m,roof=false)=>put('domestic / '+key,s,m,'rooms',roof);
 // The vestibule is a local set extension, not a claimed connection to the campus.
 const [x,y]=p.origin,sg=place==='past'?-1:1;
 const h=home?3.02:school?3.15:2.85,L=home?6.4:school?7.2:6.2;
 const offset=home?y:x,q=(u,d,z,w,b,H)=>backing.box(p.xyz(u,d*sg,z),p.size(w,b,H));
 if(!home){
  const a=p.width/2+.06;
  q(-(a+offset)/2,0,h/2,offset-a,school?.16:.15,h);
  q((L-offset+a)/2,0,h/2,L-offset-a,school?.16:.15,h);
  q(0,0,(h+p.height+.066)/2,2*a,school?.16:.15,h-p.height-.066);
 }
 const m=L/2-offset;
 q(m,.985,-.071,L,2.132,.142);q(m,1.023,h+.069,L,2.05,.138);
 q(m,1.999,h/2,L,.122,h);
 for(const r of [-offset,L-offset])q(r,1.04,h/2,.091,1.97,h);
 trim.box(p.xyz(m,sg*1.93,.074),p.size(L,.028,.147));
 finish.box(p.xyz(m,sg*1.925,.582),p.size(L,.031,.831));
 strip.box(p.xyz(m,sg*1.76,h-.045),p.size(L-.15,.08,.055));
 add('entrance returns',backing,home?ivory:porcelain,true);
 add('entrance plinth',trim,basalt,true);add('corridor panels',finish,home?ash:walnut,true);add('concealed lighting',strip,white,true);
 if(home){
  const valance=new Shape(),inlay=new Shape(),drawers=new Shape();
  for(const x of [.482,4.318])valance.box([x,6.64,1.741],[.117,.45,1.854]);
  for(const z of [.836,2.665])valance.box([2.4,6.63,z],[3.938,.42,.087]);
  for(const x of [1.27,2.12,2.92,3.72])inlay.box([x,-2.894,2.285],[.54,.04,.028]);
  drawers.box([1.911,-3.40,1.123],[2.39,.131,.058]);
  add('ceramic reveals',valance,ivory);add('drawer pulls',inlay,brushed);add('kitchen ledge',drawers,ash);
  const status=graphic('kitchen status',720,288,(g,w,h)=>{
   g.fillStyle='#172f3b';g.fillRect(0,0,w,h);lettering(g,'自动烹饪',49,104,46);lettering(g,'智能厨房',50,187,29,'#aac4cd');
   for(let i=0;i<5;i++){g.fillStyle=i<4?'#f1bb66':'#556774';g.fillRect(48+69*i,224,61,6)}
   g.strokeStyle='#f1b55b';g.lineWidth=12;g.beginPath();g.arc(556,140,85,-PI/2,PI*.91);g.stroke();
   lettering(g,'保温',512,150,41);
  });add('kitchen controls',panelAt(1.435,-3.314,1.765,PI,1.096,.44),status);
  // Framed distant skyline instead of a flat sky-coloured wall.
  const skyline=new Shape(),cap=new Shape(),posts=new Shape();
  for(let i=0;i<11;i++){
   const X=6.8*i-32,Y=39+(i%3)*3,H=1.1+2.6*(1+sin(i*3.4));
   if(abs(X-3.2)<3)continue;
   skyline.grid(32,5,(u,v)=>[X+2.75*cos(u*TAU),Y+2.23*sin(u*TAU),-7+v*(H+7)],14,5);
   cap.disk(X,Y,H+.166,2.91,2.36,.21,32);
  }
  for(const sx of [2.04,2.34])posts.rod([sx,33,-3],[sx,33,4.55],.049);
  for(let i=0;i<6;i++)posts.box([2.421,33,-1.63+1.17*i],[.796,.51,.062]);
  add('distant housing',skyline,teal,true);add('roof decks',cap,silver,true);add('launch tower',posts,basalt,true);
 }else if(school){
  const lesson=graphic('chalkboard',1800,500,(g,w,h)=>{
   g.fillStyle='#32544d';g.fillRect(0,0,w,h);
   const rnd=rng(409);
   for(let i=0;i<2600;i++){g.fillStyle='rgba(234,227,211,.053)';g.fillRect(w*rnd(),h*rnd(),33*rnd(),2*rnd())}
   const tint='#dcdbbe';
   lettering(g,'月相的变化',113,106,49,tint);
   g.lineWidth=3;g.strokeStyle=tint;g.beginPath();g.moveTo(113,131);g.lineTo(366,129);g.stroke();
   const phases=['新月','上弦月','满月','下弦月'];
   for(let i=0;i<4;i++){
    const X=211+240*i;
    g.beginPath();g.arc(X,277,69,0,TAU);g.stroke();
    if(i){g.fillStyle=tint;g.beginPath();g.arc(X,277,68,i===3?PI/2:-PI/2,i===2?1.5*PI:i===3?1.5*PI:PI/2);g.fill()}
    lettering(g,phases[i],X-17*phases[i].length,428,34,tint);
   }
   g.beginPath();g.ellipse(1390,271,260,158,-.18,0,TAU);g.stroke();
   for(const t of [[1390,271,60],[1646,225,19]]){g.beginPath();g.arc(...t,0,TAU);g.stroke()}
   lettering(g,'地球',1353,283,34,tint);lettering(g,'月球',1614,176,34,tint);
  });
  add('lunar lesson',panelAt(3.625,.134,1.83,PI,5.224,1.43),lesson);
  const chalk=new Shape(),books=new Shape(),pages=new Shape();
  for(let i=0;i<4;i++)chalk.rod([1.45+i*.107,.21,1.117],[1.529+i*.107,.21,1.117],.01);
  for(let i=0;i<4;i++){
   const x=1.5+(i%3)*2+(i===3?.37:0),y=2.2+1.45*i;
   books.box([x-.11,y,.742],[.213,.285,.024],-.082);pages.box([x-.11,y,.757],[.21,.282,.012],-.082);
  }
  add('chalk',chalk,ivory);add('exercise books',books,midnight);add('pages',pages,ivory);
 }else{
  const legs=new Shape();
  for(const [x,y,w,d,H]of [[2.225,2.875,.464,.884,.392]])for(const i of [-1,1])for(const j of [-1,1])
   legs.rod([x+i*w/2,y+j*d/2,0],[x+i*w*.45,y+j*d*.45,H],.034,.047,14);
  add('table legs',legs,walnut);
 }
}

// The former service corridor occupied the middle of a wider balcony. The new
// lobby follows the real floor edge, with one view across the atrium on exit.
function meetingLanding(put){
 const tilework=new Shape(),groove=new Shape(),oak=new Shape(),alloy=new Shape(),glassWall=new Shape(),shine=new Shape(),surface=new Shape();
 const add=(key,s,m,roof=false)=>put('museum landing / '+key,s,m,'rooms',roof);
 const floor=-.86;
 const edge=u=>[.5+4*u,65-3*(1-cos(u*PI/2)),floor];
 // Curved enlargement and fascia between the west return and south elevation.
 tilework.grid(72,1,(u,v)=>[.5+4*u,mix(edge(u)[1],65,v),floor]);
 tilework.grid(72,1,(u,v)=>[.5+4*u,mix(edge(u)[1],65,v),floor-.26]);
 tilework.grid(72,1,(u,v)=>plus(edge(u),[0,0,-v*.26]));
 const south=u=>[-6.1+6.6*u,65,floor];
 for(const fn of [south,edge]){
  const path=(u,z,offset=0)=>plus(fn(u),[0,offset,z]);
  glassWall.grid(56,1,(u,v)=>path(u,.056+1.061*v));
  alloy.sweep(56,u=>[[-.038,1.1],[.038,1.1],[.038,1.165],[-.038,1.165]].map(([d,h])=>path(u,h,d)));
  shine.sweep(56,u=>[[-.022,.046],[.022,.046],[.022,.067],[-.022,.067]].map(([d,h])=>path(u,h,d)));
  for(let i=0;i<5;i++)alloy.rod(path(i/5,0),path(i/5,1.132),.019);
 }
 // Return wall and wood-lined lift-off ceiling, separated from the capsule area.
 for(const [x,y,w,d] of [[7.58,64.874,6.326,3.207],[13.063,70.381,4.638,12.185]]){
  oak.box([x,y,2.196],[w,d,.165]);
  groove.box([x,y,2.291],[w+.042,d+.033,.075]);
  for(let s of [-1,1])shine.box([x+s*(w*.5-.253),y,2.102],[.073,d-.06,.025]);
 }
 shine.box([7.57,64.05,2.102],[5.79,.062,.022]);
 for(let i=0;i<4;i++)alloy.rod([4.75+1.87*i,63.78,2.28],[4.75+1.87*i,63.78,vaultHeight(4.75+1.87*i,63.78)],.016);
 for(let i=0;i<3;i++)alloy.rod([13.18,65.14+i*4.98,2.23],[13.18,65.14+i*4.98,vaultHeight(13.18,65.14+i*4.98)],.016);
 // A continuous oak and navy surround on the public face, without an exposed rail.
 for(const [x,w] of [[3.175,3.22],[8.535,4.2]]){
  oak.box([x,66.427,.626],[w,.108,2.948]);
  for(let j=0;j<Math.floor(w/.61);j++)groove.box([x-w*.5+.47+j*.61,66.367,.623],[.009,.014,2.915]);
  groove.box([x,66.37,-.784],[w,.034,.131]);
 }
 for(const s of [-1,1])groove.box([5.61+.765*s,66.432,.618],[.1,.12,2.956]);
 groove.box([5.61,66.433,1.84],[1.49,.1,.515]);
 shine.box([5.61,66.362,1.64],[1.408,.032,.052]);
 // Access plate is outside the sliding pocket and remains readable while open.
 groove.box([7.45,66.322,.796],[1.568,.094,.423]);
 add('identity',...nameplate('会议室','02    /    MEETING ROOM',[7.45,66.271,.795],1.502,.372,0,'#20384a','#fff6dc',false));
 shine.box([7.45,66.315,.567],[1.33,.07,.014]);
 groove.box([4.313,66.339,.296],[.151,.08,.294]);shine.box([4.313,66.294,.362],[.095,.021,.018]);
 // Quiet return on the inside of the sliding panel.
 for(const [x,w] of [[3.137,3.08],[8.511,4.05]]){
  oak.box([x,66.763,2.102],[w,.094,.374]);
  shine.box([x,66.773,1.904],[w,.076,.029]);
 }
 // Printed estimates and a small study model occupy a single part of the tabletop.
 const proposal=graphic('lunar layout drawing',800,512,(g,w,h)=>{
  g.fillStyle='#e4ddc9';g.fillRect(0,0,w,h);
  lettering(g,'月球基地    /    展陈平面',36,63,27,'#274457',600);
  g.lineWidth=5;g.strokeStyle='#5e7985';
  for(let r of [92,147,158]){g.beginPath();g.arc(254,281,r,-.14,5.22);g.stroke()}
  for(let j=0;j<6;j++){g.fillStyle=['#aab2aa','#d48852','#2e5b6c'][j%3];g.fillRect(504,164+j*39,163-j*9,10)}
  g.strokeRect(19,19,762,474);
 });
 add('exhibit drawing',new Shape().quad([5.105,71.838,-.047],[5.922,71.838,-.047],[5.922,71.262,-.047],[5.105,71.262,-.047]),proposal);
 surface.box([5.597,71.485,.014],[.17,.144,.119],.13);
 surface.box([5.452,71.536,-.009],[.113,.143,.072],-.15);
 add('model blocks',surface,paint('millboard',0xbc9060,12,.74,0));
 add('landing',tilework,terrazzo);
 add('inner glass',glassWall,glass);add('handrail',alloy,brushed);add('recess',groove,midnight);
 add('inlay',oak,ash);add('edge lights',shine,white);
}
function spaceExhibits(put){
 const shellSkin=new Shape(),silverSkin=new Shape(),base=new Shape(),frame=new Shape(),dark=new Shape(),port=new Shape(),brass=new Shape(),light=new Shape(),stripe=new Shape();
 const add=(k,s,m)=>put('space exhibits / '+k,s,m,'rooms');
 // Full-size return capsule above the service cradle in the atrium.
 // Their hatches face the balcony. All rings share one continuous tapered profile.
 for(const [x,y,z,scale,a] of [[-3.25,74.3,-2.55,1.02,-.41]]){
  const point=(r,d,h)=>[x+scale*r*cos(d),y+scale*r*sin(d),z+h*scale];
  function revolve(s,profile,start=0,sweep=TAU,n=88){
   for(let i=1;i<profile.length;i++){
    const [r,h]=profile[i-1],[R,H]=profile[i];
    s.grid(n,1,(u,v)=>point(mix(r,R,v),start+u*sweep,mix(h,H,v)));
   }
  }
  revolve(base,[[.001,0],[1.78,.025],[1.928,.131],[1.953,.281],[1.867,.397]]);
  revolve(silverSkin,[[1.925,.269],[1.928,.3],[1.87,.433],[1.837,.475]]);
  revolve(shellSkin,[[1.839,.46],[1.825,.635],[1.68,1.72],[1.398,2.84],[1.23,3.231],[1.058,3.47],[.931,3.536]]);
  revolve(brass,[[1.84,.61],[1.819,.746]]);
  revolve(frame,[[1.817,.752],[1.812,.79]]);
  revolve(stripe,[[1.448,2.68],[1.409,2.831]]);
  revolve(dark,[[1.238,3.228],[1.174,3.325],[1.097,3.448]]);
  revolve(silverSkin,[[1.082,3.47],[.941,3.56],[.921,3.704],[.794,3.753],[.747,3.667],[.001,3.667]]);
  revolve(frame,[[.79,3.75],[.61,3.805],[.602,3.903],[.473,3.906],[.454,3.793],[.003,3.793]]);
  revolve(dark,[[.602,3.832],[.601,3.895]]);
  for(let j=0;j<16;j++){
   const t=a+TAU*(j+.5)/16;
   revolve(silverSkin,[[1.822,.79],[1.684,1.72],[1.442,2.68]],t,.009,1);
   if(j%2===1)frame.rod(point(1.9,t,.343),point(1.816,t,.859),.047*scale,.032*scale);
  }
  // Slightly canted rims and recessed dark optical glass.
  for(const [ang,r,hole,rad] of [[a,1.658,1.824,.616],[a+1.455,1.574,2.203,.297],[a-1.455,1.574,2.203,.297]]){
   const T=[-sin(ang),cos(ang),0],N=unit([cos(ang),sin(ang),.226]),U=unit(cross(N,T)),P=point(r,ang,hole);
   const disc=(s,r1,r2,d1,d2)=>s.grid(60,1,(u,v)=>plus(P,plus(times(N,scale*mix(d1,d2,v)),times(plus(times(T,cos(TAU*u)),times(U,sin(TAU*u))),scale*rad*mix(r1,r2,v)))));
   disc(dark,1.03,1.03,-.23,.082);disc(dark,1.03,.001,.082,.082);
   disc(silverSkin,.998,.939,.084,.145);disc(silverSkin,.939,.804,.145,.145);
   disc(base,.804,.75,.145,.128);disc(shellSkin,.75,.517,.128,.128);
   disc(brass,.518,.475,.13,.162);disc(frame,.476,.409,.163,.163);disc(port,.41,.001,.157,.164);
   if(rad>.5)for(let i=0;i<12;i++){
    const t=i*TAU/12,at=plus(P,plus(times(N,.143*scale),times(plus(times(T,cos(t)),times(U,sin(t))),scale*.87*rad)));
    dark.rod(at,plus(at,times(N,.016*scale)),.021*scale);
   }
  }
  for(let a0 of [a-.9,a+.92]){
   const p=point(1.724,a0,1.425),q=point(1.461,a0,2.49);
   frame.rod(p,q,.048*scale,.052*scale);silverSkin.rod(point(1.829,a0,.78),p,.069*scale,.048*scale);
  }
 }
 // Hanging orbital research display, centred in the view between the two cradles.
 const C=[-10.34,71.28,1.34],axis=unit([1,-.315,.106]),across=unit(cross(UP,axis)),up=unit(cross(axis,across));
 const at=(a,b=0,h=0)=>plus(C,plus(times(axis,a),plus(times(across,b),times(up,h))));
 const drum=(s,a,b,r,R=r)=>s.rod(at(a),at(b),r,R,60);
 const ring=(s,x,r,W)=>drum(s,x-W/2,x+W/2,r);
 const disc=(s,x,r)=>s.grid(64,1,(u,v)=>at(x,r*v*cos(TAU*u),r*v*sin(TAU*u)));
 drum(shellSkin,-2.72,1.457,1.054);drum(silverSkin,1.452,1.928,1.058,.811);
 drum(shellSkin,1.918,2.316,.811);drum(brass,-2.895,-2.715,.93,1.062);
 for(let x of [-2.48,-1.08,.39,1.376])ring(frame,x,1.082,.075);
 for(let x of [-2.343,.258])ring(stripe,x,1.062,.15);
 ring(frame,2.32,.853,.121);disc(silverSkin,2.386,.842);disc(base,2.4,.723);
 disc(shellSkin,2.41,.533);disc(frame,2.42,.44);disc(port,2.431,.339);
 disc(silverSkin,-2.891,.935);
 const blueCells=new Shape();
 for(let d of [-1,1]){
  frame.rod(at(-.65,d*.88),at(-.65,d*6.238),.073);
  brass.rod(at(-.65,d*1.05),at(-.65,d*1.665),.157);
  for(let i=0;i<3;i++){
   const a=1.69+1.535*i;
   const P=(t,v,h=0)=>at(-.646+.16*(v-.5)+h,d*(a+t*1.441),(v-.5)*1.67);
   blueCells.grid(9,10,(u,v)=>P(u,v),7,9);
   for(let s of [0,1]){
    silverSkin.rod(P(s,0),P(s,1),.027);silverSkin.rod(P(0,s),P(1,s),.036);
   }
   for(let j=1;j<6;j++)frame.rod(P(j/6,0,.014),P(j/6,1,.014),.009);
   for(let j=1;j<4;j++)silverSkin.rod(P(0,j/4,.013),P(1,j/4,.013),.006);
  }
  for(let a of [-1.94,.81]){
   const p=at(a,.49*d,.917);
   frame.rod(p,[p[0]+.29*d,p[1]+.56*d,9.31],.014);
  }
 }
 // Suspended light pools and a cool rim on each plinth.
 for(let [x,y,z,r]of [[-3.25,74.3,-2.702,1.963],[-3.25,68.15,-.632,1.49]]){
  light.grid(88,1,(u,v)=>[x+r*cos(TAU*u),y+r*sin(TAU*u),z+v*.039]);
 }
 add('enamel',shellSkin,paint('ceramic insulation',0xe1dfd4,0,.48,.28));
 add('alloy',silverSkin,paint('space metal',0xb4bfc0,0,.29,.72));
 add('carbon',base,paint('carbon phenolic',0x273038,0,.62,.23));
 add('titanium',frame,brushed);add('seals',dark,inset);add('metallic lining',brass,paint('ochre foil',0xd89c4b,0,.33,.63));
 add('port optics',port,paint('optical coatings',0x112d49,0,.105,.68));add('orange datum',stripe,paint('launch orange',0xcc5725,0,.45,.22));
 add('reflectors',blueCells,paint('photovoltaic blue',0x224b77,0,.28,.46));add('plinth lights',light,ice);
}

// Public museum level, four metres above the hall floor and independent
// of the research building's storey heights. Both stair strings meet the slab.
function vaultHeight(x,y){
 const t=sqrt(max(0,1-((x+1.9)/17.9)**2));
 return 1.05+9.5*t+4.65*sin(PI*(y-62.3)/48.2)*t*t;
}
function museumGallery(put){
 const land=new Shape(),steel=new Shape(),clear=new Shape(),cove=new Shape(),rim=new Shape(),
  wood=new Shape(),lights=new Shape(),deep=new Shape(),amberLine=new Shape(),panels=new Shape();
 const add=(k,g,m,roof=false)=>put('museum level / '+k,g,m,'rooms',roof);
 const top=76.5+stairShift,bottom=85.78+stairShift,cx=11.025,F=-.86;
 land.box([cx,76.5+stairShift/2,F-.13],[2.25,stairShift,.26]);
 land.box([cx,(bottom+91.5)/2,F-.13],[2.25,91.5-bottom,.26]);
 // Close the edge over the foot of the flight. At its head all 2.25 m stay clear.
 clear.box([cx,bottom+.022,F+.544],[2.212,.022,.954]);
 rim.box([cx,bottom+.022,F+1.12],[2.276,.064,.067]);
 steel.box([cx,bottom+.022,F+.059],[2.285,.059,.096]);
 for(const x of [9.9,12.15]){
  steel.rod([x,bottom+.022,F],[x,bottom+.022,F+1.125],.029);
  rim.box([x,(top+bottom)/2,F+.046],[.063,bottom-top,.085]);
  for(let j=0;j<2;j++){
   const y=top+j*5.44,h=F-j*2;
   // Handrail supports land on actual tread nosings. Two runs with a flat rest.
   for(const k of [0,3,6,9,11]){
    const yy=y+(k+.49)*.32;
    steel.rod([x,yy,h-(k+1)/6-.027],[x,yy,h+1.046-(k+.49)/6],.017);
   }
  }
 }
 for(let j=0;j<2;j++)for(let k=0;k<12;k++){
  const y=top+j*5.44+(k+1)*.32,z=F-j*2-(k+1)/6;
  rim.box([cx,y-.031,z+.003],[2.17,.047,.006]);
  for(const x of [10.069,11.981])lights.box([x,y-.032,z+.008],[.14,.031,.006]);
 }
 // A continuous band returns from the north stair wall to the meeting corridor.
 wood.box([7.733,76.624,.716],[4.37,.054,3.115]);
 deep.box([7.824,76.659,.59],[3.53,.044,1.58]);
 add('north directory',panelAt(7.824,76.686,.59,PI,3.462,1.507),graphic('mezzanine directory',1344,586,(g,w,h)=>{
  g.fillStyle='#1d3342';g.fillRect(0,0,w,h);
  lettering(g,'02',53,363,274,'#f5ce90',500);
  g.fillStyle='#76929d';g.fillRect(474,61,2,464);
  for(const [i,label,sub] of [[0,'会议室','MEETING ROOM'],[1,'航天观察廊','ORBITAL GALLERY'],[2,'布展工作间','EXHIBIT WORKSHOP']]){
   lettering(g,label,648,134+i*170,66,'#fffbeb',600);lettering(g,sub,652,180+i*170,26,'#b7c8cf');
   const x=574,y=115+i*170,d=i===1?1:-1;
   g.lineWidth=7;g.strokeStyle='#f1c48b';g.beginPath();g.moveTo(x-d*29,y);g.lineTo(x+d*29,y);g.moveTo(x+2*d,y-26);g.lineTo(x+d*29,y);g.lineTo(x+2*d,y+26);g.stroke();
  }
 }));
 for(const x of [5.84,9.72])steel.box([x,76.666,.735],[.021,.025,3.086]);
 lights.box([7.824,76.697,1.416],[3.56,.04,.021]);
 // No displays project into the stair turning area.
 const wall=10.751;
 for(const [i,y,title,sub] of [[0,74.11,'轨道交会','01    /    RENDEZVOUS'],[1,71.51,'舱段对接','02    /    DOCKING'],[2,68.91,'返回地球','03    /    RE-ENTRY']]){
  wood.box([wall,y,.63],[.022,2.225,2.866]);
  deep.rounded([wall+.059,y,.716],[.096,1.816,1.323],.032);
  const image=graphic('exhibition / '+i,1032,738,(g,w,h)=>{
   g.fillStyle=['#26394b','#273d49','#39404a'][i];g.fillRect(0,0,w,h);
   lettering(g,title,60,101,62,'#fff7df',600);lettering(g,sub,64,149,24,'#b6c7d0');
   g.strokeStyle='#658297';g.lineWidth=1;
   for(let j=0;j<20;j++){g.beginPath();g.moveTo(62+j*48,219);g.lineTo(62+j*48,672);g.stroke()}
   for(let j=0;j<10;j++){g.beginPath();g.moveTo(62,226+j*49);g.lineTo(975,226+j*49);g.stroke()}
   g.lineWidth=4;
   for(let j=0;j<3;j++){
    g.strokeStyle=j===2?'#ffc17a':'#a1b8be';g.beginPath();
    g.ellipse(480+j*24,451,231+63*j,114+i*38,-.38+.2*i+.107*j,0,TAU);g.stroke();
   }
   g.fillStyle='#eceae0';g.beginPath();g.arc(446,449,64,0,TAU);g.fill();
   g.fillStyle='#eda662';g.beginPath();g.arc(783-77*i,320+137*i,11,0,TAU);g.fill();
  });
  add('sequence '+i,panelAt(wall+.11,y,.715,PI/2,1.769,1.266),image);
  lights.box([wall+.113,y,1.411],[.048,1.811,.018]);
  steel.box([wall+.089,y,-.056],[.125,1.805,.034]);
 }
 steel.box([10.77,71.54,F+.09],[.069,9.772,.18]);
 wood.box([13.046,64.097,2.194],[4.594,.37,.161]);
 // Inset ceiling at the top of the stair. Open on its west side to the atrium.
 cove.box([12.589,79.303,2.325],[5.63,5.654,.137]);
 for(const x of [10.26,12.46,14.79]){
  deep.box([x,79.335,2.246],[.129,5.522,.058]);
  lights.box([x,79.335,2.208],[.074,5.494,.02]);
  for(const y of [77.18,81.45])steel.rod([x,y,2.348],[x,y,vaultHeight(x,y)],.016);
 }
 // The flight designation is visible from the hall. The doorway in the
 // other direction belongs to the small glass-fronted project room.
 deep.box([11.025,bottom+.047,-1.403],[3.292,.172,.565]);
 add('1F wayfinding',...nameplate('二层展廊   ·   会议室','02    /    GALLERY    +    MEETING ROOM',[11.025,bottom+.137,-1.403],3.235,.513,PI,'#203747','#fff7df',false));
 deep.box([13.795,85.792,1.69],[.717,.048,.358]);
 add('prep name',...nameplate('布展室','WORKSHOP',[13.795,85.765,1.69],.679,.298,0,'#334858','#fff5e8',false));
 // Rail-mounted lights and labels for the three existing display cases.
 for(let j=0;j<3;j++){
  const y=78.75+3.6*j;
  steel.box([5.24,y,.782],[.636,1.331,.067]);
  lights.box([5.24,y,.739],[.133,1.22,.012]);
  deep.box([5.642,y,-.264],[.039,1.169,.258]);
  add('showcase '+j,...nameplate(['动力单元','月面样本','星载设备'][j],['PROPULSION','LUNAR SAMPLE','PAYLOAD'][j],[5.664,y,-.264],1.136,.225,PI/2,'#1d3141','#fff4df',false));
 }
 for(const d of [-1,1]){
  const x=13.09+d*1.905;
  amberLine.box([x,70.36,F+.004],[.019,10.342,.008]);
 }
 amberLine.box([11.185,66.59,F+.004],[.78,.019,.008]);
 // A section of an orbital docking port, distinct from the full-size
 // capsule on the lower cradle. Circular profile faces the observation window.
 const centre=[-3.25,68.15,.568],a=.455;
 const local=(u,v,h)=>plus(centre,[u*cos(a)-v*sin(a),u*sin(a)+v*cos(a),h]);
 const torus=(s,u,r,width,thick)=>s.grid(68,8,(x,y)=>{
  const rad=r+thick*cos(TAU*y);
  return local(u+width*sin(TAU*y),rad*cos(TAU*x),rad*sin(TAU*x));
 });
 const drum=(s,l,r,d)=>s.rod(local(l,0,0),local(r,0,0),d,d,64);
 drum(steel,-.48,.48,.971);drum(deep,-.506,.506,.913);
 for(const side of [-1,1]){
  const k=.474*side;
  deep.grid(64,1,(u,v)=>local(k,.957*v*cos(TAU*u),.957*v*sin(TAU*u)));
  panels.grid(64,1,(u,v)=>local(side*.495,.625*v*cos(TAU*u),.625*v*sin(TAU*u)));
  torus(rim,k,.954,.09,.078);torus(steel,side*.545,.82,.07,.093);
  torus(amberLine,side*.561,.733,.043,.024);torus(deep,side*.559,.637,.061,.069);
  torus(steel,side*.52,.307,.058,.027);
  for(let i=0;i<12;i++){
   const t=TAU*i/12,at=(x,r)=>local(x,r*cos(t),r*sin(t));
   steel.rod(at(side*.491,.706),at(side*.614,.827),.032,.044,12);
   rim.rod(at(side*.56,.979),at(side*.619,.979),.047,.047,8);
   if(i%3===0)amberLine.box(at(side*.536,.48),[.031,.122,.096],a);
  }
 }
 for(let i=-2;i<=2;i++)torus(i===0?deep:steel,i*.164,.968,.044,.029);
 for(let sign of [-1,1]){
  steel.box(local(0,sign*.519,-.945),[.714,.134,.275],a);
  steel.box(local(0,sign*.519,-1.056),[.858,.275,.049],a);
 }
 deep.box([-1.46,68.056,-.37],[.107,1.329,.341]);
 steel.box([-1.46,68.056,-.693],[.074,.7,.332]);
 add('interface caption',...nameplate('对接机构','DOCKING ASSEMBLY',[-1.403,68.056,-.37],1.271,.293,PI/2,'#213644','#f3e7cc',false));
 add('structure',land,terrazzo);
 add('cove',cove,ivory,true);add('alloy',steel,brushed);add('glazing',clear,glass);
 add('perimeter',rim,basalt);add('veneers',wood,ash);add('light',lights,white);
 add('recess',deep,inset);add('brass',amberLine,bronze);add('interface',panels,ivory);
}
