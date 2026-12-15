function leafMap(){
 // The atlas is painted from curved strokes, used only for compound leaf clusters.
 const canvas=document.createElement('canvas');canvas.width=canvas.height=256;
 const c=canvas.getContext('2d'),rand=rng(29);
 for(let j=0;j<14;j++){
  const a=j*2.4,r=47+rand()*56;
  const x=128+r*cos(a),y=128+r*sin(a);
  c.strokeStyle='#56634b';c.lineWidth=1.6;
  c.beginPath();c.moveTo(128,128);c.lineTo(x,y);c.stroke();
  for(let i=0;i<17;i++){
   let th=rand()*TAU,d=rand()*28,t=rand()*.47+.55;
   c.beginPath();c.fillStyle='rgb('+Math.floor(98+rand()*139)+','+Math.floor(85+rand()*165)+',120)';
   c.ellipse(mix(128,x,t)+cos(th)*d,mix(128,y,t)+sin(th)*d,4+rand()*5,1.75+rand()*2.25,a+th*.5,0,TAU);c.fill();
  }
 }
 return c.getImageData(0,0,256,256).data;
}
async function decodeMap(bytes){
 const image=await createImageBitmap(new Blob([bytes]),{colorSpaceConversion:'none'});
 const c=document.createElement('canvas');c.width=image.width;c.height=image.height;
 const ctx=c.getContext('2d');ctx.drawImage(image,0,0);image.close();
 const data=ctx.getImageData(0,0,c.width,c.height).data;return [c.width,c.height,data];
}
// Mill-scale pitting, two slopes of the relief and low-frequency wear share
// one periodic RGBA texture. Build it once and let the GPU filter each octave.
function finishMap(){
 const n=512,rand=rng(24571),pixels=new Uint8ClampedArray(n*n*4);
 const height=new Float32Array(n*n),stain=height.slice();
 for(let size=4;size<=n;size*=2){
  const values=Float32Array.from({length:size*size},()=>rand()-.5);
  const H=pow(size/n,.53),D=pow(4/size,.32);
  for(let y=0;y<n;y++){
   const v=y*size/n,j=v|0,fy=ease(v-j),a=j*size,b=(j+1)%size*size;
   for(let x=0;x<n;x++){
    const u=x*size/n,i=u|0,k=(i+1)%size,fx=ease(u-i);
    const noise=mix(mix(values[a+i],values[a+k],fx),mix(values[b+i],values[b+k],fx),fy);
    height[y*n+x]+=H*noise;stain[y*n+x]+=D*noise;
   }
  }
 }
 for(let y=0;y<n;y++)for(let x=0;x<n;x++){
  const i=y*n+x,u=height[i];
  pixels[i*4]=128+(u-height[y*n+(x+1)%n])*109;
  pixels[i*4+1]=128+(u-height[(i+n)%(n*n)])*109;
  pixels[i*4+2]=129+u*96-42*max(0,abs(u)-.32);
  pixels[i*4+3]=128+stain[i]*107;
 }
 return pixels;
}
// A room-local cone visibility cache. Voxelize the actual triangles on their
// dominant planes, then use a 3D summed-area table for three filter widths.
// The cache is independent of screen space, including occluders behind the eye.
function probeRegion(eye,room,tram){
 const [x,y,z]=eye;
 if(room)return [2,2,1.5,.114];
 if(abs(x-tram)<4.5&&abs(y)<2.4&&z>-.4&&z<2.6)return [0,0,1.06,.062,1];
 if(z>20&&z<25.4&&x>25&&x<81&&y>54&&y<100)return [53,77,22.7,.4];
 if(z>4)return;
 if(x>47&&x<84&&y>99&&y<130)return [65.6,114.5,-1.62,.246];
 if(x> -43&&x< -21&&y>54&&y<76)return [-31.5,65,-2.15,.158];
 if(x>47&&x<78&&y>65&&y<87)return [63.5,77,-2.45,.209];
 if(x>0&&x<11.8&&y>65.5&&y<77.6&&z> -1.15)return [6,71.6,.77,.108];
 if(x>5.8&&x<18&&y>57&&y<81&&z< -1)return [11.7,69,-2.38,.197];
 if(abs(x+25)<7&&abs(y-30)<7)return [-25,30,-2.45,.133];
 if(x> -16&&x<9&&y>58&&y<86)return [-4,72,.21,.247];
}
function bakeVisibility(meshes,region){
 const [cx,cy,cz,pitch,pod]=region,w=144,h=120,d=48,area=w*h;
 const vox=new Uint32Array(area*d),pixels=new Uint8ClampedArray(area*d*4);
 const origin=[cx-w*pitch*.5,cy-h*pitch*.5,cz-d*pitch*.5];
 const scale=1/pitch,limit=[w,h,d],stride=[1,w,area];
 const a=new Float64Array(3),b=a.slice(),c=a.slice();
 for(const o of meshes){
  if(pod?o.move!=='pod':o.move||o.group==='lift'||o.group==='track')continue;
  const k=o.mat.kind;
  if(k===1||k===3||k===4||k===6||k===7||k===9||k===10||k===14)continue;
  if(origin.some((x,i)=>o.center[i]+o.half[i]<x||o.center[i]-o.half[i]>x+pitch*limit[i]))continue;
  const v=o.vertices,I=o.indices;
  triangles:for(let t=0;t<I.length;t+=3){
   for(let j=0;j<3;j++){
    a[j]=(v[I[t]*8+j]-origin[j])*scale;
    b[j]=(v[I[t+1]*8+j]-origin[j])*scale;
    c[j]=(v[I[t+2]*8+j]-origin[j])*scale;
    if(max(a[j],b[j],c[j])<0||min(a[j],b[j],c[j])>=limit[j])continue triangles;
    b[j]-=a[j];c[j]-=a[j];
   }
   const X=abs(b[1]*c[2]-b[2]*c[1]),Y=abs(b[2]*c[0]-b[0]*c[2]),Z=abs(b[0]*c[1]-b[1]*c[0]);
   const r=X>max(Y,Z)?0:Y>Z?1:2,p=(r+1)%3,q=(r+2)%3;
   const det=b[p]*c[q]-b[q]*c[p];
   if(abs(det)<.22){
    const x=Math.floor(a[0]+(b[0]+c[0])/3),y=Math.floor(a[1]+(b[1]+c[1])/3),z=Math.floor(a[2]+(b[2]+c[2])/3);
    if(x>=0&&x<w&&y>=0&&y<h&&z>=0&&z<d)vox[x+y*w+z*area]=1;
    continue;
   }
   const x0=max(0,Math.floor(a[p]+min(0,b[p],c[p]))),x1=min(limit[p],a[p]+max(0,b[p],c[p]));
   const y0=max(0,Math.floor(a[q]+min(0,b[q],c[q]))),y1=min(limit[q],a[q]+max(0,b[q],c[q]));
   for(let y=y0;y<y1;y++)for(let x=x0;x<x1;x++){
    const u=((x+.5-a[p])*c[q]-(y+.5-a[q])*c[p])/det,s=((y+.5-a[q])*b[p]-(x+.5-a[p])*b[q])/det;
    if(u<-.01||s<-.01||u+s>1.01)continue;
    const z=Math.floor(a[r]+u*b[r]+s*c[r]);
    if(z>=0&&z<limit[r])vox[x*stride[p]+y*stride[q]+z*stride[r]]=1;
   }
  }
 }
 for(let i=0;i<vox.length;i++)if(i%w)vox[i]+=vox[i-1];
 for(let i=w;i<vox.length;i++)if(i%area>=w)vox[i]+=vox[i-w];
 for(let i=area;i<vox.length;i++)vox[i]+=vox[i-area];
 for(let k=0;k<3;k++){
  const r=[1,3,7][k],gain=255/((2*r+1)**2);
  for(let z=0;z<d;z++){
   const back=max(z-r-1,0)*area,front=min(z+r,d-1)*area;
   for(let y=0;y<h;y++){
    const lo=max(y-r-1,0)*w,hi=min(y+r,h-1)*w;
    let j=4*((z%8)*w+(y+h*(z>>3))*8*w)+k;
    for(let x=0;x<w;x++,j+=4){
     const l=max(0,x-r-1),u=min(w-1,x+r);
     const near=vox[front+hi+u]-vox[front+hi+l]-vox[front+lo+u]+vox[front+lo+l];
     const far=vox[back+hi+u]-vox[back+hi+l]-vox[back+lo+u]+vox[back+lo+l];
     pixels[j]=(near-far)*gain;
    }
   }
  }
 }
 return [origin,pixels];
}
class Engine{
 constructor(gl){
  this.gl=gl;
  const ext=gl.getExtension?.('EXT_texture_filter_anisotropic');
  this.anisotropy=ext&&[ext.TEXTURE_MAX_ANISOTROPY_EXT,min(4,gl.getParameter(ext.MAX_TEXTURE_MAX_ANISOTROPY_EXT))];
  const program=(vs,fs)=>{
   const out=gl.createProgram(),loc={};
   for(let [type,src] of [[gl.VERTEX_SHADER,vs],[gl.FRAGMENT_SHADER,fs]]){
    let s=gl.createShader(type);gl.shaderSource(s,src);gl.compileShader(s);
    if(!gl.getShaderParameter(s,gl.COMPILE_STATUS))throw Error(gl.getShaderInfoLog(s));
    gl.attachShader(out,s);gl.deleteShader(s);
   }
   gl.linkProgram(out);
   if(!gl.getProgramParameter(out,gl.LINK_STATUS))throw Error(gl.getProgramInfoLog(out));
   return {id:out,u:k=>k in loc?loc[k]:(loc[k]=gl.getUniformLocation(out,k))};
  };
  this.prog=program(vert,surfaceFrag);this.depth=program(vert,shadowFrag);
  this.sky=program(quadVert,skyFrag);this.finish=program(quadVert,finishFrag);
  this.blank=this.texture(1,1,new Uint8Array([255,255,255,255]));
  const buf=new Uint8Array(256*256*4),r=rng(678);
  for(let i=0;i<buf.length;i+=4){buf[i]=r()*256;buf[i+3]=255}
  this.clouds=this.texture(256,256,buf);this.leaves=this.texture(256,256,leafMap());
  this.finishMap=this.texture(512,512,finishMap());this.probes=new Map();
  this.meshes=[];this.maps=[];this.shadowKey='';
  gl.blendFunc(gl.SRC_ALPHA,gl.ONE_MINUS_SRC_ALPHA);
  gl.depthFunc(gl.LEQUAL);
 }
 texture(w,h,data,printed=false){
  const g=this.gl,t=g.createTexture();
  g.bindTexture(g.TEXTURE_2D,t);g.texImage2D(g.TEXTURE_2D,0,g.RGBA,w,h,0,g.RGBA,g.UNSIGNED_BYTE,data);
  g.texParameteri(g.TEXTURE_2D,g.TEXTURE_MAG_FILTER,g.LINEAR);
  g.texParameteri(g.TEXTURE_2D,g.TEXTURE_MIN_FILTER,g.LINEAR_MIPMAP_LINEAR);
  if(printed&&this.anisotropy)g.texParameterf(g.TEXTURE_2D,...this.anisotropy);
  g.generateMipmap(g.TEXTURE_2D);return t;
 }
 target(key,w,h,shadow=false){
  const g=this.gl,old=this[key];if(old&&old.w===w&&old.h===h)return old;
  if(old){g.deleteFramebuffer(old.f);g.deleteTexture(old.d);if(old.c)g.deleteTexture(old.c)}
  const f=g.createFramebuffer();g.bindFramebuffer(g.FRAMEBUFFER,f);
  const attach=depth=>{
   let t=g.createTexture();g.bindTexture(g.TEXTURE_2D,t);
   g.texImage2D(g.TEXTURE_2D,0,depth?g.DEPTH_COMPONENT24:g.RGBA8,w,h,0,depth?g.DEPTH_COMPONENT:g.RGBA,depth?g.UNSIGNED_INT:g.UNSIGNED_BYTE,null);
   for(let mode of [g.TEXTURE_MIN_FILTER,g.TEXTURE_MAG_FILTER])g.texParameteri(g.TEXTURE_2D,mode,depth&&!shadow?g.NEAREST:g.LINEAR);
   for(let wrap of [g.TEXTURE_WRAP_S,g.TEXTURE_WRAP_T])g.texParameteri(g.TEXTURE_2D,wrap,g.CLAMP_TO_EDGE);
   if(shadow){
    g.texParameteri(g.TEXTURE_2D,g.TEXTURE_COMPARE_MODE,g.COMPARE_REF_TO_TEXTURE);
    g.texParameteri(g.TEXTURE_2D,g.TEXTURE_COMPARE_FUNC,g.LEQUAL);
   }
   g.framebufferTexture2D(g.FRAMEBUFFER,depth?g.DEPTH_ATTACHMENT:g.COLOR_ATTACHMENT0,g.TEXTURE_2D,t,0);
   return t;
  };
  const d=attach(true),c=shadow?null:attach(false);
  if(shadow){g.drawBuffers([g.NONE]);g.readBuffer(g.NONE)}
  if(g.checkFramebufferStatus(g.FRAMEBUFFER)!==g.FRAMEBUFFER_COMPLETE)throw Error('显卡不支持此缓冲区尺寸');
  g.bindFramebuffer(g.FRAMEBUFFER,null);
  return this[key]={f,d,c,w,h};
 }
 async setScene(scene,key,additional=[]){
  const g=this.gl;
  if(!scene.keys.includes(key))throw Error('场景不存在 '+key);
  if(this.source!==scene){
   const nextMaps=[];
   for(const image of scene.maps)nextMaps.push(this.texture(...await decodeMap(image),true));
   for(const t of this.maps)g.deleteTexture(t);
   this.maps=nextMaps;this.source=scene;
  }
  this.key=key;this.room=key.startsWith('home')?1:key.startsWith('child')?2:0;
  if(this.lib?.scene!==scene||this.lib.extras!==additional){
   for(const part of this.lib?.groups.values()||[])for(const m of part.meshes||[]){
    g.deleteVertexArray(m.va);g.deleteBuffer(m.vb);g.deleteBuffer(m.ib);
   }
   for(const tx of this.bitmaps?.values()||[])g.deleteTexture(tx);
   for(const probe of this.probes.values())g.deleteTexture(probe.texture);
   this.probes.clear();this.baseKey='';this.bitmaps=new Map();this.lib=new StageLibrary(scene,additional);
  }
  const stage=this.lib.get(key,part=>{
   for(const m of part.meshes){
    const map=m.mat.bitmap;
    if(map){
     if(!this.bitmaps.has(map))this.bitmaps.set(map,this.texture(...map,true));
     m.custom=this.bitmaps.get(map);
    }
    m.va=g.createVertexArray();g.bindVertexArray(m.va);
    m.vb=g.createBuffer();g.bindBuffer(g.ARRAY_BUFFER,m.vb);
    g.bufferData(g.ARRAY_BUFFER,m.vertices,g.STATIC_DRAW);
    m.ib=g.createBuffer();g.bindBuffer(g.ELEMENT_ARRAY_BUFFER,m.ib);
    g.bufferData(g.ELEMENT_ARRAY_BUFFER,m.indices,g.STATIC_DRAW);
    for(const [k,count,offset] of [[0,3,0],[1,3,12],[2,2,24]]){
     g.enableVertexAttribArray(k);g.vertexAttribPointer(k,count,g.FLOAT,false,32,offset);
    }
   }
   g.bindVertexArray(null);
  });
  if(this.meshes!==stage.meshes)this.shadowKey='';
  this.stats=stage.stats;this.meshes=stage.meshes;
 }
 draw(camera,w,h,state={},dest=null){
  const g=this.gl,{eye,to,fov}=camera,{light=0,time=18,quality=1,hide=[],cut=false,solo=false,seats=false}=state;
  const night=light>=2?1:0,wet=light===3&&!this.room?1:0,cutZ=state.cutZ??1000,warm=light===1?1:0,home=this.room;
  const lab=!home&&eye[2]<5&&eye[0]>=47&&eye[0]<84&&eye[1]>99&&eye[1]<130;
  const moon=!home&&eye[2]<4&&eye[0]>-42&&eye[0]<-21&&eye[1]>54&&eye[1]<76;
  const museum=!home&&eye[2]<3&&eye[2]>-5&&eye[0]>-19.6&&eye[0]<16.5&&eye[1]>56&&eye[1]<94;
  const floorPass=(lab||moon||museum)&&quality>0&&!cut;
  const level=floorPass?(museum?(eye[2]>-.65?-.86:-4.86):moon?-4.86:-4.848):wet?-4.86:-4.71;
  const keySun=k=>k.endsWith("classroom")?[-1,.23,.44]:[-.38,1,.36];
  const sun=unit(home?(keySun(this.key)):light===0?[-1,-.418,.485]:light===1?[-1,.41,.32]:[.28,-.34,.8]);
  const n=home?.024:clamp(length3(minus(to,eye))*.0012,.032,.37),far=home?620:1420;
  const sm=quality===2?3072:quality===1?2048:1024;
  const frame=this.target('film',w,h);
  const mir=this.target('mirror',max(2,w>>1),max(2,h>>1));
  const wide=this.target('wide',sm,sm,true),near=this.target('near',sm,sm,true);
  const matrix=projection(fov,w/h,n,far),vp=matmul(matrix,view(eye,to));
  const flip=p=>[p[0],p[1],level*2-p[2]],mirrorEye=flip(eye),mirrorTo=flip(to);
  const mvp=matmul(matrix,view(mirrorEye,mirrorTo));
  const focal=.5*h/Math.tan(PI*fov/360);
  const focus=home?[2,3,1]:plus(eye,times(unit(minus(to,eye)),min(55,length3(minus(eye,to))*.69)));
  const nearR=home?9:clamp(length3(minus(eye,to))*.74+6,13,109);
  const wideR=home?50:254;
  const snap=focus.map(x=>Math.round(x/(nearR*.19))*nearR*.19);
  const sunMatrix=(c,r)=>matmul([1/r,0,0,0,0,1/r,0,0,0,0,-1/450,0,0,0,-1,1],view(plus(c,times(sun,450)),c));
  const wideVP=sunMatrix(home?[0,0,0]:[0,52,12],wideR),nearVP=sunMatrix(snap,nearR);
  // Plane of the first greenhouse bulkhead. Mirror the camera, never the
  // projected picture, so the reflection has the right parallax on a walk.
  const pane=58,side=eye[0]>pane?1:-1;
  const windowPass=lab&&quality>0&&!hide.includes('glass')&&!cut&&!solo&&!seats&&
   abs(eye[0]-pane)>.07&&intersectsView(planes(vp),{at:[pane,115,-2.4],half:[.22,7,2.46]});
  const reverse=p=>[2*pane-p[0],p[1],p[2]];
  const glassView=windowPass?matmul(matrix,view(reverse(eye),reverse(to))):vp;
  const glazed=windowPass?this.target('glazing',max(2,w>>1),max(2,h>>1)):null;
  const used=this.meshes.filter(o=>!hide.includes(o.group)&&!(cut&&o.roof)&&!(hide.includes('glass')&&o.mat.kind===1)&&(!solo||o.group==='pod')&&(!seats||o.seat));
  for(const o of used){
   o.delta=pose(o,state,eye);o.at=plus(o.center,o.delta);o.distance=length3(minus(o.at,eye));
  }
  this.active=used;
  let draws=0,probe;
  const tram=motion('pod',time)[0];
  const region=!hide.length&&!cut&&!solo&&!seats&&cutZ===1000&&probeRegion(eye,home,tram);
  if(region){
   const key=(region[4]?'cab':this.key)+'/'+region.join('/');
   probe=this.probes.get(key);
   if(!probe&&quality){
    const [origin,volume]=bakeVisibility(used,region);
    probe={origin,texture:this.texture(1152,720,volume)};
    if(this.probes.size>=4){
     const id=this.probes.keys().next().value;
     g.deleteTexture(this.probes.get(id).texture);this.probes.delete(id);
    }
    this.probes.set(key,probe);
   }
  }
  const bind=(p,name,idx,t)=>{
   g.activeTexture(g.TEXTURE0+idx);g.bindTexture(g.TEXTURE_2D,t);g.uniform1i(p.u(name),idx);
  };
  const setup=(tar,p)=>{
   g.bindFramebuffer(g.FRAMEBUFFER,tar.f);
   g.viewport(0,0,tar.w,tar.h);
   g.useProgram(p.id);g.disable(g.BLEND);g.enable(g.DEPTH_TEST);g.depthMask(true);
   g.clear(g.DEPTH_BUFFER_BIT|(tar.c?g.COLOR_BUFFER_BIT:0));
  };
  const visible=(m,shadow=false,mirror=false)=>{
   let pl=planes(m);
   return used.filter(o=>{
    const z=o.mat.kind;
    if((shadow||mirror)&&(z===1||z===3||z===9&&shadow))return false;
    if(o.limit&&o.distance>o.limit)return false;
    if(!shadow&&o.distance>30&&o.radius*focal/o.distance<(quality?.87:1.48))return false;
    if(mirror&&(o.at[2]+o.radius<level+.03||o.radius<(floorPass?.135:wet?.37:1.2)&&z!==4))return false;
    if(mirror&&floorPass&&o.distance-o.radius>62)return false;
    return intersectsView(pl,o);
   });
  };
  // Uniforms belong to a program, while unit zero belongs to the draw.
  // A depth pass does not disturb the surface pigment and material state.
  // Reinitialize per frame because film composition also binds unit zero.
  let material,albedo,carriage;
  const drawMesh=(o,p,isShadow)=>{
   const m=o.mat,d=o.delta,k=isShadow?(m.kind===6?6:0):m.kind;
   if(!p.shift||p.shift[0]!==d[0]||p.shift[1]!==d[1]||p.shift[2]!==d[2]){
    g.uniform3f(p.u('move'),...d);p.shift=d;
   }
   if(p.lastKind!==k){g.uniform1f(p.u('kind'),k);p.lastKind=k}
   if(!isShadow){
    const car=o.group==='pod',map=o.custom||this.maps[m.tex]||this.blank;
    if(m!==material){
     material=m;
     g.uniform4f(p.u('pigment'),...m.col);
     g.uniform1f(p.u('rough'),m.rough);g.uniform1f(p.u('metal'),m.metal);
    }
    if(car!==carriage){
     carriage=car;g.uniform1f(p.u('carriage'),car?1:0);
    }
    if(map!==albedo){albedo=map;bind(p,'tex',0,map)}
   }
   g.bindVertexArray(o.va);g.drawElements(g.TRIANGLES,o.indices.length,g.UNSIGNED_INT,0);draws++;
  };
  const shadowMap=(tar,m,selection=null,background=null)=>{
   const p=this.depth;setup(tar,p);g.uniformMatrix4fv(p.u('VP'),false,m);
   g.uniform1f(p.u('cutZ'),cutZ);bind(p,'leaves',2,this.leaves);
   if(background){
    g.bindFramebuffer(g.READ_FRAMEBUFFER,background.f);
    g.blitFramebuffer(0,0,sm,sm,0,0,sm,sm,g.DEPTH_BUFFER_BIT,g.NEAREST);
    g.bindFramebuffer(g.FRAMEBUFFER,tar.f);
   }
   g.enable(g.POLYGON_OFFSET_FILL);g.polygonOffset(1.25,1.7);
   for(const o of selection||visible(m,true))drawMesh(o,p,true);
   g.disable(g.POLYGON_OFFSET_FILL);
  };
  const cache=[light,cutZ,quality?time:Math.floor(time/3),quality?state.lift:0,sm,hide.join(','),cut,solo,seats].join('.');
  if(cache!==this.shadowKey){
   // Keep one immutable campus depth layer at normal quality. Reuse it for
   // different prop states and requests at the same sun position. Dynamic
   // gates, limited-distance meshes and the lift never enter this layer.
   if(!home&&quality===1&&!cut&&!solo&&!seats&&cutZ===1000&&!hide.length){
    const baseKey=sun.join('/')+'/'+sm;
    const layer=this.target('baseSun',sm,sm,true);
    const list=visible(wideVP,true);
    if(this.baseKey!==baseKey){
     shadowMap(layer,wideVP,list.filter(o=>o.fixed));
     this.baseKey=baseKey;
    }
    shadowMap(wide,wideVP,list.filter(o=>!o.fixed),layer);
   }else shadowMap(wide,wideVP);
   this.localKey=null;this.shadowKey=cache;
  }
  const closeKey=snap.join('/')+':'+nearR+':'+doorList(this.key).map(p=>Math.round(doorFraction(p,state,eye)*16)).join('/');
  if(this.localKey!==closeKey){shadowMap(near,nearVP);this.localKey=closeKey}
  const colors=(p,eyePos)=>{
   g.uniform3f(p.u('sun'),...sun);g.uniform3f(p.u('eye'),...eyePos);
   g.uniform1f(p.u('night'),night);g.uniform1f(p.u('warm'),warm);
   g.uniform1f(p.u('room'),home);bind(p,'clouds',1,this.clouds);
  };
  const pass=(tar,viewProjection,e,t,reflecting)=>{
   const sky=this.sky;
   setup(tar,sky);g.bindVertexArray(null);colors(sky,e);
   const [a,b,c]=axes(e,t);
   g.uniform3f(sky.u('rightV'),...times(a,w*.5/focal));g.uniform3f(sky.u('upV'),...times(b,h*.5/focal));
   g.uniform3f(sky.u('frontV'),...c);g.drawArrays(g.TRIANGLES,0,3);
   const p=this.prog;g.useProgram(p.id);colors(p,e);
   for(const [k,m] of [['VP',viewProjection],['localSun',nearVP],['wideSun',wideVP],['mirrorVP',mvp]])g.uniformMatrix4fv(p.u(k),false,m);
   g.uniform1f(p.u('cutZ'),cutZ);g.uniform1f(p.u('wet'),wet);g.uniform1f(p.u('reception'),this.key.startsWith('ep4_')?0:1);g.uniform1f(p.u('tram'),motion('pod',time)[0]);
   g.uniform1f(p.u('passClip'),Number(reflecting));
   g.uniform1f(p.u('paneSide'),windowPass?side:0);
   g.uniformMatrix4fv(p.u('glassVP'),false,glassView);
   bind(p,'paneMap',8,windowPass&&!reflecting?glazed.c:this.blank);
   g.uniform1f(p.u('mirrorLevel'),level);
   g.uniform1f(p.u('polished'),floorPass?1:0);
   g.uniform1f(p.u('detail'),quality);g.uniform1f(p.u('nearScale'),nearR*2/sm);g.uniform1f(p.u('localSize'),sm);g.uniform1f(p.u('wideSize'),2*wideR/sm);
   bind(p,'leaves',2,this.leaves);bind(p,'localDepth',3,near.d);bind(p,'wideDepth',4,wide.d);
   bind(p,'reflection',5,reflecting?this.blank:mir.c);
   bind(p,'finishMap',6,this.finishMap);bind(p,'visibility',7,probe?.texture||this.blank);
   g.uniform1f(p.u('fieldScale'),probe?1/region[3]:0);
   g.uniform3f(p.u('fieldMin'),...(probe?plus(probe.origin,region[4]?[tram,0,0]:ZERO):ZERO));
   let sorted=visible(viewProjection,false,reflecting);
   if(reflecting===2)sorted=sorted.filter(o=>(o.at[0]-pane)*side+o.half[0]>.055);
   sorted.sort((a,b)=>a.distance-b.distance);
   // Fill depth from broad room surfaces first, with the same projection as the
   // color pass. Omit leaf cards and all surfaces that use alpha test or blending.
   if(!reflecting&&!cut&&!home){
    const pre=this.depth;
    g.useProgram(pre.id);g.uniformMatrix4fv(pre.u('VP'),false,viewProjection);
    g.uniform1f(pre.u('cutZ'),cutZ);g.colorMask(false,false,false,false);
    for(const o of sorted){
     const k=o.mat.kind;
     if(o.radius>1.1&&o.distance<75+o.radius&&k!==1&&k!==10&&k!==6&&k!==7&&o.indices.length<30000)drawMesh(o,pre,true);
    }
    g.colorMask(true,true,true,true);g.useProgram(p.id);
   }
   for(const o of sorted)if(o.mat.kind!==1)drawMesh(o,p,false);
   g.enable(g.BLEND);g.depthMask(false);
   for(const o of sorted.reverse())if(o.mat.kind===1)drawMesh(o,p,false);
   g.disable(g.BLEND);g.depthMask(true);g.bindVertexArray(null);
  };
  const frustum=planes(vp);
  const seePool=used.some(o=>o.mat.kind===3&&intersectsView(frustum,o));
  if(!home&&!solo&&!seats&&(wet||floorPass||seePool&&(quality>0||eye[2]>6))){
   pass(mir,mvp,mirrorEye,mirrorTo,true);
  }
  if(windowPass)pass(glazed,glassView,reverse(eye),reverse(to),2);
  pass(frame,vp,eye,to,false);
  const p=this.finish;
  g.bindFramebuffer(g.FRAMEBUFFER,dest);g.viewport(0,0,w,h);g.disable(g.DEPTH_TEST);g.useProgram(p.id);
  bind(p,'imageTex',0,frame.c);
  g.texParameteri(g.TEXTURE_2D,g.TEXTURE_MIN_FILTER,g.LINEAR_MIPMAP_LINEAR);g.generateMipmap(g.TEXTURE_2D);
  bind(p,'depthTex',1,frame.d);
  g.uniform2f(p.u('px'),1/w,1/h);g.uniform2f(p.u('clipZ'),n,far);
  g.uniform1f(p.u('focal'),focal);g.uniform1f(p.u('night'),night);
  g.uniform1f(p.u('quality'),quality);g.uniform1f(p.u('bloom'),quality?(night?1.5:.69):0);
  g.drawArrays(g.TRIANGLES,0,3);
  this.draws=draws;
 }
}
