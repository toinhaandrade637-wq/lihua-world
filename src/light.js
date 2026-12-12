// WebGL 2 / GLSL ES 3.0. Linear lighting, two sun cascades, a planar reflection and film response.
const vert=`#version 300 es
layout(location=0) in vec3 position;
layout(location=1) in vec3 normal;
layout(location=2) in vec2 coord;
uniform mat4 VP;
uniform vec3 move;
out vec3 W,N;
out vec2 uv;
void main(){
 W=position+move;N=normal;uv=coord;
 gl_Position=VP*vec4(W,1.);
}`;
const quadVert=`#version 300 es
out vec2 st;
void main(){
 st=vec2((gl_VertexID<<1)&2,gl_VertexID&2);gl_Position=vec4(st*2.-1.,1.,1.);
}`;
const globals=`precision highp float;
precision highp sampler2D;
precision highp sampler2DShadow;
uniform vec3 eye,sun;
uniform float night,warm,room;
uniform sampler2D clouds;
out vec4 frag;
float sat(float a){return clamp(a,0.,1.);}
float hash(vec2 p){vec3 p3=fract(p.xyx*.1031);p3+=dot(p3,p3.yzx+33.33);return fract((p3.x+p3.y)*p3.z);}
float noise(vec2 p){return textureLod(clouds,p/256.,0.).r;}
float vapor(vec2 p){
 float sum=.0,amp=.57;
 for(int i=0;i<5;i++){sum+=amp*noise(p);p=mat2(1.7,-1.25,1.25,1.7)*p+4.5;amp*=.49;}
 return sum;
}
vec3 airlight(vec3 d){
 float g=pow(sat(dot(d,sun)),6.);
 vec3 tint=mix(vec3(.69,.854,.99),vec3(1.,.704,.478),warm);
 return mix(tint+vec3(.52,.32,.19)*g,vec3(.128,.195,.365)+vec3(.14,.077,.048)*g,night);
}
vec3 sky(vec3 d,bool weather){
 float hz=sat(d.z),glare=sat(dot(d,sun)),c=pow(hz,.62);
 vec3 h=airlight(d);
 vec3 top=mix(mix(vec3(.018,.151,.406),vec3(.072,.18,.37),warm),vec3(.006,.02,.085),night);
 vec3 clr=mix(h,top,smoothstep(.0,.84,c));
 if(weather&&hz>.008){
  vec2 p=vec2(2.8,3.2)*d.xy/(hz+.085)+vec2(51.,31.);
  float f=vapor(p),b=vapor(p+.09*sun.xy);
  float den=smoothstep(.49,.70,f)*smoothstep(.018,.155,hz)*.87;
  vec3 body=mix(vec3(1.,1.,1.),vec3(1.24,.75,.49),warm);
  body*=.77+.45*f+clamp((f-b)*4.,-.26,.54);
  clr=mix(clr,body*mix(1.,.082,night),den);
  if(night>.45){
   vec2 s=d.xy/(hz+.07)*173.;
   float star=step(.997,hash(floor(s)))*(1.-smoothstep(.0,.18,length(fract(s)-.5)));
   clr+=star*night*smoothstep(.075,.32,hz);
  }
 }
 vec3 glow=mix(vec3(1.,.82,.56),vec3(1.,.48,.19),warm);
 clr+=glow*(pow(glare,22.)*.43+pow(glare,210.)*1.23+pow(glare,1600.)*3.+10.*smoothstep(.99986,.99996,glare))*(1.-night);
 return clr;
}
// Extended photographic shoulder. Leave headroom in the encoded buffer for the finish pass.
vec3 encode(vec3 c){
 c=max(c,vec3(0.));
 return sqrt(c/(c+vec3(.82)));
}
`;
const skyFrag=`#version 300 es
${globals}
in vec2 st;
uniform vec3 rightV,upV,frontV;
void main(){frag=vec4(encode(sky(normalize(frontV+rightV*(2.*st.x-1.)+upV*(2.*st.y-1.)),true)),1.);}`;
const shadowFrag=`#version 300 es
precision highp float;
precision highp sampler2D;
uniform sampler2D leaves;
uniform float kind,cutZ;
in vec3 W;
in vec2 uv;
void main(){if(W.z>cutZ)discard;if(kind==6.&&texture(leaves,uv).a<.245)discard;}`;
const surfaceFrag=`#version 300 es
${globals}
in vec3 W,N;
in vec2 uv;
uniform mat4 VP,localSun,wideSun,mirrorVP;
uniform sampler2D tex,leaves,reflection;
uniform sampler2DShadow localDepth,wideDepth;
uniform vec4 pigment;
uniform float rough,metal,kind,passClip,localSize,wideSize,nearScale,detail,cutZ,wet,tram;
float pcf(highp sampler2DShadow sh,vec3 p,float stepSize){
 vec2 d=vec2(.77,.32)*stepSize;
 return .25*(texture(sh,vec3(p.xy+d,p.z))+texture(sh,vec3(p.xy-d,p.z))+texture(sh,vec3(p.xy+vec2(-d.y,d.x),p.z))+texture(sh,vec3(p.xy+vec2(d.y,-d.x),p.z)));
}
float lightAt(vec3 n,float incidence){
 float slope=1.-abs(incidence);
 vec3 bias=n*(.3+1.2*slope)+sun*(.15+.52*slope);
 vec3 a=(localSun*vec4(W+bias*nearScale,1.)).xyz*.5+.5;
 vec3 b=(wideSun*vec4(W+bias*wideSize,1.)).xyz*.5+.5;
 float m=max(abs(a.x-.5),abs(a.y-.5)),v=1.;
 if(m>.445&&max(abs(b.x-.5),abs(b.y-.5))<.497)v=pcf(wideDepth,b,1./localSize);
 if(m<.488)v=mix(pcf(localDepth,a,1./localSize),v,smoothstep(.445,.488,m));
 return v;
}
float gridline(vec2 p,float scale){
 vec2 width=max(fwidth(p),vec2(.00001));
 vec2 l=abs(fract(p+.5)-.5)/width;
 return (1.-smoothstep(.02,scale,min(l.x,l.y)))*(1.-smoothstep(.12,.46,max(width.x,width.y)));
}
float pool(vec3 q,vec3 c,vec3 radii){
 vec3 delta=(q-c)/radii;
 return exp(-dot(delta,delta));
}
void main(){
 if(W.z>cutZ||(passClip>0.&&W.z<(wet>.5?-4.78:-7.2)))discard;
 vec3 toEye=eye-W; float depth=length(toEye);vec3 v=toEye/max(depth,.0001);
 vec3 flatN=normalize(cross(dFdx(W),dFdy(W)));
 vec3 n=normalize(N+vec3(1.e-8));
 if(dot(n,v)<0.)n=-n;
 if(dot(flatN,v)<0.)flatN=-flatN;
 // Flat architectural panels retain hard corners, curved glass and upholstery retain their smooth normals.
 float difference=abs(dot(flatN,n));
 if(kind!=6.&&kind!=7.)n=normalize(mix(flatN,n,smoothstep(.87,.996,difference)));
 vec4 sampleC=texture(tex,uv);
 vec3 base=pow(max(vec3(.003),pigment.rgb*sampleC.rgb),vec3(2.15));
 float opacity=pigment.a*sampleC.a;
 float occ=1.,raw=0.;
 if(kind==6.){
  vec4 leaf=texture(leaves,uv);
  if(leaf.a<.202)discard;
  base*=.53+leaf.g*.94;
  n=normalize(N+.26*vec3(leaf.r-.45,leaf.b-.5,leaf.g));occ=.8+.31*leaf.g;
 }
 if(kind==8.)base*=.81+.31*noise(vec2(W.x*5.+W.y*4.,W.z*173.+W.y*9.));
 if(kind==5.&&abs(n.z)>.8){
  vec2 p=W.xy/vec2(2.6,1.3);
  p.x+=.5*mod(floor(p.y),2.);
  base*=.92+.085*hash(floor(p))+.074*noise(W.xy*7.);
  base*=1.-.29*gridline(p,.92);
 }
 vec3 ref=reflect(-v,n);
 float fres=pow(1.-sat(abs(dot(n,v))),4.);
 vec3 env=mix(vec3(.158,.164,.164)*(1.-.75*night),sky(ref,false),smoothstep(-.28,.27,ref.z));
 if(kind==1.||kind==2.||kind==3.){
  float edge=noise(ref.xy*44.)*.13-.034;
  float col=smoothstep(edge-.014,edge+.008,ref.z);
  env=mix(vec3(.053,.115,.143)*(1.-.88*night),env,col*.89+.11);
  env*=.78+.42*noise(ref.xy*9.+W.z*.018);
 }
 float nl=dot(n,sun),inc=sat(nl);
 float shaded=lightAt(n,nl);
 if(kind==6.||kind==7.)inc=.33+.67*abs(nl);
 vec3 sCol=mix(vec3(2.12,1.86,1.53),vec3(2.72,1.36,.66),warm);
 vec3 nCol=mix(vec3(.305,.412,.573),vec3(.37,.383,.485),warm);
 vec3 diffuse=mix(vec3(.25,.234,.214),nCol,.5+.5*n.z);
 diffuse*=.61+.39*shaded;
 vec3 lit=base*(diffuse*mix(1.,.175,night)+sCol*inc*shaded*(1.-night));
 vec3 h=normalize(v+sun);
 float highlight=pow(sat(dot(h,n)),mix(320.,6.,rough*rough));
 lit+=highlight*sCol*(.042+.35*metal+.28*fres)*inc*shaded*(1.-night);
 lit+=env*(.024+fres*.19+metal*.14)*(1.-rough*.75);
 if(kind==1.){
  lit=env*(.65+.57*fres)+base*.125;
  opacity=min(.82,opacity*(.56+.70*fres)+fres*.42);
 }
 if(kind==2.){
  vec2 module=fract(uv),cell=floor(uv);
  float r=hash(cell+vec2(6.9,2.));
  float shade=smoothstep(.33,.67,r);
  float spandrel=smoothstep(.69,.73,module.y)*(1.-smoothstep(.938,.969,module.y));
  float seam=gridline(uv,1.4);
  float glassLight=(.66+.35*shade)*(.68+.32*module.y);
  vec3 reflectionC=env*(.38+.49*fres+.14*shaded)*glassLight;
  lit=mix(base*(.27+.61*inc*shaded)*(1.-night*.82),reflectionC,.61);
  lit*=1.-.34*spandrel;
  lit+=night*step(.68,r)*mix(vec3(.64,.325,.143),vec3(.244,.488,.61),step(.79,r))*pow(r,.35)*(1.-.67*spandrel);
  lit=mix(lit,vec3(.019,.033,.041)+.113*shaded*(1.-night),seam*.78);
 }
 if(kind==3.){
  vec4 vpos=mirrorVP*vec4(W,1.);
  vec2 q=.5+.5*vpos.xy/vpos.w;
  float w=noise(W.xy*vec2(1.3,6.2))+.36*noise(W.xy*vec2(6.,21.))-.68;
  vec3 waterRefl=texture(reflection,clamp(q+w*vec2(.004,.019),.002,.998)).rgb;
  waterRefl=waterRefl*waterRefl*.82/max(vec3(.045),1.-waterRefl*waterRefl);
  float reflectAmt=.48+.46*fres;
  if(detail<.5&&eye.z<=6.&&wet<.5)waterRefl=env;
  lit=mix(base*(.72+.48*shaded)*(1.-.88*night),waterRefl,reflectAmt)*(.91+w*.13);
  lit+=sCol*pow(sat(dot(ref,sun)+w*.046),380.)*.8*(1.-night);
 }
 if(kind==4.)lit+=base*(2.4+6.*night);
 if(kind==9.)lit=base*vec3(.67,.74,.78)*(1.-.86*night);
 if(kind==10.){if(sampleC.a<.4)discard;lit=base*(1.4+night);}
 if(room>.5){
  float ceiling=pool(W,vec3(2.6,3.8,2.52),vec3(3.45,3.92,2.55));
  float desk=pool(W,vec3(4.,3.,1.34),vec3(1.,1.45,1.45));
  vec3 warmLight=vec3(1.,.685,.407)*(.11+ceiling*.81+desk*.68+.78*pool(W,vec3(2.,-2.6,1.8),vec3(2.6,1.72,2.)));
  if(room>1.5)warmLight=vec3(.84,.726,.55)*(.29+.45*ceiling);
  lit+=base*(warmLight+vec3(.09,.127,.16));
 }else{
  // Warm practicals inside the museum and kiosk. The west construction pavilion stays dark at night.
  if(night>.5){
   vec3 shuttle=vec3(tram-3.8,0.,.25);
   lit+=base*vec3(.32,.57,.95)*pool(W,shuttle,vec3(2.45,1.36,.58));
   float tower=pool(W,vec3(53.,77.,24.),vec3(27.,20.,31.));
   float strip=exp(-abs(W.z-1.8)*1.25);
   lit+=base*(vec3(.16,.31,.49)*tower*(.35+abs(n.z))+vec3(.86,.52,.235)*strip*tower);
   lit+=base*vec3(.18,.27,.4)*pool(W,vec3(0.,3.,3.),vec3(19.,16.,4.));
  }
  float roof=1.-smoothstep(3.,9.5,W.z);
  float gallery=pool(W,vec3(-2.,74.,.5),vec3(17.,18.5,8.))+pool(W,vec3(8.,85.,.6),vec3(9.,17.,6.));
  float west=pool(W,vec3(-31.,87.,-2.),vec3(8.,10.,4.));
  float hot=pool(W,vec3(-25.87,29.3,-2.39),vec3(2.65,3.,2.35));
  float platform=pool(W,vec3(0.,5.,2.),vec3(16.,11.,5.3));
  float greenhouse=pool(W,vec3(66.,114.,-2.),vec3(16.,12.,3.8));
  float office=pool(W,vec3(62.,77.,-1.6),vec3(16.,13.,4.2));
  float window=pool(W,vec3(-1.,61.,-.9),vec3(13.,5.5,5.));
  vec3 yellow=vec3(1.,.61,.295),neutral=vec3(.79,.79,.75);
  lit+=base*(yellow*((gallery*.57+window*.72)*(.44+night*1.29)+hot*(1.09+night*2.45))+neutral*(west*.61+office*.55+greenhouse*.5+platform*(.34+.51*night)))*roof;
  if(kind==1.)lit+=yellow*(window+hot)*night*1.3;
  if(night>.01&&W.z< -1.)lit+=yellow*base*night*(.64*pool(W,vec3(-24.2,30.,-4.7),vec3(3.95,2.88,1.35))+.5*pool(W,vec3(0.,55.,-4.8),vec3(13.,5.,2.)));
 }
 if(room<.5&&night>.5&&W.z< -3.1){
  vec3 direct=vec3(1.,.61,.285);
  float row=pool(W,vec3(-10.,42.,-4.86),vec3(3.85,4.2,2.6))+pool(W,vec3(3.,45.,-4.86),vec3(4.2,4.1,2.6))
   +pool(W,vec3(13.,33.,-4.86),vec3(3.6,3.6,2.6))+pool(W,vec3(-26.4,24.,-4.86),vec3(3.6,3.6,2.6))
   +pool(W,vec3(-23.6,39.,-4.86),vec3(4.1,4.1,2.6))+pool(W,vec3(22.,24.,-4.86),vec3(4.1,4.1,2.6));
  lit+=base*direct*.88*row;
  if(wet>.5&&passClip<.5&&W.z> -4.97&&W.z< -4.65&&n.z>.87&&kind!=3.){
   // The virtual camera is reflected about the pavement. Project at the real world
   // position so highlights remain attached to their sources as the camera travels.
   vec4 p=mirrorVP*vec4(W,1.);
   vec2 q=.5+.5*p.xy/p.w;
   float wave=noise(W.xy*vec2(2.3,4.4))+.5*noise(W.xy*vec2(12.,19.))-.75;
   float film=smoothstep(.33,.65,noise(W.xy*.67)*.57+noise(W.xy*.21)*.43+.21*wave);
   q+=vec2(.005,.024)*wave;
   vec3 r=texture(reflection,clamp(q,.001,.999)).rgb;
   r=.82*r*r/max(vec3(.04),1.-r*r);
   lit=mix(lit*.64,r*(.61+film*.39),(.07+.61*film)*(.64+.35*fres));
  }
 }
 lit*=occ;
 float density=mix(.0018,.0029,warm)*mix(.76,1.52,smoothstep(95.,430.,depth));
 float fog=1.-exp(-max(depth-12.,0.)*density*mix(1.,.69,smoothstep(6.,48.,W.z)));
 if(kind==3.)fog*=.5;
 frag=vec4(encode(mix(lit,airlight(-v)*.89,pow(fog,1.32))),opacity);
}`;
const finishFrag=`#version 300 es
precision highp float;
precision highp sampler2D;
in vec2 st;
uniform sampler2D imageTex,depthTex;
uniform vec2 px,clipZ;
uniform float focal,quality,bloom,night;
out vec4 frag;
float depthAt(vec2 uv){
 float d=texture(depthTex,uv).x;
 return clipZ.x*clipZ.y/(clipZ.y-(clipZ.y-clipZ.x)*d);
}
vec3 colorAt(vec2 uv){return texture(imageTex,uv).rgb;}
float lum(vec3 c){return dot(c,vec3(.27,.56,.17));}
void main(){
 vec3 c=colorAt(st),a=colorAt(st+px*vec2(-1.,1.)),b=colorAt(st+px),d=colorAt(st-px),e=colorAt(st+px*vec2(1.,-1.));
 float la=lum(a),lb=lum(b),ld=lum(d),le=lum(e);
 vec2 dir=vec2(ld+le-la-lb,la+ld-lb-le);
 dir=clamp(dir/(min(abs(dir.x),abs(dir.y))+.075),-6.,6.)*px;
 vec3 mid=.5*(colorAt(st-dir*.22)+colorAt(st+dir*.22));
 float edge=smoothstep(.042,.19,max(max(la,lb),max(ld,le))-min(min(la,lb),min(ld,le)));
 c=mix(c,mid,edge*.8);
 float z=depthAt(st);
 float ao=0.;
 if(z<180.&&quality>.5){
  float r=clamp(.38*focal/z,2.,31.);
  vec2 delta=vec2(.94,.34);
  for(int i=0;i<8;i++){
   vec2 stepUV=delta*r*px*(float(i)+1.)/8.;
   float z1=z-depthAt(st+stepUV),z2=z-depthAt(st-stepUV);
   float band=max(.018,z*length(stepUV/px)/focal*.52);
   vec2 dz=vec2(z1,z2);
   vec2 score=clamp(dz/band,-1.,1.)*(1.-smoothstep(.25,1.14,abs(dz)));
   ao+=max(0.,score.x+score.y);
   delta=mat2(-.737,.676,-.676,-.737)*delta;
  }
 }
 c*=1.-.065*min(5.,ao);
 if(bloom>.0){
  vec3 glow=vec3(0.);
  for(int i=0;i<6;i++){
   float t=float(i)*1.0472;
   glow+=max(vec3(0.),textureLod(imageTex,st+vec2(cos(t),sin(t))*px*7.,3.).rgb-.67);
  }
  c+=glow*bloom*.126;
 }
 c=clamp((c-.37)*1.21+.355,0.,1.);
 c+=vec3(.004,.002,-.006)*(1.-night);
 vec2 p=st-.5;
 c*=1.025-.255*dot(p,p);
 float grain=fract(52.982*fract(dot(gl_FragCoord.xy,vec2(.06711,.005837))));
 frag=vec4(c+(grain-.5)*.008,1.);
}`;
