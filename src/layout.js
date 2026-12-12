// Physical master plan. Relocate rigid assemblies, never scale the interiors or the cameras.
const LAYOUT={
 research:[10,0,0],greenhouse:[10,6,0],lunar:[-1.75,-2.5,0],
 grade:-4.86,upper:-.86,platform:0,ring:20.98,
 lift:[46,63.1],entry:[53,65],center:[53,77]
};
const floorZ=level=>level===1?LAYOUT.grade:1.18+(level-2)*3.96;
function translateNode(o,[x,y,z]){
 const a=o.vertices.slice();
 for(let i=0;i<a.length;i+=8){a[i]+=x;a[i+1]+=y;a[i+2]+=z}
 return {...o,vertices:a};
}
function correctedScene(scene){
 if(scene.planned)return scene;
 const nodes=[];
 for(let o of scene.nodes){
  let n=o.name;
  if(/^(meeting47_(screen|door_|blue_door|south_header0)|small64_(front_door_open|door_inset_window))/.test(n))continue;
  // The loaded cart is parked along the return wall, never on the approach line.
  if(/^ep4_(soil_cart_|cart_|quote)/.test(n))o=translateNode(o,[-.36,-1.88,0]);
  // The casters must rest on the fitted carpet, not 2 cm below it.
  if(/^office61_desk\d+_(chair|caster|arm)/.test(n)||/^schedule61_(chair|endchair)/.test(n))o=translateNode(o,[0,0,.02]);
  if(/^(ground$|campus44_north_ground|campus_43_research_lobby_floor|hall51_double_vault|walk54_inlay|land54_(soil|curb)00|land54_(soil|curb)20|court65_staff_crossing|path45_greenhouse)/.test(n))continue;
  const at=bounds(o.vertices).center;
  if(/^(research63|campus_43|office61|schedule61)_/.test(n)||n.startsWith('ep4_')&&at[0]>16&&at[1]<90)o=translateNode(o,LAYOUT.research);
  else if(/^(green\d+|control65|ctrl68|crop60|water61|court65)_/.test(n)||n.startsWith('ep4_')&&at[1]>90)o=translateNode(o,LAYOUT.greenhouse);
  else if(/^(small\d+|archive61|construction64|moon60)_/.test(n)||n.startsWith('ep4_')&&at[0]<-20)o=translateNode(o,LAYOUT.lunar);
  if(/^(campus_43_research_mullion|research63_glass_retained)/.test(n)&&at[1]<67&&Math.abs(at[0]-43)<2&&bounds(o.vertices).radius<4.2)continue;
  nodes.push(o);
 }
 // Build foliage from the centres of actual pots, only for the harvest state.
 const bit=1<<scene.keys.indexOf('harvest');
 const leaves=new Shape(),stems=new Shape(),rnd=rng(3012);
 for(const o of nodes){
  if(!o.name.startsWith('crop60_soil')||!(o.mask&bit))continue;
  const [x,y,z]=bounds(o.vertices).center;
  for(let k=0;k<6;k++){
   const a=TAU*rnd(),len=.17+.27*rnd(),h=.13+.14*rnd(),r=[cos(a),sin(a)];
   const p=t=>[x+r[0]*len*t,y+r[1]*len*t,z+h*sin(t*1.89)];
   stems.rod(p(0),p(.45),.007,.004);
   leaves.grid(4,7,(u,t)=>{
    const d=(u-.5)*.23*sin(t*PI),v=p(.4+.6*t);
    return [v[0]-r[1]*d,v[1]+r[0]*d,v[2]+.065*sin(t*PI)-.15*abs(d)];
   });
  }
 }
 for(const [s,m] of [[leaves,paint('late foliage',0x96a244,7)],[stems,paint('petiole',0x807532)]]){
  if(s.i.length)nodes.push({name:'greenhouse '+m.name,group:'rooms',vertices:new Float32Array(s.v),indices:new Uint32Array(s.i),mat:m,mask:bit});
 }
 return {...scene,planned:true,nodes};
}
function relocated([x,y,z]){
 let p=[x,y,z];
 if(x===-35&&y>=40&&y<=51)return [-39.8,y,z];
 if(x===43&&y===57)return [53,46.7,z];
 if(x>35&&y>=62&&y<91)return plus(p,LAYOUT.research);
 if(x>43.8&&y>=91&&y<130)return plus(p,LAYOUT.greenhouse);
 if(x< -20&&x>=-38&&y>54&&y<77)return plus(p,LAYOUT.lunar);
 if(x===-40&&y>=51&&y<=78)return [x-1.53,y,z];
 return p;
}
function ringPoint(a,r=-1.63,z=LAYOUT.ring){
 let x=(24+r)*cos(a),y=(18+r)*sin(a);
 return [53+x*cos(.34)-y*sin(.34),77+x*sin(.34)+y*cos(.34),z];
}
function planStory(story){
 for(const [k,v] of Object.entries(story.shots)){
  const d=/^(office|ep4office|research|ep4link)/.test(k)?LAYOUT.research:/^(green|control62|ep4rescue|ep4vent)/.test(k)?LAYOUT.greenhouse:/^(small|ep4moon)/.test(k)?LAYOUT.lunar:ZERO;
  if(!/^(research|green59cut)/.test(k))v[1]=plus(v[1],d);
  v[2]=plus(v[2],d);
 }
 // Reframe old cameras that faced removed towers or intersect the new architecture.
 const reframed={
  city53:[[-77,-66,11],[-6,-37,15.5],57],
  research53:[[90,-9,7],[48,77,23],60],
  green59cut:[[24,136,18],[66,112,-.6],52],
  control62:[[68.58,107,-3.22],[69.5,105.49,-3.69],57],
  ep4moon:[[-32.12,67.3,-3.22],[-34.16,69.85,-3.93],56],
  small64front:[[-26.8,49.42,-3.22],[-31,58,-1.87],51],
  train45:[[18.53,101.9,-3.2],[25.34,101.81,-3.14],64],
  hall48:[[3.48,84,-3.17],[-3.09,74.9,-.7],62],
  routecheck:[[17.1,-8.3,3.6],[2,1,1.12],45],
  shop54seat:[[-24.37,31.55,-3.43],[-15.4,62,-1.13],48],
  front48:[[-3.68,39,-3.1],[0,62,1.9],66],
  ep4rescue:[[71.12,114.3,-3.12],[73,112.4,-3.79],49],
  ep4vent:[[69.29,114.81,-3.26],[67.4,112.4,-3.79],54],
  ep4office:[[53.74,77.25,-3.218],[58.06,75.54,-3.33],53],
  ep4link:[[51,90.27,-3.21],[56,103,-3.1],53],
  office:[[56,55.76,-3.17],[53,65,-1.45],58],
  hall63:[[-4.9,81.84,-3.21],[-2.5,74.3,-1.7],65],
  street51:[[-10,-13,-3.14],[3.2,4.5,2],60],
  upper48overview:[[23,42,27],[0,81,-.74],55],
  repair48:[[1.5,79,-3.22],[-3.25,74.3,-1.14],62]
 };
 for(const [k,p] of Object.entries(reframed))story.shots[k].splice(1,3,...p);
 const j10=story.walkRoutes.J10;
 const old=j10.findIndex(([x,y])=>x===45&&y===117);
 if(old>=0)j10.splice(old,j10.findIndex(([x,y])=>x===43&&y===76)-old,...story.walkRoutes.staff_green_shortcut.slice(1,-2).reverse());
 for(const k of Object.keys(story.walkRoutes))story.walkRoutes[k]=story.walkRoutes[k].map(relocated);
 const launch=-2.13;
 const ring=Array.from({length:101},(_,i)=>ringPoint(launch+i*TAU/100));
 for(const [k,route] of Object.entries(story.homeRoutes))if(k.startsWith('entry_'))route.unshift([6.02,1.16,0]);
 const lobby=[[53,60.2,-4.86],[53,65,-4.845],[53,76,-4.845],[58.09,76,-4.838],[60.7,76,-4.838]];
 const roster=[...lobby,[60.7,77.975,-4.838],[60.7,78.82,-4.838]];
 const walks={
  officePass:['科研楼南门 · 办公室 · 排班室',roster],
  officeReturn:['从排班室走回南庭',roster.slice().reverse()],
  toDesk:['大厅 · 办公室 · 靠窗工位',[...lobby.slice(2),[71.5,76,-4.838],[71.5,74.98,-4.838]]],
  ringWalk:['科研楼 7F · 环廊一周',ring],
  toRing:['科研楼南庭 · 乘梯到 7F 环廊',[[53,56,-4.86],[46,57,-4.86],[46,61,-4.86],[46,63.1,-4.86],[46,63.1,20.98],[46,61.2,20.98],...ring.slice(0,16)]],
  forecourt:['下车 · 广场 · 大厅 · 二层会议室',[...story.walkRoutes.station_to_hall,...story.walkRoutes.meeting.slice(1)]],
  westCourt:['小卖部 · 西侧步道 · 月球基地',[[-21.5,28.5,-4.86],[-21,36,-4.86],[-24,41,-4.86],[-25,51,-4.86],[-30.25,54,-4.86],[-30.25,58.5,-4.86]]],
  eastCourt:['科研楼北门 · 温室操作廊',story.walkRoutes.staff_green_shortcut]
 };
 for(const [k,[label,points]] of Object.entries(walks)){
  story.walkRoutes[k]=points;story.walkLabels[k]=label;
  for(const [key,v] of Object.entries(story.phaseRouteKeys)){
   if(k==='eastCourt'&&!v.includes('staff_green_shortcut'))continue;
   if(k==='westCourt'&&!v.includes('small64_front_entry'))continue;
   v.unshift(k);
  }
 }
 return story;
}
function services(put){
 const c=LAYOUT.ring,glassSides=new Shape(),struts=new Shape(),walking=new Shape(),light=new Shape();
 const [x,y]=LAYOUT.lift;
 // South elevator has separate ground and upper door slots. Its car travels with the observer.
 for(let s of [-1,1]){
  glassSides.box([x+s*1.28,y,9.28],[.069,2.55,28.28]);
  for(let a of [-1,1])struts.box([x+s*1.28,y+1.27*a,9.26],[.16,.16,28.36]);
  struts.box([x+s*1.11,y,9.23],[.063,.122,28.38]);
  light.box([x+s*1.295,y-.62,9.12],[.093,.066,27.86]);
 }
 glassSides.box([x,y+1.26,9.2],[2.54,.062,28.26]);
 glassSides.box([x,y-1.26,9.22],[2.54,.062,23.34]);
 struts.box([x,y,23.62],[2.87,2.87,.35]);
 for(let i=0;i<6;i++)for(let s of [-1,1])struts.box([x+s*1.21,y,1.18+3.96*i],[.22,2.74,.103]);
 walking.box([x,60.7,c-.18],[2.49,2.59,.36]);
 for(let s of [-1,1])glassSides.box([x+s*1.17,61.44,c+.6],[.054,.95,1.2]);
 const car=new Shape().box([x,y,-4.93],[2.148,2.47,.14]),carSides=new Shape(),carLight=new Shape();
 car.box([x,y,-2.541],[2.146,2.39,.084]);
 carLight.box([x,y,-2.589],[1.62,1.86,.02]);
 for(const sign of [-1,1]){
  const X=x+sign*1.046;
  carSides.box([X,y,-3.717],[.026,2.34,2.29]);
  for(const dy of [-1.14,1.14])car.box([X,y+dy,-3.717],[.048,.062,2.29]);
  car.rod([x+sign*.946,y-.94,-3.89],[x+sign*.946,y+.94,-3.89],.023);
  for(const dy of [-.86,.86])car.rod([x+sign*.95,y+dy,-3.89],[X,y+dy,-3.89],.016);
 }
 carSides.box([x,y+1.158,-3.717],[2.08,.026,2.29]);
 put('express • cabin glazing',carSides,glass,'lift');
 put('express • cabin light',carLight,ice,'lift');
 put('express • car',car,silver,'lift');
 put('express • rails',struts,silver,'district');put('express • enclosure',glassSides,glass,'district');
 put('express • landing',walking,ivory,'district');put('express • luminous guide',light,ice,'district');
 const forecourt=new Shape();
 forecourt.box([52.4,96,-4.92],[13.9,14,.12]);forecourt.box([44.63,112.5,-4.916],[18.9,18.4,.112]);
 forecourt.box([21.8,77,-4.919],[12.2,29.7,.118]);
 put('linked courts',forecourt,tile,'district');
 const edging=new Shape(),surface=new Shape();
 for(const [xx,yy,rx,ry] of [[-11.25,46.8,2.6,3.5],[-34.6,46.7,4.26,5.09]]){
  edging.disk(xx,yy,-4.51,rx,ry,.38);surface.disk(xx,yy,-4.45,rx-.25,ry-.25,.13);
 }
 put('west court • bench rim',edging,ivory,'garden');put('west court • soil',surface,paint('soil',0x554530),'garden');
}
