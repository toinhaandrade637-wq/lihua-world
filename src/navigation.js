function routePlayer(points,title){
 let dist=[0];
 for(let i=1;i<points.length;i++)dist.push(dist[i-1]+length3(minus(points[i],points[i-1])));
 const length=dist.at(-1);
 function at(d){
  if(d<=0)return points[0];
  if(d>=length)return points.at(-1);
  let i=1;while(d>dist[i])i++;
  return blend(points[i-1],points[i],(d-dist[i-1])/(dist[i]-dist[i-1]));
 }
 // Smooth heading and step height independently. Never smooth a corner through a wall.
 function step(u){
  const p=u*length,foot=at(p),eye=plus(foot,[0,0,1.62]);
  eye[2]+=(at(p-.19)[2]+at(p+.19)[2]-2*foot[2])*.24;
  const dir=minus(at(p+1.2),at(p-.43));
  let forward=unit(dir),lift=0;
  if(abs(foot[0]-46)<1.23&&abs(foot[1]-63.1)<1.23&&foot[2]>=LAYOUT.grade){
   lift=clamp(foot[2]-LAYOUT.grade,0,25.84);
   const a=PI*ease(lift/2.4);
   forward=[sin(a),cos(a),0];
  }else if(foot[2]>20)lift=25.84;
  if(length3(forward)<.01)forward=unit(minus(at(p+.35),at(p)));
  forward[2]=forward[2]*.57-.06;
  return {camera:{eye,to:plus(eye,times(forward,3)),fov:65},lift,foot};
 }
 return {type:'walk',title,step,points,length,duration:length/1.52};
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
 if(z>20&&z<24&&x>24&&x<82)return '科研楼 7F';
 if(y<16&&z>-.5)return '站台层';
 if(y<29&&z> -4.78)return '站台楼梯';
 if(y>60&&x<17&&x> -20&&z> -4.7)return z> -1.02?'大厅 2F':'大厅楼梯';
 if(x>44&&x<48&&y>61&&y<65&&z> -4.8)return '直达电梯';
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
 rect(-19.5,62,35.2,48,'航天大厅');rect(28,65,50,24,'科研楼');rect(-39.75,57,16.5,16,'月球基地',-48,0);
 rect(-40,88,20,22,'旧展厅',-29,0);rect(54,103,27,23.5,'温室');rect(18,92,17,20,'训练区',3,0);
 rect(-29,27,5.4,8,'小卖部',-53,6);rect(24,30,5,5,'邮局',43,6);rect(-18,-2,36,18,'站台');
 g.strokeStyle='#9cb5c9';g.beginPath();g.ellipse(X(53),Y(77),24*scale,18*scale,-.34,0,TAU);g.stroke();
 g.strokeStyle='#ffd07a';g.lineWidth=4;
 if(route){g.beginPath();for(const [x,y] of route)g.lineTo(X(x),Y(y));g.stroke()}
 const [x,y]=camera.eye,dir=minus(camera.to,camera.eye);
 const a=Math.atan2(-dir[1],dir[0]),px=clamp(X(x),12,w-12),py=clamp(Y(y),12,h-12);
 g.fillStyle='#76dafa4a';g.beginPath();g.moveTo(px,py);g.arc(px,py,54,a-.5,a+.5);g.fill();
 g.fillStyle='#80e0ff';g.beginPath();g.arc(px,py,7,0,TAU);g.fill();
 g.fillStyle='#becfd9';g.fillText('↑ N',44,46);g.fillRect(30,517,scale*20,3);g.fillText('20 m',62,505);
}
