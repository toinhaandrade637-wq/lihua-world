// Props are part of the walkable model. Each set is built once, then activated
// using the same phase bits as the architecture and the restored furniture.
function dressScenes(scene,nodes){
 if(!scene.keys.includes('ep4_day'))return;
 function stage(keys,draw){
  const {put,list}=builder();
  draw((name,shape,mat)=>put(name,shape,mat,'rooms',/^(moon • (panels|duct|services|lighting)|habitat • supply)/.test(name)));
  const mask=keys.reduce((flag,k)=>{
   const i=scene.keys.indexOf(k);
   if(i<0)throw Error('Unknown set phase '+k);
   return flag|1<<i;
  },0);
  for(const part of list)nodes.push({...part,mask});
 }
 stage(['early','plant','leak','repair','replant','postopen','harvest'],welcomeDesk);
 stage(scene.keys,playTable);
 fourthEpisode(stage);
 stage(scene.keys,habitat);
 stage(["early",...scene.keys.filter(k=>k.startsWith("ep4_"))],buildSite);
 const soil=paint('open potting mix',0x68462d,13,.94,.015);
 for(const item of nodes.slice()){
  const match=/^crop60_pot(\d+)_1$/.exec(item.name);
  if(!match)continue;
  const [x,y,mid]=bounds(item.vertices).center;
  const top=mid+.105;
  const {put,list}=builder();
  const z=top+.002;
  put('pot • substrate',new Shape().box([x,y,z],[.49,.49,.007]),soil,'rooms');
  const rim=new Shape();
  for(const s of [-1,1]){
   rim.box([x+.268*s,y,top],[.04,.574,.024]);
   rim.box([x,y+.268*s,top],[.51,.04,.024]);
  }
  put('pot • lip',rim,porcelain,'rooms');
  const number=String(Number(match[1])).padStart(2,'0');
  const front=graphic('plant tag '+number,192,82,(g,w,h)=>{
   g.fillStyle=number==='03'?'#a54e2e':'#364c5a';g.fillRect(0,0,w,h);
   lettering(g,number,20,63,62,'#fff2cd',700);
   for(let i=0;i<8;i++)g.fillRect(113+i*7,16,2+i%3,48);
  });
  for(const s of [-1,1])put('pot • id '+number,panelAt(x,y+.291*s,top-.089,s<0?0:PI,.168,.071),front,'rooms');
  for(const n of list)nodes.push({...n,mask:item.mask});
 }
}
const kraft=paint('folded kraft',0xc58f5f,0,.86,.01),tape=paint('gummed paper',0xe5c092,0,.54,.02),
 card=paint('mount board',0xeadabc,0,.82,.018),paper=paint('cartridge paper',0xfff8eb,0,.88,.017);
