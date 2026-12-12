// Project a pointer into the exact camera used for the frame. Intersect scene triangles
// in local coordinates, including the pose of the shuttle, screen doors and lift.
function querySurface(engine,camera,x,y,aspect,cutZ=Infinity){
 const {eye,to,fov}=camera,[r,u,f]=axes(eye,to),s=Math.tan(fov*PI/360);
 const d=unit(plus(f,plus(times(r,s*x*aspect),times(u,s*y))));
 let far=Infinity,result;
 for(const o of engine.active){
  if([6,9].includes(o.mat.kind))continue;
  const C=minus(o.at,eye),span=dot(C,d);
  if(span+o.radius<0||span-o.radius>far||dot(C,C)-span*span>o.radius**2)continue;
  const [X,Y,Z]=minus(eye,o.delta),p=o.vertices,I=o.indices,[dx,dy,dz]=d;
  for(let i=0;i<I.length;i+=3){
   const a=8*I[i],b=8*I[i+1],c=8*I[i+2];
   const e=p[b]-p[a],g=p[b+1]-p[a+1],h=p[b+2]-p[a+2];
   const j=p[c]-p[a],k=p[c+1]-p[a+1],l=p[c+2]-p[a+2];
   const U=dy*l-dz*k,V=dz*j-dx*l,W=dx*k-dy*j,det=e*U+g*V+h*W;
   if(abs(det)<1e-10)continue;
   const A=X-p[a],B=Y-p[a+1],D=Z-p[a+2],alpha=(A*U+B*V+D*W)/det;
   if(alpha<0||alpha>1)continue;
   const m=B*h-D*g,n=D*e-A*h,t=A*g-B*e,beta=(dx*m+dy*n+dz*t)/det;
   if(beta<0||alpha+beta>1)continue;
   const depth=(m*j+n*k+t*l)/det;
   if(depth>.02&&depth<far&&eye[2]+depth*dz<=cutZ){
    far=depth;result={point:plus(eye,times(d,depth)),name:o.parts.find(([,at,count])=>i>=at&&i<at+count)[0]};
   }
  }
 }
 return result;
}
function projected(camera,point,w,h){
 const [r,u,f]=axes(camera.eye,camera.to),d=minus(point,camera.eye),z=dot(f,d);
 if(z<.02)return;
 const s=.5*h/(z*Math.tan(camera.fov*PI/360));
 return [w*.5+s*dot(r,d),h*.5-s*dot(u,d)];
}
