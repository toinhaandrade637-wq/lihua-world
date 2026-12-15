// Match a stopped daylight route to its exact final camera in compatibility mode.
const arrivalStill={
 pod_threshold:'arrivePlatform',stairsUp:'arriveMeeting',meetingApproach:'arriveMeeting',
 stairsDown:'arriveHall',stationGame:'arriveTable',trial_arrive:'arriveTable',
 hall_trial:'arriveTable',gameEntry:'arriveTable',gameBack:'arriveHost'
};
function routePlayer(points,title,key='',startTime=POD.closed){
 let dist=[0];
 for(let i=1;i<points.length;i++)dist.push(dist[i-1]+length3(minus(points[i],points[i-1])));
 const length=dist.at(-1);
 // All distances still refer to the physical path. Reserve stationary time for
 // each set of doors and a separate eased interval for car travel.
 const j=points.findIndex((p,i)=>i>0&&abs(p[2]-points[i-1][2])>24&&hypot(p[0]-LAYOUT.lift[0],p[1]-LAYOUT.lift[1])<.03);
 const entry=j>0?dist[j-1]:Infinity,exit=j>0?dist[j]:Infinity;
 const wait=.86,travel=9.6,ride=travel+2*wait,speed=1.52;
 // A short stop at the invitation table before the host leads the way.
 // Camera targets change, never the checked line of travel.
 const trial=['hall_trial','stationGame','trial_arrive','plaza_trial_entry','gameEntry','gameBack','trial_to_exit','J02'].includes(key);
 const aboard=points[0][2]===0&&abs(points[0][0])<.39&&points[0][1]<.85&&points[0][1]>-.79;
 const hold=aboard?max(0,POD.ready-startTime)+.31:0;
 const invite=trial?points.indexOf(WELCOME.pause):-1;
 const table=trial?points.findIndex(([x,y])=>x===9.61&&y===68.9):-1;
 const dwell=invite>0&&key!=='gameBack'?2.2:0,contact=invite<0?Infinity:dist[invite]/speed;
 const duration=hold+(j>0?(length-exit+entry)/speed+ride:length/speed+dwell);
 function at(d){
  if(d<=0)return points[0];
  if(d>=length)return points.at(-1);
  let i=1;while(d>dist[i])i++;
  return blend(points[i-1],points[i],(d-dist[i-1])/(dist[i]-dist[i-1]));
 }
 // Smooth heading and step height independently. Never smooth a corner through a wall.
 function step(u){
  const clock=max(0,u*duration-hold);
  const elapsed=clock-clamp(clock-contact,0,dwell);
  const t=elapsed-entry/speed,inCar=t>=0&&t<=ride;
  const p=t<0?min(length,elapsed*speed):t>ride?exit+(t-ride)*speed:mix(entry,exit,ease((t-wait)/travel));
  const foot=at(p),eye=plus(foot,[0,0,1.62]),doors={};
  if(j<0||p<entry-.2||p>exit+.2)eye[2]+=(at(p-.19)[2]+at(p+.19)[2]-2*foot[2])*.24;
  const dir=minus(at(p+1.2),at(p-.43));
  let forward=unit(dir),lift=0;
  if(j>0&&p>entry-1.28&&p<exit+1.27){
   lift=abs(foot[2]-LAYOUT.grade)<.025?0:clamp(foot[2]-LAYOUT.grade,0,25.84);
   const a=PI*ease((t+.3)/2.22);
   forward=[sin(a),cos(a),0];
   if(inCar)doors[lift<13?'lift1':'lift7']=1-ease(min(t,ride-t)/wait);
  }else if(foot[2]>20)lift=25.84;
  if(length3(forward)<.01)forward=unit(minus(at(p+.35),at(p)));
  forward[2]=forward[2]*.57-.06;
  function focus(target,weight,turn=0){
   if(weight<=0)return;
   const d=unit(minus(target,eye));
   const a=Math.atan2(forward[1],forward[0]),b=Math.atan2(d[1],d[0]);
   let angle=Math.atan2(sin(b-a),cos(b-a));
   if(turn&&angle*turn< -PI/2)angle+=turn*TAU;
   const heading=a+weight*angle;
   const h=mix(forward[2],d[2],weight),r=sqrt(max(0,1-h*h));
   forward=[r*cos(heading),r*sin(heading),h];
  }
  if(trial){
   // Finish the turn while standing by the host. At a near-180-degree
   // reversal use one shoulder consistently, including when scrubbing back.
   const desk=atDesk(.03,.21,1.21);
   if(key==='gameBack')focus(desk,ease(1-(length-p)/3.72));
   else if(invite>=0){
    if(dwell&&clock<=contact+dwell)focus(desk,ease((clock-contact+3.2)/2.3));
    if(key!=='plaza_trial_entry'&&clock>=contact){
     const follow=dwell?ease((clock-contact-.68)/(dwell-.68)):ease(clock/1.4);
     focus([0,62,-2.6],follow*(1-ease((foot[1]-56)/4)),-1);
    }
   }
   if(table>=0){
    const turn=p>=dist[table]?1:-1;
    focus([12.21,68.87,-3.802],ease((4.6-abs(p-dist[table]))/3.95),turn);
   }
  }
  if(key==='enterFarm')focus([58,115,-3.13],1-ease((p-3)/2));
  const end={enterFarm:[67,119.95,-3.92],checkWater:[73,112.37,-3.59],checkRepair:[78.78,119.53,-3.68],seedToBed:[67,119.95,-3.92],
   moonBlind:[-34.12,69.59,-3.94],moonTest:[-32,65.2,-4.51]}[key];
  if(end)focus(end,ease(1-(length-p)/3.32));
  if(key==='meetingExhibit')focus([-3.25,68.15,.56],ease(1-(length-p)/3.8));
  if(key==='stairsUp'||key==='meetingApproach')focus([5.61,66.6,.51],ease((p-length+6.6)/3)*(1-ease((p-length+3.4)/1.32)));
  if(aboard)focus([0,2.92,.93],1-ease(p/2.68));
  // Turn toward the concourse stairs after clearing the bridge. Inside the
  // museum reveal the observation window and the direction back to the atrium.
  if(key==='pod_threshold')focus([-6.8,14.41,.96],ease((p-2.46)/2.1));
  if(key==='stairsUp'||key==='meetingApproach')focus([2.35,70.62,.27],ease(1-(length-p)/1.84));
  if(key==='stairsDown')focus([-2,86.75,-2.74],ease(1-(length-p)/3.14));
  const time=aboard?min(18,startTime+u*duration):18;
  return {camera:{eye,to:plus(eye,times(forward,3)),fov:65+13*ease(min(t+1.1,ride-t+1.1))+(aboard?9*(1-ease(p/2.68)):0)},lift,foot,doors,metres:p,time};
 }
 return {type:'walk',title,step,points,length,duration,hold,arrival:arrivalStill[key]};
}
function boardingStage(time){
 return time<POD.stop?'减速进站':time<POD.closed?'停稳':time<POD.gate?'侧门滑开':time<POD.bridge?'站台门开启':time<POD.ready?'过桥板伸出':'通道已打开';
}
function podPlayer(){
 return {type:'pod',duration:18,title:'接驳舱进站',step(u){
  const t=u*18,x=motion('pod',t)[0];
  // Three connected shots. The side door never changes sides across the cut.
  if(t<7.85)return {time:t,camera:{eye:[x*.41-8,-9.2+3*u,1.46+1.8*u],to:[x-.75,.15,1.38],fov:40+7*(1-t/8)}};
  const w=ease((t-7.85)/10.15);
  return {time:t,camera:{eye:blend([-5.55,8.5,1.74],[-.34,4.18,1.48],w),to:[-.1,.79,1.14],fov:45+11*w}};
 }};
}
function floorText([x,y,z]){
 if(abs(x-LAYOUT.lift[0])<1.21&&abs(y-LAYOUT.lift[1])<1.245&&z> -4.8&&z<20.96){
  let f=1;while(f<7&&z>=(floorZ(f)+floorZ(f+1))/2)f++;
  return '楼内电梯 · '+f+'F';
 }
 if(z>20&&z<24&&x>24&&x<82)return '科研楼 7F';
 if(y<16&&z>-.5)return '站台层';
 if(y<29&&z> -4.78)return '站台楼梯';
 if(y>60&&x<17&&x> -20&&z> -4.7)return z> -1.02?'科普馆 2F':'科普馆楼梯';
 return '地面 1F';
}
function drawPlan(canvas,camera,route){
 const g=canvas.getContext('2d'),w=canvas.width=700,h=canvas.height=560;
 const scale=3.15,X=x=>w*.5+(x-9)*scale,Y=y=>h-52-y*scale;
 g.fillStyle='#14202a';g.fillRect(0,0,w,h);
 g.lineWidth=1;g.strokeStyle='#ffffff0f';
 for(let i=-10;i<=16;i++){g.beginPath();g.moveTo(X(10*i),0);g.lineTo(X(10*i),h);g.moveTo(0,Y(10*i));g.lineTo(w,Y(10*i));g.stroke()}
 g.font='22px system-ui';g.textAlign='center';
 function rect(x,y,a,b,t,dx=0,dy=0){
  g.fillStyle='#334652';g.strokeStyle='#70848d';g.lineWidth=1.7;
  g.fillRect(X(x),Y(y),a*scale,-b*scale);g.strokeRect(X(x),Y(y),a*scale,-b*scale);
  g.fillStyle='#f6f2e7';g.fillText(t,X(x+a/2)+dx,Y(y+b/2)+8+dy);
 }
 rect(-19.5,62,35.2,48,'航天大厅');rect(28,65,50,24,'科研楼',0,-14);rect(-39.75,57,16.5,16,'月球基地',-48,0);
 rect(-40,88,20,22,'旧展厅',-29,0);rect(50,103,31,23.5,'火星农场');rect(18,92,17,20,'训练区',3,0);
 rect(-29,27,5.4,8,'小卖部',-53,6);rect(24,30,5,5,'邮局',43,6);rect(-18,-2,36,18,'站台');
 g.strokeStyle='#9cb5c9';g.beginPath();g.ellipse(X(53),Y(77),24*scale,18*scale,-.34,0,TAU);g.stroke();
 g.fillStyle='#f3c572';g.font='15px system-ui';
 g.fillRect(X(LAYOUT.lift[0])-4,Y(LAYOUT.lift[1])+6,8,8);
 g.fillText('电梯',X(LAYOUT.lift[0])+23,Y(LAYOUT.lift[1])+15);g.font='22px system-ui';
 g.lineWidth=3;g.strokeStyle='#83c4cf';g.beginPath();g.moveTo(0,Y(0));g.lineTo(w,Y(0));g.stroke();
 g.fillStyle='#f3c572';g.font='18px system-ui';
 for(const [x,y,t,dx,dy] of [[...WELCOME.desk.slice(0,2),'邀约',-31,-6],[12.33,69,'试玩',35,10],[78.7,119.6,'隔离',36,-12]]){
  if(t==='邀约'&&typeof phase!=='undefined'&&phase.startsWith('ep4_'))continue;
  g.beginPath();g.arc(X(x),Y(y),5,0,TAU);g.fill();g.fillText(t,X(x)+dx,Y(y)+dy);
 }
 g.strokeStyle='#ffd07a';g.lineWidth=4;
 if(route){g.beginPath();for(const [x,y] of route)g.lineTo(X(x),Y(y));g.stroke()}
 const [x,y]=camera.eye,dir=minus(camera.to,camera.eye);
 const a=Math.atan2(-dir[1],dir[0]),px=clamp(X(x),12,w-12),py=clamp(Y(y),12,h-12);
 g.fillStyle='#76dafa4a';g.beginPath();g.moveTo(px,py);g.arc(px,py,54,a-.5,a+.5);g.fill();
 g.fillStyle='#80e0ff';g.beginPath();g.arc(px,py,7,0,TAU);g.fill();
 g.fillStyle='#becfd9';g.fillText('↑ N',44,46);g.fillRect(30,517,scale*20,3);g.fillText('20 m',62,505);
}