function printFlat(x,y,z,w,d,a=0){
 const p=(s,t)=>[x+s*w*cos(a)-t*d*sin(a),y+s*w*sin(a)+t*d*cos(a),z];
 return new Shape().quad(p(-.5,.5),p(.5,.5),p(.5,-.5),p(-.5,-.5));
}
function starAtlas(){
 return graphic('field atlas',768,768,(g,w,h)=>{
  g.fillStyle='#1b2d46';g.fillRect(0,0,w,h);
  const rand=rng(838);
  for(let i=0;i<680;i++){
   const d=1+rand()*3;g.fillStyle=i%5?'#a5bacf':'#e9d19f';g.fillRect(rand()*w,rand()*h,d,d);
  }
  for(let i=1;i<=8;i++){
   g.lineWidth=1;g.strokeStyle='#7691ad';g.beginPath();g.arc(385,392,43*i,0,TAU);g.stroke();
   const t=i*2.49;
   g.fillStyle=i===6?'#edad61':'#f6e3bc';g.beginPath();g.arc(385+43*i*cos(t),392+43*i*sin(t),3+i*.63,0,TAU);g.fill();
  }
  g.lineWidth=3;g.strokeStyle='#dab985';g.beginPath();g.ellipse(381,389,364,111,-.81,0,TAU);g.stroke();
  lettering(g,'01   /   星   图',30,54,26);
 });
}
function fieldCard(){
 return graphic('field exercise',768,512,(g,w,h)=>{
  g.fillStyle='#efe7ce';g.fillRect(0,0,w,h);
  g.fillStyle='#344958';g.fillRect(27,32,9,44);
  lettering(g,'月面探索     /     路线图',53,64,27,'#344958',700);
  lettering(g,'L U N A R   01',550,64,21,'#785438');
  const r=rng(698);
  for(let i=0;i<21;i++){
   g.strokeStyle='#c6b696';g.lineWidth=2;g.beginPath();g.arc(50+664*r(),115+350*r(),9+41*r(),0,TAU);g.stroke();
  }
  // Carve one connected maze. Every copy at the table is playable.
  const cells=new Uint8Array(128),stack=[0];
  cells[0]=16;
  while(stack.length){
   const a=stack.at(-1),choices=[];
   for(const [d,bit,back] of [[1,1,2],[-1,2,1],[16,4,8],[-16,8,4]]){
    if(abs(d)===1&&(a>>4)!==((a+d)>>4)||cells[a+d]!==0)continue;
    choices.push([d,bit,back]);
   }
   if(!choices.length){stack.pop();continue}
   const [d,bit,back]=choices[Math.floor(r()*choices.length)];
   cells[a]|=bit;cells[a+d]=back;stack.push(a+d);
  }
  g.lineWidth=5;g.strokeStyle='#455365';g.beginPath();
  g.rect(40,105,688,328);
  for(let j=0;j<8;j++)for(let i=0;i<16;i++){
   const x=40+43*i,y=105+41*j,open=cells[16*j+i];
   if(j&&!(open&8)){g.moveTo(x,y);g.lineTo(x+43,y)}
   if(i&&!(open&2)){g.moveTo(x,y);g.lineTo(x,y+41)}
  }
  g.stroke();
  for(const [x,y] of [[61,125],[665,411]]){g.fillStyle='#bd5327';g.beginPath();g.arc(x,y,13,0,TAU);g.fill()}
 });
}
function welcomeDesk(put){
 const a=WELCOME.yaw,at=atDesk;
 // Host on the tree side, two approach lanes on the museum side.
 const fabric=new Shape(),folio=new Shape(),tube=new Shape();
 for(const u of [-.55,.47])foldingSeat(tube,fabric,folio,at(u,.846,0),a+u*.16);
 const legs=new Shape(),top=new Shape(),boxes=new Shape(),folds=new Shape(),dark=new Shape(),trim=new Shape(),cream=new Shape();
 const box=(s,x,y,z,w,d,h)=>s.box(at(x,y,z),[w,d,h],a);
 box(top,0,0,.754,2.09,.817,.052);
 for(const s of [-1,1]){
  for(const t of [-1,1])legs.rod(at(.93*s,.35*t,-.012),at(.76*s,.285*t,.735),.024);
  legs.rod(at(.84*s,-.31,.38),at(.84*s,.31,.38),.016);
  box(legs,0,.288*s,.699,1.73,.035,.075);
 }
 function carton(x,y,z,w,d,h){
  box(boxes,x,y,z+h*.5,w,d,h);
  box(folds,x,y,z+h+.002,.069,d+.002,.005);
  for(const s of [-1,1]){
   box(folds,x,y+s*(d*.5+.002),z+h-.04,.069,.005,.088);
   box(dark,x,y+s*(d*.5+.004),z+h*.59,.125,.006,.033);
  }
 }
 carton(-1.46,-.12,0,.68,.57,.43);carton(-1.52,-.12,.436,.53,.51,.36);
 carton(-1.39,.51,0,.56,.6,.59);carton(-1.96,.28,0,.46,.53,.355);
 carton(-.48,.04,0,.55,.55,.459);carton(.52,.151,0,.51,.44,.34);
 // Folded paper rocket on a packing case.
 const rx=-1.52,ry=-.12;
 cream.rod(at(rx,ry,.853),at(rx,ry,1.49),.132,.132,10);
 boxes.rod(at(rx,ry,1.485),at(rx,ry,1.795),.133,.005,10);
 dark.rod(at(rx,ry-.124,1.312),at(rx,ry-.136,1.312),.061,.061,24);
 trim.rod(at(rx,ry,1.034),at(rx,ry,1.101),.134,.134,10);
 for(const s of [-1,1])boxes.quad(at(rx+s*.11,ry,1.16),at(rx+s*.254,ry,.965),at(rx+s*.254,ry,.803),at(rx+s*.11,ry,.9));
 // Freestanding folding pinboard. The back is finished for the museum reverse.
 box(top,-.15,1.818,1.22,2.14,.073,1.51);
 for(let s of [-1,1]){
  const u=-.15+.958*s;
  legs.rod(at(u,1.81,0),at(u,1.81,1.98),.024);
  legs.rod(at(u,2.28,0),at(u,1.81,1.53),.026);
 }
 box(cream,.405,1.772,1.42,.74,.011,.62);
 put('reception • map',panelAt(...at(-.638,1.773,1.31),a,1.03,1.03),starAtlas());
 put('reception • plan',panelAt(...at(.405,1.761,1.42),a,.715,.51),fieldCard());
 for(let x of [-1.09,-.2,.12,.65])box(folds,x,1.751,1.79-(x>0?.103:0),.084,.009,.111);
 box(cream,.47,-.036,.807,.432,.29,.054);
 put('reception • maps',printFlat(...at(.47,-.036,.835),.43,.29,a),fieldCard());
 for(let x of [-.81,-.61,-.41]){
  const [u,v,z]=at(x,.17,.89);
  cream.disk(u,v,z,.042,.042,.11,14);dark.disk(u,v,z+.001,.034,.034,.005,14);
 }
 box(boxes,-.16,-.1,.796,.32,.23,.032);
 box(cream,-.16,-.1,.816,.3,.204,.01);
 // Face the host's sign toward the museum. No instructions on its rear.
 const [ex,ey]=at(-2.06,-.93,0),A=Math.atan2(-ex,ey-WELCOME.doors[1]);
 const q=(x,y,h)=>[ex+cos(A)*x-sin(A)*y,ey+sin(A)*x+cos(A)*y,h-4.82];
 for(const s of [-1,1]){
  legs.rod(q(.438*s,.45,0),q(.438*s,0,1.41),.029);
  boxEasel(s);
 }
 function boxEasel(s){top.box(q(.438*s,0,.748),[.06,.072,1.496],A)}
 dark.box(q(0,0,.872),[.826,.048,1.13],A);
 for(const h of [.404,1.339])top.box(q(0,.044,h),[.891,.036,.048],A);
 for(const s of [-1,1])legs.rod(q(.437*s,.053,.43),q(-.437*s,.053,1.32),.008);
 const sign=graphic('plaza welcome',640,856,(g,w,h)=>{
  g.fillStyle='#25333c';g.fillRect(0,0,w,h);
  g.lineWidth=5;g.strokeStyle='#eab071';g.beginPath();g.arc(320,226,89,0,TAU);g.stroke();
  g.beginPath();g.ellipse(320,226,145,38,-.41,0,TAU);g.stroke();
  lettering(g,'新游戏试玩',66,462,101,'#fff7e8',700);
  lettering(g,'科 普 馆  ·  一 层',117,552,55,'#e7dac8');
  lettering(g,'现场登记',171,734,72,'#e7bb7e',600);
 });
 dark.grid(24,1,(u,v)=>at(rx+.061*v*cos(TAU*u),ry-.137,1.312+.061*v*sin(TAU*u)));
 put('reception • back print',panelAt(...at(.222,1.857,1.235),a+PI,1.12,1.12),starAtlas());
 put('reception • invitation',panelAt(...q(0,-.0255,.872),A,.804,1.092),sign);
 box(dark,.48,.219,.972,.85,.061,.35);
 put('reception • check in',...nameplate('试玩登记','PLAYTEST',at(.48,.184,.983),.83,.298,a,'#273841','#ffeac5',false));
 const dom=at(-1.47,.526,.594);
 paperDome(cream,legs,...dom,.231);
 for(let i=0;i<3;i++){
  const u=-.75+.16*i;
  box(cream,u,-.159,.8,.129,.191,.009);
  box(trim,u,-.095,.807,.112,.024,.003);
 }
 put('reception • seat',fabric,paint('temporary seating',0x818990,0,.43,.27));
 put('reception • seat leg',tube,silver);put('reception • feet',folio,inset);
 // The survey is staffed separately beside the way out.
 put('survey • check out',...nameplate('试玩回访','FEEDBACK',[-7.771,58.672,-3.597],.642,.241,0,'#435766','#fff6df',false));
 for(const [k,s,m] of [['tubes',legs,brushed],['joinery',top,ash],['cartons',boxes,kraft],['tape',folds,tape],['backing',dark,midnight],['band',trim,clay],['rocket',cream,card]])put('reception • '+k,s,m);
}
// One set of folding furniture is used inside the museum and on the plaza.
// The backrest is on the +Y edge in each chair's own coordinates.
function foldingSeat(metal,fabric,feet,base,a){
 const [x,y,z]=base,P=(u,v,h)=>[x+cos(a)*u-sin(a)*v,y+sin(a)*u+cos(a)*v,z+h];
 for(const side of [-1,1]){
  const u=side*.222;
  metal.rod(P(u,-.253,.022),P(u,.26,.87),.014,.014,10);
  metal.rod(P(u,.245,.022),P(u,-.207,.437),.014,.014,10);
  metal.rod(P(u-.023,.01,.26),P(u+.023,.01,.26),.023,.023,10);
  for(const v of [-.25,.245])feet.box(P(u,v,.018),[.036,.054,.036],a);
 }
 for(const [v,z] of [[.194,.114],[-.18,.147],[.186,.415],[-.195,.42],[.251,.864]])
  metal.rod(P(-.223,v,z),P(.223,v,z),.012);
 fabric.box(P(0,.002,.45),[.443,.42,.047],a);
 fabric.sweep(16,t=>{
  const u=(t-.5)*.438,v=.238-.744*u*u;
  return [[0,.668],[.026,.668],[.026,.853],[0,.853]].map(([d,h])=>P(u,v+d+(h-.85)*.29,h));
 });
}
function paperDome(s,ribs,x,y,z,r){
 // Faceted card model with folded seams and a base ring.
 const point=(i,j)=>[x+r*cos(j*PI/8)*cos(TAU*i/12),y+r*cos(j*PI/8)*sin(TAU*i/12),z+r*sin(j*PI/8)];
 for(let i=0;i<12;i++)for(let j=0;j<4;j++){
  s.quad(point(i,j),point(i+1,j),point(i+1,j+1),point(i,j+1));
  ribs.rod(point(i,j),point(i,j+1),.0026);
  ribs.rod(point(i,j),point(i+1,j),j?.0023:.006);
 }
}
function playTable(put){
 const z=-4.86,X=12.33,Y=69,desk=-4.08;
 const wood=new Shape(),paperStock=new Shape(),steel=new Shape(),tubes=new Shape(),plastic=new Shape(),
  black=new Shape(),rolls=new Shape(),cardboard=new Shape(),tape=new Shape(),stock=new Shape(),foil=new Shape(),
  clips=new Shape(),pencils=new Shape(),orange=new Shape(),maps=new Shape(),shine=new Shape(),ink=new Shape();
 const add=(label,s,m)=>put('game • '+label,s,m);
 // A temporary trestle table and a second, narrower bench for the facilitators.
 function foldingTable(x,y,w,h,top){
  wood.rounded([x,y,top-.028],[w,h,.056],.009,0,2);
  for(let side of [-1,1]){
   const yy=y+side*(h*.5-.162);
   steel.box([x,yy,top-.087],[w-.086,.046,.06]);
   for(let sign of [-1,1]){
    const xx=x+(w*.5-.108)*sign;
    const p=[xx,yy,top-.088],q=[xx+.032*sign,yy+.092*side,z+.026];
    tubes.rod(p,q,.022,.021,12);
    tubes.rod([xx,yy,top-.37],[xx,yy-.364*side,top-.083],.009);
    black.disk(q[0],q[1],z+.038,.026,.026,.038,12);
    black.rod([xx-.031,yy,top-.104],[xx+.031,yy,top-.104],.026);
   }
   steel.box([x+side*(w*.5-.08),y,top-.084],[.034,h-.182,.055]);
   tubes.rod([x-w*.5+.087,yy+.067*side,z+.217],[x+w*.5-.087,yy+.067*side,z+.217],.012);
  }
 }
 foldingTable(X,Y,1.372,2.884,desk);
 foldingTable(14.824,68.276,.756,2.44,desk);
 const wallX=15.239;
 // Low freestanding backboard with one clipped plan and a pinned star atlas.
 wood.box([wallX,68.33,-3.43],[.045,2.42,1.47]);
 for(const y of [67.23,69.43])steel.box([wallX,y,-3.76],[.081,.056,2.186]);
 add('sky chart',panelAt(15.207,68.723,-3.331,-PI/2,1.102,1.102),starAtlas());
 add('plan',panelAt(15.207,67.632,-3.253,-PI/2,.927,.637),fieldCard());
 for(const y of [67.31,67.99,68.29,69.15])tape.box([15.196,y,-2.824],[.007,.089,.116]);
 // Freestanding shelving open to the room. Gaps between cartons are intentional.
 const shelf=14.852;
 for(const dx of [-.265,.265])for(const dy of [-.869,.869])
  steel.box([shelf+dx,70.717+dy,z+.958],[.037,.037,1.916]);
 for(let j=0;j<4;j++)steel.box([shelf,70.717,z+.177+j*.54],[.598,1.808,.044]);
 function box(x,y,ground,w,d,h,open=false){
  const c=ground+h*.5;
  if(!open){
   cardboard.rounded([x,y,c],[w,d,h],.005);
   tape.box([x,y,ground+h+.002],[w,.055,.004]);
   tape.box([x-w/2-.002,y,ground+h-.049],[.004,.055,.099]);
  }else{
   cardboard.box([x,y,ground+.014],[w,d,.028]);
   for(const k of [-1,1]){
    cardboard.box([x+k*(w*.5-.005),y,c],[.01,d,h]);
    cardboard.box([x,y+k*(d*.5-.005),c],[w-.02,.01,h]);
   }
  }
  black.rounded([x-w/2-.003,y,c+h*.12],[.006,.104,.028],.002);
  paperStock.box([x-w/2-.004,y+d*.275,ground+h*.31],[.006,.104,.07]);
  for(let j=0;j<5;j++)ink.box([x-w/2-.008,y+d*.275+.009*j,ground+h*.31],[.002,.004,.044]);
 }
 for(let j=0;j<3;j++)for(let i=0;i<3;i++){
  if(j===1&&i===1)continue;
  box(shelf,70.146+.558*i,z+.199+j*.54,.512,.51-.019*i,.298+.043*((j+2*i)%4),j===1);
 }
 box(shelf-.038,71.078,z+1.819,.474,.658,.219);
 box(14.835,67.711,z,.581,.63,.565);
 box(14.787,69.294,z,.594,.464,.42);
 box(14.223,72.002,z,.68,.692,.533);
 box(14.224,71.986,z+.537,.592,.62,.368);
 box(14.019,66.53,z,.654,.563,.475,true);
 for(let i=0;i<5;i++){
  let x=13.845+.095*i,y=66.551+.089*sin(i*13),h=.72+.059*(i%3);
  rolls.rod([x,y,z+.035],[x,y,z+h],.043,.043,16);
  ink.disk(x,y,z+h-.003,.038,.038,.006,16);
 }
 paperDome(stock,clips,14.76,68.98,desk,.283);
 cardboard.box([14.814,67.57,desk+.109],[.417,.512,.215]);
 paperStock.box([14.732,68.225,desk+.05],[.443,.48,.1]);
 add('spare plans',printFlat(14.732,68.225,desk+.102,.45,.323,-PI/2),fieldCard());
 // Three pieces of foam board, taped joints, steel feet and spring clips.
 for(let j=0;j<3;j++){
  const y=Y+(j-1)*.832;
  stock.rounded([X,y,desk+.338],[.018,.83,.676],.003);
  cardboard.box([X,y,desk+.676],[.019,.831,.003]);
  for(const side of [-1,1])paperStock.box([X+.0096*side,y,desk+.335],[.001,.82,.666]);
 }
 for(const y of [67.79,68.585,69.415,70.21]){
  steel.box([X,y,desk+.012],[.183,.043,.024]);
  for(const d of [-1,1]){
   clips.box([X+d*.016,y,desk+.054],[.011,.046,.095]);
   clips.box([X+d*.014,y,desk+.654],[.009,.037,.048]);
  }
  clips.box([X,y,desk+.68],[.035,.037,.006]);
 }
 const map=fieldCard();
 for(const side of [-1,1]){
  for(const k of [-1,1]){
   const y=Y+.766*k,x=X+side*.344;
   foldingSeat(tubes,plastic,black,[X+side*(1.057+.043*k*side),y+.035*k,z],-PI/2*side+.068*k*side);
   const a=side*PI/2+.015*k;
   maps.box([x,y,desk+.004],[.837,.532,.007],a);
   add('matching map '+side+' '+k,printFlat(x,y,desk+.008,.817,.516,a),map);
   for(let j=0;j<2;j++){
    const u=x+.11*j-.086,v=y+.459*k;
    pencils.rod([u-.05,v,desk+.009],[u+.097,v+.039,desk+.009],.005,.005,6);
    ink.rod([u+.097,v+.039,desk+.009],[u+.118,v+.045,desk+.009],.005,.0008,6);
   }
   for(let j=0;j<3;j++){
    const xx=X+side*.178,yy=y+.508*k+.071*k*j;
    cardboard.rounded([xx,yy,desk+.029],[.119,.06,.056],.003);
    if(j===1)orange.box([xx,yy,desk+.058],[.028,.058,.002]);
   }
  }
  const x=X+side*.499,y=Y+.169*side;
  rolls.rod([x,y,desk],[x,y,desk+.114],.035,.047,22);
  paperStock.disk(x,y,desk+.118,.048,.048,.006,24);
  ink.disk(x,y,desk+.12,.043,.043,.004,24);
  for(let i=0;i<4;i++)pencils.rod([x,y,desk+.065],[x+.038*cos(i*4),y+.038*sin(i*4),desk+.20+.02*cos(i*4)],.005);
 }
 for(const side of [-1,1]){
  const x=X+.442*side,y=Y-.123*side;
  (side===1?orange:foil).disk(x,y,desk+.044,.071,.071,.044,34);
  paperStock.disk(x,y,desk+.045,.052,.052,.004,32);
  ink.disk(x,y,desk+.046,.044,.044,.002,32);
 }
 // Soft task lighting in the cove. Wiring goes to the wall behind the bench.
 for(const y of [67.23,69.43])steel.rod([15.24,y,-2.711],[14.74,y,-2.53],.015);
 steel.rounded([14.74,68.33,-2.512],[.087,2.326,.058],.019);
 shine.box([14.738,68.33,-2.544],[.06,2.293,.011]);
 for(const x of [10.08,13.174]){
  black.box([x,68.95,-1.175],[.075,8.004,.056]);
  for(const y of [65.58,68.17,70.47,72.15]){
   black.rod([x,y,-1.172],[x,y,-1.325],.072,.072,16);
   shine.disk(x,y,-1.324,.06,.06,.006,16);
  }
 }
 // Paper test session, using a small temporary sign on a free-standing rack.
 steel.box([14.811,70.755,-2.58],[.06,1.834,.36]);
 for(const y of [70.025,71.467])steel.box([14.809,y,-2.89],[.039,.039,.32]);
 add('session',...nameplate('新游戏试玩区','GAME   PLAYTEST',[14.777,70.755,-2.58],1.802,.329,-PI/2,'#273944','#fff4dd',false));
 for(const [label,s,m] of [['trestles',wood,ash],['hardware',steel,brushed],['tubes',tubes,silver],['seats',plastic,paint('folding seats',0x6f797e,0,.51,.26)],
  ['trim',black,basalt],['packing',cardboard,kraft],['paper',paperStock,paper],['maps',maps,card],['divider',stock,card],
  ['pencils',pencils,walnut],['fasteners',clips,brushed],['tape',tape,paint('paper tape',0xb58b54,0,.69,.01)],
  ['cups',rolls,paint('paper roll',0xd7b487,0,.75,.01)],['ink',ink,inset],['tokens',orange,amber],['blue tape',foil,fogBlue],['task lights',shine,white]])add(label,s,m);
}
function recordSheet(title,items){
 return graphic('print '+title,512,448,(g,w,h)=>{
  g.fillStyle='#f2e9d4';g.fillRect(0,0,w,h);
  lettering(g,title,36,79,43,'#293948',700);
  g.fillStyle='#637783';g.fillRect(36,105,440,4);
  items.forEach((t,i)=>{
   const y=143+60*i;
   lettering(g,t,36,y+17,25,'#3f534d');
   g.fillStyle='#b4a68c';g.fillRect(36,y+37,440,2);
   g.fillStyle='#526670';g.fillRect(320,y,132-16*i,4);
  });
  g.strokeStyle='#a44931';g.lineWidth=4;g.beginPath();g.arc(395,358,43,0,TAU);g.stroke();
 });
}
function fourthEpisode(stage){
 const day=['ep4_morning','ep4_day','ep4_night'],wet=['ep4_leak','ep4_repair'];
 stage(['ep4_morning'],put=>{
  const m=new Shape(),soil=new Shape(),r=rng(103);
  for(let s of [-1,1]){
   m.box([56.69,74.12+s*.334,-4.159],[.96,.035,.112]);
   m.box([56.69+s*.46,74.12,-4.159],[.04,.64,.112]);
  }
  for(let i=0;i<146;i++){
   let x=56.69+(r()-.5)*.79,y=74.12+(r()-.5)*.541;
   if(x<56.784&&x>56.409&&abs(y-74.1)<.17)continue;
   const d=.007+r()*.013;soil.disk(x,y,-4.11+d*.45,d,d*.75,d,7);
  }
  put('cart • rolled lip',m,silver);put('cart • loam',soil,paint('compost',0x65472e,13,.92,0));
  put('cart • printed estimate',printFlat(56.595,74.09,-4.1004,.289,.258,PI),recordSheet('报价单',['材料','运输','小计','合计']));
 });
 stage(['ep4_night','ep4_leak'],put=>{
  const lid=new Shape(),band=new Shape(),pen=new Shape();
  softBlock(lid,72.195,71.93,-3.971,.302,.232,.021,.022);
  band.box([72.195,71.93,-3.948],[.054,.232,.006]);
  for(let s of [-1,1])band.box([72.195,71.93+s*.116,-4.008],[.054,.007,.119]);
  pen.rod([72.56,71.831,-4.064],[72.51,72.01,-4.064],.006);
  put('desk • enamel lid',lid,porcelain);put('desk • lunch strap',band,fogBlue);put('desk • pen',pen,midnight);
  // Ink strokes, deliberately no invented dialogue.
  const note=graphic('desk note',300,400,(g,w,h)=>{
   g.fillStyle='#fff0b1';g.fillRect(0,0,w,h);
   const r=rng(927);g.lineWidth=3;g.strokeStyle='#47434a';
   for(let y of [72,136,195,260,326])for(let i=0;i<(y>280?3:7);i++){
    const x=(y>280?154:27)+32*i;
    g.beginPath();g.moveTo(x,y);for(let k=0;k<8;k++)g.lineTo(x+26*r(),y+27*r());g.stroke();
   }
  });
  put('desk • note',printFlat(72.42,71.935,-4.0649,.14,.19,PI),note);
 });
 stage(day,put=>{
  put('seed • handwritten sheet',printFlat(70.36,105.033,-3.995,.279,.269),recordSheet('育苗记录',['编号','切块','基质','定植']));
  const tray=new Shape(),tool=new Shape();
  const soil=new Shape().box([69.285,105.30,-3.756],[.411,.503,.011]);
  put('seed • exposed soil',soil,paint('mix',0x593624,13,.89,.03));
  const lip=new Shape();
  for(const s of [-1,1]){
   lip.box([69.285+s*.228,105.3,-3.764],[.034,.58,.037]);
   lip.box([69.285,105.3+s*.272,-3.764],[.431,.035,.037]);
  }
  put('seed • rim',lip,porcelain);
  for(let s of [-1,1])tray.box([68.64+s*.187,105.146,-3.977],[.014,.283,.046]);
  tool.box([68.858,105.481,-3.967],[.111,.083,.024],-.13);
  tray.rod([68.42,105.49,-3.98],[68.56,105.49,-3.98],.02,.017,14);
  put('seed • work tray',tray,ash);put('seed • scoop',tool,silver);
 });
 for(const condition of ['normal','leak','repair']){
  const keys=condition==='normal'?day:condition==='leak'?['ep4_leak','leak']:['ep4_repair','repair','replant'];
  stage(keys,put=>irrigation(put,condition));
 }
 stage([...day,...wet],put=>{
  const base=new Shape(),light=new Shape();
  base.disk(69.95,105.3,-3.947,.136,.136,.053,28);
  for(const s of [-1,1])light.box([69.28+s*.055,105.3,-3.701],[.071,.043,.026]);
  put('seed • arm bearing',base,brushed);put('seed • soft tips',light,midnight);
 });
 stage(wet,triageBenches);
 stage(['ep4_repair'],quarantine);
 stage([...day,...wet],lowWindow);
 stage(['plant','leak','repair','replant','postopen','harvest',...day,...wet],put=>roverAssembly(put,false));
 stage(['ep4_test'],roverTest);
}
function irrigation(put,mode){
 const burst=mode==='leak',fixed=mode==='repair';
 const legs=new Shape(),grips=new Shape(),bands=new Shape(),switches=new Shape();
 // Pipe clips are rooted in bed masonry. The failed coupling has a real break.
 for(let x of [61.31,63.09,65.17,66.71,68.98,70.19,71.6,73.69,74.65]){
  legs.box([x,119.174,-4.224],[.052,.046,.336]);
  legs.box([x,119.15,-4.047],[.052,.126,.052]);
  legs.box([x,119.2,-4.402],[.092,.11,.048]);
  grips.rod([x-.045,119.10,-4.02],[x+.045,119.10,-4.02],.043,.043,16);
 }
 for(let x of burst?[66.15,66.47]:[66.13,66.46]){
  bands.rod([x-.027,119.1,-4.02],[x+.027,119.1,-4.02],.069,.069,20);
 }
 if(burst){
  for(let x of [66.219,66.402]){
   grips.rod([x-.023,119.1,-4.02],[x+.023,119.1,-4.02],.04,.04,18);
  }
 }else if(fixed){
  for(let x of [66.13,66.46])for(let j=0;j<6;j++){
   let y=119.1+cos(TAU*j/6)*.068,z=-4.02+sin(TAU*j/6)*.068;
   grips.rod([x-.02,y,z],[x+.02,y,z],.012,.012,6);
  }
 }
 legs.disk(61,119.1,-4.743,.127,.127,.116,20);
 grips.rod([61,119.11,-4.3],[61,118.957,-4.3],.04,.031,14);
 const center=[61,118.934,-4.3];
 for(let j=0;j<4;j++)switches.rod(center,plus(center,[.147*cos(j*PI/2),0,.147*sin(j*PI/2)]),.009);
 switches.grid(36,10,(u,v)=>plus(center,[(.148+.019*cos(TAU*v))*cos(TAU*u),.019*sin(TAU*v),(.148+.019*cos(TAU*v))*sin(TAU*u)]));
 put('feed • clips',legs,silver);put('feed • fittings',grips,basalt);put('feed • union',bands,fixed?teal:bronze);
 put('feed • shutoff',switches,paint('oxide red',0xc84028,0,.35,.42));
 const screen=graphic('irrigation '+mode,696,416,(g,w,h)=>{
  g.fillStyle='#112b38';g.fillRect(0,0,w,h);
  lettering(g,'温室控制',38,69,39);
  lettering(g,burst?'供水异常':fixed?'管路复检':'育苗作业',449,70,41,burst?'#ff8155':'#89d0bd');
  for(let j=0;j<3;j++){
   const y=165+j*86;
   lettering(g,['光照','通风','供水'][j],40,y,29,'#bccdda');
   for(let i=0;i<35;i++){
    g.fillStyle=i<([26,22,burst?4:fixed?18:23])[j]?burst&&j===2?'#ff7148':'#75b8c9':'#263e4c';
    g.fillRect(160+i*14,y-26,9,24);
   }
  }
 });
 put('controls • '+mode,panelAt(69.27,105.754,-3.51,PI,.59,.35),screen);
 put('controls • bed display',panelAt(75.463,113.86,-3.394,-PI/2,1.043,.441),screen);
 if(burst)waterBreak(put);
}
function waterBreak(put){
 const pool=new Shape(),spray=new Shape(),mist=new Shape(),foam=new Shape(),r=rng(7313);
 const z=-4.837;
 pool.grid(94,1,(u,v)=>{
  const a=TAU*u,d=(.001+.999*v)*(1+.085*sin(3*a)+.05*sin(7*a)+.025*cos(13*a));
  return [66.91+1.82*d*cos(a)+.26*d*sin(a),117.45+1.561*d*sin(a),z];
 });
 for(let j=0;j<8;j++){
  const dx=.1+r()*1.02,dy=-.79-r()*1.67,h=.11+r()*.22;
  const jet=t=>[66.225+dx*t,119.1+dy*t,-4.02+h*t-(.808+h)*t*t];
  const width=j<2?.022:.009;
  spray.grid(20,6,(u,v)=>plus(jet(u),times([cos(TAU*v),0,sin(TAU*v)],width*(1-.68*u))));
  let [x,y]=jet(1);
  for(let k=0;k<2;k++)foam.grid(28,1,(u,v)=>{
   const t=TAU*u,R=.082+.003*v+.156*k;
   return [x+R*cos(t),y+R*sin(t),z+.004+.001*j];
  });
  for(let k=0;k<34;k++){
   const t=r(),p=plus(jet(t),[(r()-.5)*.19*t,(r()-.5)*.27*t,(r()-.5)*.18*t]);
   mist.rod(p,plus(p,[.001,-.015*t,-.021*t]),.003+r()*.006,.001,5);
  }
 }
 put('burst • wet concrete',pool,paint('film of water',0x867e71,14,.16,.32,1));
 put('burst • jets',spray,paint('water jets',0x7e918e,14,.12,.15,.73));
 put('burst • droplets',mist,paint('mist',0xeaf9ff,0,.17,.43,.87));
 put('burst • ripples',foam,paint('foam',0xdaf5fd,0,.22,.49,.52));
}
function triageBenches(put){
 const frame=new Shape(),rail=new Shape(),casework=new Shape();
 for(let x of [65.83,68.87]){
  for(let y of [112.19,112.59])frame.rod([x,y,-2.13],[x,y,2.11],.019);
  rail.box([x,112.377,-2.334],[.054,.504,.051]);
 }
 for(let [x,w,z] of [[67.35,3.4,-3.96],[73.04,1.98,-3.86]])for(const s of [-1,1]){
  frame.box([x,112.375+.349*s,z+.011],[w,.038,.043]);
  rail.box([x,112.375+.348*s,z-.057],[w,.062,.089]);
 }
 for(let i=0;i<30;i++)rail.box([65.762+i*.109,112.107,-2.167],[.073,.023,.104]);
 casework.box([73.717,112.473,-3.681],[.39,.135,.353]);
 casework.box([73.717,112.486,-3.838],[.467,.234,.044]);
 put('bench • meter',panelAt(73.717,112.543,-3.656,PI,.328,.224),graphic('monitor 03',440,296,(g,w,h)=>{
  g.fillStyle='#102a35';g.fillRect(0,0,w,h);lettering(g,'03   /   单独观察',27,67,43);
  g.strokeStyle='#92cfb0';g.lineWidth=5;g.beginPath();g.moveTo(24,190);
  for(let i=0;i<45;i++)g.lineTo(24+8.8*i,190-31*sin(i*.29)+6*cos(i));g.stroke();
 }));
 put('bench • drainage rails',frame,brushed);put('bench • vents',rail,basalt);put('bench • reader',casework,porcelain);
}
function quarantine(put){
 const rail=new Shape(),tray=new Shape();
 for(let s of [-1,1]){
  tray.box([78.78,119.6+.325*s,-3.975],[1.492,.031,.048]);
  rail.rod([78.78+.69*s,119.945,-4],[78.78+.69*s,119.945,-3.324],.017);
 }
 rail.box([78.78,119.944,-3.386],[1.44,.053,.226]);
 put('isolation • rack',rail,basalt);put('isolation • tray',tray,amber);
 put('isolation • sign',...nameplate('隔离观察','Q U A R A N T I N E',[78.78,119.915,-3.386],1.32,.212,0,'#523929'));
 put('isolation • log',printFlat(79.925,119.60,-3.994,.547,.643),recordSheet('隔离记录',['盆号','基质','通风','复检']));
}
function lowWindow(put){
 // The display is a box set forward of the pavilion wall. Fix both brackets
 // into its jambs and close the sightline to the globe until the test.
 const rail=new Shape(),cloth=new Shape(),hem=new Shape();
 rail.rod([-35.731,69.523,-3.421],[-32.519,69.523,-3.421],.026,.026,14);
 for(const x of [-35.67,-32.58]){
  rail.box([x,69.604,-3.421],[.071,.188,.108]);
  rail.box([x,69.65,-3.421],[.141,.022,.155]);
 }
 const fold=(u,v)=>[-35.656+3.062*u,69.523+.052*cos(TAU*11*u)*(.48+.5*v)-.03*v,
  -3.466-1.039*v+.013*sin(u*11*TAU+.74)*v];
 cloth.grid(176,9,fold);
 for(let j=0;j<=22;j++){
  const p=fold(j/22,0);
  rail.rod(p,[p[0],69.523,-3.415],.012,.012);
 }
 for(let v of [.02,.955])hem.grid(176,1,(u,d)=>plus(fold(u,v+d*.025),[0,-.002,0]));
 put('window • track',rail,brushed);put('window • folded cloth',cloth,paint('cotton drill',0x7e8288,12,.93,.01));
 put('window • sewn hem',hem,fogBlue);
}
// Both test vehicles share one assembly. Only the front left wheel of the
// running test is detached. The fully equipped vehicle stays on its own bench.
function roverAssembly(put,fault){
 const metal=new Shape(),tires=new Shape(),casework=new Shape(),lens=new Shape(),bronzePlate=new Shape();
 const insulation=new Shape(),frame=new Shape(),leads=new Shape(),cells=new Shape();
 const wheel=(x,y,z)=>{
  for(let j=0;j<26;j++){
   const a=TAU*j/26,c=cos(a),s=sin(a);
   for(const k of [-1,1])tires.rod([x,y+.158*c,z+.158*s],[x+.052*k,y+.158*c+.021*s,z+.158*s-.021*c],.006,.006,6);
  }
  for(let s of [-1,1]){
   const ring=(mesh,x0,r0,x1,r1)=>mesh.grid(32,1,(u,v)=>{
    const r=mix(r0,r1,v);
    return [x+s*mix(x0,x1,v),y+r*cos(u*TAU),z+r*sin(u*TAU)];
   });
   ring(tires,.053,.154,.06,.134);ring(tires,.06,.134,.06,.087);
   ring(frame,.061,.085,.065,.066);ring(metal,.065,.065,.065,.026);
   ring(bronzePlate,.065,.034,.08,.03);ring(frame,.08,.03,.08,.001);
   for(let j=0;j<6;j++){
    const Y=y+.049*cos(TAU*j/6),Z=z+.049*sin(TAU*j/6);
    frame.rod([x+s*.064,Y,Z],[x+s*.074,Y,Z],.007,.007,6);
   }
  }
 };
 for(const [x,y,z,test] of [[-32,65.2,-4.86,true],[-37.75,70.63,-4.14,false]]){
  const point=(a,b,c)=>[x+a,y+b,z+c];
  for(const s of [-1,1]){
   if(!fault||!test||s===1)wheel(x+.37*s,y-.31,z+.16);
   wheel(x+.37*s,y+.31,z+.16);
   frame.rounded(point(.272*s,-.025,.392),[.021,.661,.157],.008);
   casework.rounded(point(.286*s,-.174,.395),[.016,.32,.135],.007);
   for(let j=0;j<11;j++)metal.rounded(point(.289*s,.02+j*.023,.393),[.023,.012,.125],.005);
   for(let j=0;j<4;j++){
    const a=-.315+j*.091;
    for(const level of [.35,.435])frame.rod(point(s*.291,a,level),point(s*.298,a,level),.005,.005,6);
   }
   for(const t of [-1,1]){
    metal.rod(point(.312*s,.011,.28),point(.312*s,t*.31,.16),.024,.019,8);
    bronzePlate.rod(point(.294*s,t*.31,.16),point(.318*s,t*.31,.16),.045,.041,12);
    if(t===1)frame.rod(point(.163*s,.198,.488),point(.163*s,.211,.647),.017);
    if(t===1)metal.rod(point(.163*s,.211,.641),point(.163*s,.217,.702),.022);
    frame.rounded(point(.235*s,.276*t,.495),[.067,.047,.035],.009);
   }
   for(let k=0;k<2;k++){
    const cable=u=>point(s*(.195+.061*sin(PI*u)),.253+.13*sin(PI*u)+.022*k,.494+.235*u);
    for(let j=0;j<15;j++)(k?leads:tires).rod(cable(j/15),cable((j+1)/15),.0055);
   }
   metal.rounded(point(.185*s,-.395,.356),[.11,.051,.051],.01);
   lens.rounded(point(.185*s,-.423,.356),[.081,.009,.023],.004);
  }
  casework.rounded(point(0,.21,.739),[.437,.142,.135],.018,0,2);
  frame.rounded(point(0,.14,.736),[.418,.025,.103],.011);
  metal.rounded(point(0,.21,.811),[.457,.164,.016],.006);
  for(let i=0;i<6;i++)frame.rounded(point((i-2.5)*.047,.207,.82),[.013,.122,.012],.003);
  for(let [dx,r] of [[-.127,.042],[.124,.032],[.03,.014]]){
   const p=point(dx,.091,.738);
   for(const [mesh,R,h] of [[metal,r+.005,.023],[tires,r,.015],[bronzePlate,r*.81,.009],[cells,r*.70,0]]){
    mesh.rod(plus(p,[0,.045,0]),plus(p,[0,h,0]),R,R,24);
    mesh.grid(32,1,(u,v)=>plus(p,[R*v*cos(TAU*u),h-.002*(1-v*v),R*v*sin(TAU*u)]));
   }
   lens.grid(12,1,(u,v)=>plus(p,[r*(-.18+.097*v*cos(TAU*u)),-.003,r*(.25+.097*v*sin(TAU*u))]));
  }
  frame.rounded(point(0,-.07,.538),[.408,.347,.013],.006);
  for(let i=0;i<5;i++)for(let j=0;j<4;j++)cells.rounded(point((i-2)*.078,-.07+(j-1.5)*.082,.548),[.074,.079,.009],.003);
  metal.rounded(point(0,-.443,.255),[.546,.101,.107],.015);
  frame.rounded(point(0,-.497,.256),[.481,.018,.084],.006);
  for(let i=-7;i<=7;i++)metal.box(point(.031*i,-.508,.256),[.011,.013,.067]);
  bronzePlate.rounded(point(0,-.388,.193),[.556,.067,.023],.007);
  for(const s of [-1,1]){
   frame.rounded(point(.223*s,-.383,.396),[.049,.033,.151],.006);
   for(let j=0;j<2;j++)metal.rod(point(.223*s,-.398,.35+.072*j),point(.223*s,-.405,.35+.072*j),.009,.009,6);
  }
  // Crinkled insulation retained by two narrow bands.
  insulation.grid(36,12,(u,v)=>point((u-.5)*.392,-.375-.007*sin(41*u+4*sin(22*v+9*u))-.004*sin(36*v),.313+v*.153));
  for(const s of [-1,1])frame.rounded(point(.106*s,-.389,.391),[.022,.009,.167],.004);
  metal.rounded(point(0,-.027,.477),[.558,.697,.016],.007);
 }
 put('rover • joints',metal,inox);put('rover • treads',tires,paint('tread rubber',0x28292b,0,.78,.06));
 put('rover • casing',casework,paint('rover white',0xbfbeb2,0,.412,.31));put('rover • optics',cells,paint('optics',0x173b56,0,.16,.55));
 put('rover • shielding',insulation,paint('thermal foil',0xd49546,16,.381,.65));put('rover • hubs',bronzePlate,bronze);
 put('rover • mounts',frame,gunmetal);put('rover • cable',leads,oxide);put('rover • running lights',lens,ice);
}
function roverTest(put){
 const metal=new Shape(),tires=new Shape(),color=new Shape();
 roverAssembly(put,true);
 const wheelX=-32.877,wheelY=64.675;
 for(let i=0;i<22;i++){
  const a=TAU*i/22,x=wheelX+.155*cos(a),y=wheelY+.155*sin(a);
  tires.box([x,y,-4.799],[.019,.026,.103],a);
 }
 metal.disk(wheelX,wheelY,-4.732,.083,.083,.128,24);
 tires.disk(wheelX,wheelY,-4.73,.032,.032,.012,24);
 for(let i=0;i<5;i++){
  const a=TAU*i/5;
  color.disk(wheelX+.059*cos(a),wheelY+.059*sin(a),-4.727,.009,.009,.01,7);
 }
 metal.rod([-32.326,64.89,-4.7],[-32.461,64.89,-4.7],.051,.039,16);
 color.rod([-32.423,64.89,-4.7],[-32.447,64.89,-4.7],.068,.068,14);
 // Low inspection marks stop clear of the rock tray and the walking aisle.
 for(let s of [-1,1]){
  for(let j=0;j<7;j++)color.box([-32+s*1.14,63.966+.409*j,-4.857],[.04,.249,.006]);
  metal.box([-37.749,70.636+s*.44,-4.165],[1.666,.146,.05]);
 }
 const wall=new Shape().box([-39.49,69.34,-2.726],[.082,1.994,1.101]);
 put('workshop • display',wall,midnight);
 put('workshop • test monitor',panelAt(-39.443,69.34,-2.726,PI/2,1.94,1.046),orbitalGraphic('rover instrumentation','月面任务测试','L U N A R   /   R O V E R'));
 put('rover • suspension',metal,brushed);put('rover • treads',tires,paint('tread rubber',0x243039,0,.78,.06));
 put('rover • covers',color,amber);const dustCap=new Shape();
 dustCap.grid(16,1,(u,v)=>[-32.462,64.89+.039*v*cos(TAU*u),-4.7+.039*v*sin(TAU*u)]);
 dustCap.disk(wheelX,wheelY,-4.734,.126,.126,.01,32);
 put('rover • axle cap',dustCap,gunmetal);
}
