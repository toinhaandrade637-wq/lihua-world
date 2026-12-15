// Physical master plan. Relocate rigid assemblies, never scale the interiors or the cameras.
const LAYOUT={
 research:[10,0,0],greenhouse:[10,6,0],lunar:[-1.75,-2.5,0],
 grade:-4.86,upper:-.86,platform:0,ring:20.98,
 lift:[49.1,77.2],entry:[53,65],center:[53,77]
};
// The host and the visitors stand on opposite sides of the table. Local -Y
// faces the main doors. All positions include the plaza's 40 mm paver finish.
const WELCOME={desk:[-7.04,46.55,-4.82],doors:[0,62,-4.86],tree:[-11.25,46.86]};
WELCOME.yaw=Math.atan2(-WELCOME.desk[0],WELCOME.desk[1]-WELCOME.doors[1]);
function atDesk(u,v,z){
 const [x,y,g]=WELCOME.desk,a=WELCOME.yaw;
 return [x+u*cos(a)-v*sin(a),y+u*sin(a)+v*cos(a),g+z];
}
WELCOME.pause=atDesk(-.24,-1.86,0);
const stairShift=1.92;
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
  if(/^(crop60_open_|green45_(locked_door|door_lock)|green59_(outer_wall[03]|door_handle|door_lamp|locked_door|empty_basket)|small46_(moon_surface|chalk_)|small64_(west_low|high_glass|high_mullion))/.test(n))continue;
  const finish=labFinish(n,o.mat);if(finish)o={...o,mat:finish};
  if(/^(court65_wayfinding|outer_walk_|central_walkway|ground_service_path|service_street_|V34_access_walk)/.test(n))continue;
  // Remove the former door-side recruitment sign and carton parts, including
  // the spare furniture from the other side of the hall. Keep the exit survey.
  if(/^(outside59_|entry64_|trial(46|59|67|68)_|trial64_(?!curved_wall)|trial69_wall_sign)/.test(n))continue;
  if(/^exit59_/.test(n))o=translateNode(o,[0,0,.04]);
  if(n==='exit59_followup_label')continue;
  // Move the flight, both handrails and the actual opening together. The
  // original top riser ended directly on the meeting-room corner.
  if(/^hall45_(nebula_ring|ring_post|projection_annulus)/.test(n)||n==='upper48_floor_3')continue;
  if(/^(campus44_meeting_stair|upper48_stair_[we]_)/.test(n))o=translateNode(o,[0,stairShift,0]);
  if(n==='meeting47_level'||n.startsWith('meeting50_'))o={...o,mat:paint('gallery structure',0xc2bcb0,5,.63,.035)};
  if(/^(campus44_public_hall_floor|hall48_(east_)?floor_extension|upper48_floor_\d+|meeting47_level|meeting50_floor_extension)$/.test(n))o={...o,mat:terrazzo};
  if(/^station_(gate_.*_glass|fixed_glass)/.test(n))o={...o,mat:paint('station laminated barrier',0x668993,1,.21,.18,.48)};
  if(n==='pod_door_window_outer')o={...o,mat:paint('sliding safety pane',0x7296a2,1,.13,.16,.54)};
  if(n==='pod_shell_4_0'||n==='pod_tail_glass'||n.startsWith('pod_')&&o.mat.name==='pod_laminated_glass')
   o={...o,mat:paint('smoke laminated pane',0x658997,1,.145,.2,.49)};
  if(/^water61_(spray|puddle|valve_handle)/.test(n)||/^ep4_(old_valve|spare_wheel|low_window_cover|cover_rail)/.test(n))continue;
  if(/^ep4_(food|chopstick|note)/.test(n))o=translateNode(o,[0,0,-.01]);
  if(/^ep4_seed_/.test(n))o=translateNode(o,[-.621,.238,-.007]);
  if(/^moon60_comm_(table|chair|phone)1_/.test(n))o=translateNode(o,[-.97,0,0]);
  if(n==='ep4_manual_record')o=translateNode(o,[.57,.108,-.006]);
  if(n==='ep4_small_shovel')o=translateNode(o,[-.742,.039,-.002]);
  // The imported detached tyre was authored relative to a different
  // axle origin. Derive its transform from its own centre in final space.
  if(n==='ep4_broken_wheel'){
   const v=o.vertices.slice(),[cx,cy,cz]=bounds(v).center;
   for(let i=0;i<v.length;i+=8){
    const x=v[i],nx=v[i+3];v[i]=-32.877-(v[i+2]-cz);v[i+1]=64.675+(v[i+1]-cy);
    v[i+2]=-4.798+x-cx;v[i+3]=-v[i+5];v[i+5]=nx;
   }
   nodes.push({...o,vertices:v});continue;
  }
  if(/^pod_seat_[1-4]_|^office61_plant(pot|leaf|stem)/.test(n))continue;
  if(/^construction64_partial_ceiling/.test(n))o=translateNode(o,[0,0,-.055]);
  if(/^green59_(env_control|control_display|irrigation_pipe)/.test(n))o=translateNode(o,[0,-1.14,0]);
  if(n==='green59_endglass59.0_1_0'||n==='green59_endkick59.0_1')continue;
  // The old approach splines and the stand-alone prolongations used different radii.
  if(o.group==='track' && /^(V33_(guide|pier)|V35_(route|extension)|central_guideway|central_track_pier|pier_base)/.test(n))continue;
  if(/^(meeting47_(corridor_south_end|ceiling_south_corridor50|south_side0|south_end|south_header50|ceiling$)|upper48_(corridor_|front_balcony_s_)|hall47_(primary|secondary)_)/.test(n))continue;
  if(n==='meeting47_credenza')o=translateNode(o,[0,.065,0]);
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
  // Keep the same two labelled containers, soil, seeds and stakes at isolation.
  if(/^crop60_(pot|soil|flagpost|flag|seed)[56]_1$/.test(n)&&o.mask===3072){
   const off=[n.includes('5_1')?11.5:11.42,7.225,-.04];
   nodes.push({...translateNode(o,off),mask:1<<scene.keys.indexOf('ep4_repair')});
   o={...o,mask:1<<scene.keys.indexOf('ep4_leak')};
  }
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
 dressScenes(scene,nodes);
 return {...scene,planned:true,nodes};
}
function relocated([x,y,z]){
 let p=[x,y,z];
 if(abs(x-11.02)<.003&&y>=76.499&&y<=85.781&&z<0)return [x,y+stairShift,z];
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
  forward:[[1.845,0,1.345],[-3.3,0,1.034],56],
  reverse:[[-1.743,-.04,1.43],[.79,.053,1.1],72],
  meet50axis:[[9.514,73.35,.772],[1.53,71.04,.403],53],
  stairs48:[[11.02,86.9,-2.908],[11.06,78.4,.48],65],
  city53:[[18,-93,10],[2,-30,16],52],
  ep4link:[[57.5,95.58,-3.29],[55.93,103.15,-2.97],53],
  research53:[[90,-9,7],[48,77,23],60],
  green59cut:[[24,136,18],[66,112,-.6],52],
  control62:[[68.58,107,-3.22],[69.5,105.49,-3.69],57],
  ep4moon:[[-31.5,66.86,-3.35],[-34.07,69.64,-3.79],52],
  trial46:[[13.25,71.75,-3.42],[10.99,65.87,-3.76],62],
  trial66axis:[[6.66,66.21,-3.2],[-2,59.6,-3.31],62],
  trial66back:[[8.92,71.82,-3.42],[12.41,68.76,-3.62],57],
  small64front:[[-26.8,49.42,-3.22],[-31,58,-1.87],51],
  train45:[[18.53,101.9,-3.2],[25.34,101.81,-3.14],64],
  hall48:[[3.48,84,-3.17],[-3.09,74.9,-.7],62],
  routecheck:[[17.1,-8.3,3.6],[2,1,1.12],45],
  shop54seat:[[-24.37,31.55,-3.43],[-15.4,62,-1.13],48],
  front48:[[-1.25,41.5,-3.1],[0,62,1.9],66],
  ep4rescue:[[73.54,113.91,-3.41],[72.73,112.14,-3.79],50],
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
 story.shots.meet48[0]='会议室 · 观察窗与展厅';
 story.shots.meet48reverse[0]='会议室 · 投屏墙';
 story.shots.hall63[0]='科普馆 · 返回舱展台';
 const j10=story.walkRoutes.J10;
 const old=j10.findIndex(([x,y])=>x===45&&y===117);
 if(old>=0)j10.splice(old,j10.findIndex(([x,y])=>x===43&&y===76)-old,...story.walkRoutes.staff_green_shortcut.slice(1,-2).reverse());
 for(const k of Object.keys(story.walkRoutes))story.walkRoutes[k]=story.walkRoutes[k].map(relocated);
 const routes=story.walkRoutes;
 for(const [key,path] of Object.entries(routes)){
  const top=path.findIndex(p=>p[0]===11.02&&p[1]===76.5+stairShift&&p[2]>-1);
  if(top<0||path[top+1]?.[0]!==11.5)continue;
  path.splice(top+1,1,[11.23,77.76,-.86],[11.98,76.99,-.86],[12.41,75.78,-.86]);
  if(path[top+4]?.[1]===65.82)path.splice(top+4,1,[12.58,67.13,-.86],[11.57,65.25,-.86],[8.69,64.84,-.86]);
 }
 const onGround=xs=>xs.map(([x,y])=>[x,y,LAYOUT.grade]);
 const invite=[...onGround([[-7,33],[-4.84,39.31],[-3.52,43.08],[-3.41,45.76],[-4.18,47.18]]),WELCOME.pause];
 const enter=[WELCOME.pause,...onGround([[-5.42,49.46],[-3.25,52.93],[-.61,56.73],[0,58.64],[0,63]])];
 const desk=routes.hall_trial=onGround([[0,63],[1.34,63.92],[3.81,64.15],[6.48,64.08],[8.72,65.07],[9.51,66.56],[9.61,68.9]]);
 routes.trial_exit_return=[...desk.slice().reverse(),...onGround([[0,58.81],[-1.1,56.18],[-3.41,55.88],[-7.1,57.7]])];
 routes.trial66_clear_axis=[...onGround([[9.25,74.5]]),...desk.slice().reverse(),[0,55,-4.86]];
 routes.trial64_wall_approach=[desk.at(-1),[10.41,69.42,-4.86]];
 const leavePod=[[0,-.23,0],[0,.57,0],[0,1.34,0],[0,1.77,0],[0,2.55,0],[0,4.35,0]];
 routes.pod_threshold=leavePod;
 for(const id of ['hall_arrive','main_to_old_gallery'])routes[id]=[...leavePod,...routes[id].slice(3)];
 const platformToPlaza=[...leavePod,...routes.station_to_hall.slice(1,-6)];
 Object.assign(story.walkLabels,{pod_threshold:'下车 · 舱门、过桥板与站台门',hall_arrive:'EP003 舱内下车 · 广场 · 科普馆',main_to_old_gallery:'下车 · 穿过大厅到旧展厅'});
 const arrive=[...invite,...enter.slice(1),...desk.slice(1)];
 routes.plaza_trial_entry=invite;routes.trial_arrive=arrive;
 routes.trial_to_exit=[...arrive,...routes.trial_exit_return.slice(1)];
 const again=routes.J02.slice(-3);
 routes.J02=[...routes.trial_to_exit,...again];
 const j=story.journeys.J02;
 j.stops.splice(1,0,'invitation');
 j.segments=[invite,[...enter,...desk.slice(1)],routes.trial_exit_return,[routes.trial_exit_return.at(-1),...again]].map((points,i)=>({
  from:j.stops[i],to:j.stops[i+1],points,m:+points.slice(1).reduce((r,p,k)=>r+length3(minus(p,points[k])),0).toFixed(2)
 }));
 j.label='EP003 广场邀约 · 入馆试玩 · 室外回访 · 回大厅';
 Object.assign(story.walkLabels,{J02:j.label,trial_arrive:'EP003 树旁招募 · 跟随入馆 · 试玩桌',plaza_trial_entry:'EP003 下客广场 · 树旁邀约',trial_to_exit:'EP003 广场邀约 · 试玩 · 室外回访'});
 for(const key of ['shop_to_old','J08','J13'])for(const p of routes[key])if(p[0]===-7&&p[1]===38){p[0]=-9.23;p[1]=39.67}
 const summit=routes.meeting.findIndex(([x,y,z])=>x===11.02&&y===76.5+stairShift&&z> -1);
 if(summit<0)throw Error('Missing stair landing');
 const ascend=[[11.02,90.8,-4.86],...routes.meeting.slice(3,summit+1),[11.23,77.76,-.86],[11.98,76.99,-.86],[12.18,75.69,-.86],[12.29,74.58,-.86],[12.83,73.13,-.86],[12.83,66.46,-.86],[12,64.96,-.86],[10.49,64.31,-.86],[7.02,64.31,-.86],[5.61,65.13,-.86],[5.61,66.6,-.854],[5.61,68.48,-.848]];
 const launch=-1.84;
 const ring=Array.from({length:101},(_,i)=>ringPoint(launch+i*TAU/100));
 for(const [k,route] of Object.entries(story.homeRoutes))if(k.startsWith('entry_'))route.unshift([6.02,1.16,0]);
 const lobby=[[53,60.2,-4.86],[53,65,-4.845],[53,76,-4.845],[58.09,76,-4.838],[60.7,76,-4.838]];
 const roster=[...lobby,[60.7,77.975,-4.838],[60.7,78.82,-4.838]];
 const [x,y]=LAYOUT.lift,z=LAYOUT.ring;
 const stairs=[[53,59.8,-4.86],[53,65,-4.845],[53,73.62,-4.845],[x,73.62,-4.845],[x,75.91,-4.845],[x,y,LAYOUT.grade],[x,y,z],[x,73.58,z],[52.75,71.2,z],[52.75,65.23,z],ring[0]];
 const walks={
  enterFarm:['EP004 农场工作间 · 玻璃门 · 种植区',onGround([[52.45,111.4],[54.4,113.7],[56.1,115],[59.7,115],[64.1,115.4],[66.9,116.4],[67,118.2]])],
  leaveFarm:['EP004 种植区 · 工作间 · 员工出口',onGround([[62,115],[58,115],[56,115],[55.56,110],[56.05,107],[56.05,102]])],
  seedToBed:['EP004 控制台 · 种植区 · 观察幼苗',onGround([[69.27,106.85],[63.46,106.85],[57.3,106.85],[56,107.4],[56,115],[61,115],[66.9,116.4],[67,118.2]])],
  checkWater:['EP004 破口 · 阀门 · 通风架 · 抢救台',onGround([[65.42,117.2],[63.81,117.41],[61.34,117.78],[60.54,118.23],[60,116],[61,114.8],[66.87,114.49],[66.91,113.72],[69.96,113.88],[72.99,113.76]])],
  checkRepair:['EP004 接头复查 · 隔离观察',onGround([[65.56,117.83],[69.3,117.3],[74.89,117.23],[76,116.1667],[78.68,116.1667],[78.71,118.45]])],
  moonTest:['EP004 从月球基地前门到任务车',onGround([[-30.25,54.12],[-30.25,57.3],[-30.25,61.86],[-31.94,63.16],[-33.28,63.49]])],
  moonBlind:['EP004 从施工区到遮盖的低窗',onGround([[-30.25,58.5],[-30.25,62],[-30.28,65.65],[-31.68,67.6],[-32.85,68.44]])],
  stairsUp:['一层展厅 · 登上二层 · 进入会议室',ascend],
  stairsDown:['会议室 · 东侧展廊 · 下楼',ascend.slice().reverse()],
  stationGame:['EP003 接驳站 · 广场邀约 · 入馆试玩',[...platformToPlaza,...arrive]],
  gameEntry:['EP003 从接待桌穿过玻璃门到试玩桌',[...enter,...desk.slice(1)]],
  gameBack:['EP003 从试玩桌回望广场并出馆',[...enter,...desk.slice(1)].reverse()],
  officePass:['科研楼南门 · 办公室 · 排班室',roster],
  officeReturn:['从排班室走回南庭',roster.slice().reverse()],
  toDesk:['大厅 · 办公室 · 靠窗工位',[...lobby.slice(2),[71.5,76,-4.838],[71.5,74.98,-4.838]]],
  ringWalk:['科研楼 7F · 环廊一周',ring],
  toRing:['科研楼南门 · 大厅内乘梯 · 七层环廊',[...stairs,...ring.slice(1,8)]],
  fromRing:['七层环廊 · 楼内乘梯 · 科研办公室',[...stairs.slice(2).reverse(),...lobby.slice(2)]],
  hubAcross:['七层 · 由环廊穿过交流区至另一侧',[ring[0],[52.75,66.27,z],[53,72.42,z],[53,80.91,z],[53,87,z],ring[50]]],
  hubToLab:['七层 · 电梯厅到沿窗工作区',[[x,74,z],[52.75,72.5,z],[61.7,72.5,z],[66.5,74.7,z]]],
  meetingApproach:['二层楼梯厅 · 会议室入口',ascend.slice(summit-1)],
  meetingExhibit:['会议室 · 沿转角到对接机构展台',[[5.61,69,-.848],[5.61,65.79,-.86],[2.18,65.79,-.86],[-.22,66.1,-.86],[-.22,68.7,-.86]]],
  forecourt:['下车 · 广场 · 大厅 · 二层会议室',[...leavePod,...routes.station_to_hall.slice(1),...routes.meeting.slice(1)]],
  westCourt:['小卖部 · 西侧步道 · 月球基地',[[-21.5,28.5,-4.86],[-21,36,-4.86],[-24,41,-4.86],[-25,51,-4.86],[-30.25,54,-4.86],[-30.25,58.5,-4.86]]],
  eastCourt:['科研楼北门 · 温室操作廊',story.walkRoutes.staff_green_shortcut]
 };
 for(const [k,[label,points]] of Object.entries(walks)){
  story.walkRoutes[k]=points;story.walkLabels[k]=label;
  for(const [key,v] of Object.entries(story.phaseRouteKeys)){
   const required={enterFarm:'ep4_day',leaveFarm:'ep4_day',seedToBed:'ep4_day',checkWater:'ep4_leak',checkRepair:'ep4_repair',moonTest:'ep4_test',moonBlind:'ep4_day'};
   if(required[k]&&key!==required[k])continue;
   if(['stationGame','gameEntry','gameBack'].includes(k)&&key!=='early')continue;
   if(k==='eastCourt'&&!v.includes('staff_green_shortcut'))continue;
   if(k==='westCourt'&&!v.includes('small64_front_entry'))continue;
   v.unshift(k);
  }
 }
 return story;
}
function services(put){
 indoorCore(put);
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
