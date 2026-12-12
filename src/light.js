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
uniform float mirrorLevel,polished,reception,rough,metal,kind,passClip,localSize,wideSize,nearScale,detail,cutZ,wet,tram;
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
 if(W.z>cutZ||(passClip>0.&&W.z<mirrorLevel+.035))discard;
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
 if(kind==13.){
  vec2 q=W.xy*75.;
  base*=.72+.54*noise(q)+.22*noise(q*4.6);
  n=normalize(n+vec3(noise(q)-.5,noise(q+5.)-.5,0.)*.19);
 }
 if(kind==8.){
  // Tangent in metres, continuous across the joinery, never screen-aligned.
  vec2 grain=abs(n.z)>.68?W.xy:(abs(n.x)>.7?W.zy:W.zx);
  grain.y+=.018*noise(grain*2.4)+.002*sin(grain.x*7.);
  float broad=noise(grain*vec2(1.4,22.)),fibre=noise(grain*vec2(5.,115.));
  base*=.89+.17*broad+.094*(fibre-.5)*(1.-smoothstep(3.,10.,depth));
 }
 if(kind==11.||kind==12.){
  vec2 P=abs(n.z)>.6?W.xy:vec2(abs(n.x)>.68?W.y:W.x,W.z);
  vec2 tile=floor(P*2.);
  vec2 yarn=mod(tile.x+tile.y,2.)>.5?P.yx:P;
  float weft=noise(yarn*vec2(68.,223.))-.5;
  base*=.98+.046*hash(tile)+weft*.135*(1.-smoothstep(2.,7.,depth));
  if(kind==11.)base*=1.-.055*gridline(P*2.,.58);
 }
 if(kind==5.&&abs(n.z)>.8){
  vec2 p=W.xy/vec2(2.6,1.3);
  p.x+=.5*mod(floor(p.y),2.);
  base*=.92+.085*hash(floor(p))+.074*noise(W.xy*7.);
  base*=1.-.29*gridline(p,.92);
 }
 // Mineral finishes in object space. Filter the finest aggregate by footprint.
 vec2 matUV=abs(n.z)>.58?W.xy:vec2(abs(n.x)>.64?W.y:W.x,W.z);
 float foot=max(length(dFdx(matUV)),length(dFdy(matUV)));
 bool lab=W.x>49.96&&W.x<81.1&&W.y>102.95&&W.y<126.51&&W.z<2.16;
 bool lunar=W.x>-39.86&&W.x<-23.16&&W.y>56.87&&W.y<73.14&&W.z<1.3;
 bool interior=(lab||lunar)&&room<.5;
 float grit=0.,patina=0.;
 if(kind>=15.&&kind<=19.){
  float fine=1.-smoothstep(.004,.029,foot);
  float grain=noise(matUV*82.);
  grit=(grain-.5)*fine;
  patina=noise(matUV*.85)*.56+noise(matUV*4.83)*.30+noise(matUV*20.)*.14-.5;
  if(kind==16.){
   float brushed=noise(matUV*vec2(4.,245.))-.5;
   base*=.96+.18*patina+.18*fine*brushed;
   n=normalize(n+vec3(grit*.026,patina*.019,brushed*.062*fine));
  }else{
   base*=1.+patina*(kind==17.?.57:.33)+grit*(kind==17.?.62:.4);
   if(kind==15.||kind==17.){
    base*=1.-.22*gridline(matUV/vec2(2.32,3.16),.74);
    base*=1.-fine*.42*smoothstep(.68,.88,grain);
   }
   if(kind==17.&&W.z< -4.84){
    vec2 q=W.xy+vec2(31.87,-65.27);
    for(int i=0;i<6;i++){
     float k=float(i);
     vec2 centre=vec2(2.3*cos(k*3.76),2.73*sin(k*3.76));
     float d=length(q-centre)/(.31+.16*mod(k,3.))+.12*patina;
     base*=1.-.29*(1.-smoothstep(.73,1.07,d))+.42*exp(-abs(d-1.)*11.);
    }
    base*=.95+.55*patina+.64*grit;
   }
   if(kind==18.){
    float haze=smoothstep(.31,.67,noise(matUV*1.74)+.45*patina);
    base*=1.-.115*haze-.27*exp(-abs(W.z+4.83)*2.6);
   }
   if(kind==19.){
    vec2 holes=fract(matUV*43.)-.5;
    base*=1.-.41*(1.-smoothstep(.11,.29,length(holes)))*fine;
   }
   n=normalize(n+vec3(grit,noise(matUV*62.+7.)-.5,patina)*fine*(kind==15.?.021:.073));
  }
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
 if(interior){
  float skyLight=exp(-.18*max(0.,W.x-(lab?50.3:-39.55)))*(1.-night);
  float fill=.75+.25*n.z-.22*n.x;
  float glassRoof=lab?exp(-.044*abs(W.y-115.))*.24:.038;
  vec3 bounce=vec3(.98,.76,.56)*(.11+.08*max(-n.z,0.));
  vec3 softSky=vec3(.7,.82,1.)*(skyLight*.63+glassRoof)*fill*(1.-night*.86);
  vec3 direct=mix(vec3(3.85,2.94,1.97),sCol,warm)*inc*shaded*(1.-night);
  lit=base*(bounce+softSky+direct);
  // Image of the long west windows in the metal reveals and greenhouse glass.
  float travel=(W.x-(lab?50.2:-39.64))/max(.01,-ref.x);
  vec2 wall=W.yz+ref.yz*travel;
  float band=lab?3.96:2.;
  float opening=smoothstep(-4.15,-3.7,wall.y)*(1.-smoothstep(-.54,.07,wall.y));
  opening*=smoothstep(0.,.08,-ref.x)*(1.-smoothstep(21.,43.,travel));
  opening*=1.-.78*gridline(wall/vec2(band,1.64),1.1);
  env=vec3(.098,.087,.074)+vec3(1.,.90,.73)*opening*(1.-night)*1.55+vec3(.35,.39,.44)*max(ref.z,0.);
 }
 vec3 h=normalize(v+sun);
 float highlight=pow(sat(dot(h,n)),mix(320.,6.,rough*rough));
 lit+=highlight*sCol*(.023+.31*metal+.22*fres)*inc*shaded*(1.-night);
 lit+=env*(.012+fres*.155+metal*.17)*(1.-rough*.75);
 if(kind==16.){
  lit=mix(lit,env*(.62+.44*shaded),.37+.22*fres)+sCol*highlight*inc*shaded*.26*(1.-night);
 }
 if(kind==1.){
  lit=env*(.65+.57*fres)+base*.125;
  opacity=min(.82,opacity*(.56+.70*fres)+fres*.42);
  if(interior){
   opacity=min(.47,.40*pigment.a+.33*fres+noise(matUV*12.)*.021);
   lit+=vec3(1.,.89,.69)*pow(sat(dot(ref,sun)),45.)*shaded;
  }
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
 if(kind==10.&&sampleC.a<.4)discard;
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
   lit+=base*(vec3(.08,.19,.38)*tower*(.17+.45*abs(n.z))+vec3(.86,.52,.235)*strip*tower);
   lit+=base*vec3(.18,.27,.4)*pool(W,vec3(0.,3.,3.),vec3(19.,16.,4.));
  }
  float roof=1.-smoothstep(3.,9.5,W.z);
  float gallery=pool(W,vec3(-2.,74.,.5),vec3(17.,18.5,8.))+pool(W,vec3(8.,85.,.6),vec3(9.,17.,6.));
  float west=pool(W,vec3(-31.,87.,-2.),vec3(8.,10.,4.));
  // Clerestory spill and the focused work lights above the lunar exhibit.
  if(W.x< -23.7&&W.x> -40.4&&W.y>56.97&&W.y<73.2&&W.z<1.65){
   float windowFill=pool(W,vec3(-34.8,65.9,-1.42),vec3(7.41,6.5,4.83))*(1.-night);
   float work=pool(W,vec3(-31.5,65.,-3.98),vec3(3.85,3.87,3.49));
   lit+=base*(vec3(.61,.74,.94)*windowFill*.22+vec3(1.,.79,.57)*work*.21);
  }
  if(lunar)lit+=base*vec3(1.,.73,.42)*.52*pool(W,vec3(-29.54,71.03,-3.1),vec3(1.97,2.6,2.22));
  float hot=pool(W,vec3(-25.87,29.3,-2.39),vec3(2.65,3.,2.35));
  float platform=pool(W,vec3(0.,5.,2.),vec3(16.,11.,5.3));
  float greenhouse=pool(W,vec3(66.,114.,-2.),vec3(16.,12.,3.8));
  float office=pool(W,vec3(62.,77.,-1.6),vec3(16.,13.,4.2));
  float window=pool(W,vec3(-1.,61.,-.9),vec3(13.,5.5,5.));
  vec3 yellow=vec3(1.,.61,.295),neutral=vec3(.79,.79,.75);
  lit+=base*(yellow*((gallery*.57+window*.72)*(.44+night*1.29)+hot*(1.09+night*2.45))+neutral*(west*.61+office*mix(.39,.045,night)+greenhouse*.076+platform*(.34+.51*night)))*roof;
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
 // Soft light from the actual windows and practicals. Falloff follows each room.
 if(room<.5&&W.z<1.&&W.x>49.&&W.x<76.&&W.y>68.&&W.y<85.){
  float x=W.x,y=W.y;
  float interior=smoothstep(57.85,58.22,x)*(1.-smoothstep(74.8,75.1,x))*smoothstep(70.4,70.8,y)*(1.-smoothstep(83.25,83.65,y));
  float skyFill=exp(-.225*max(0.,74.76-x))*sat(.70+.59*n.x+.27*n.z);
  float wallBounce=.47*exp(-max(0.,W.z+4.84)*.95);
  float task=pool(W,vec3(68.47,77.98,-3.23),vec3(2.93,1.42,1.84));
  float workstation=pool(W,vec3(72.985,71.9,-3.95),vec3(1.8,1.32,1.65));
  float perimeter=exp(-abs(W.z+1.95)*1.41-max(0.,min(y-70.68,83.32-y))*1.32);
  vec3 indirect=vec3(.70,.855,1.07)*skyFill*(.07+1.27*(1.-night))+
    vec3(1.,.79,.56)*((.26*wallBounce+.64*task+.76*perimeter)*(1.-.86*night)+workstation*(.34+1.23*night));
  lit+=base*indirect*interior;
  if(night>.5&&interior>.01){
   vec3 bulb=vec3(72.06,71.65,-3.637)-W;
   float cone=smoothstep(.29,.81,normalize(bulb).z);
   float local=cone*sat(dot(n,normalize(bulb)))/(.29+dot(bulb,bulb));
   lit=mix(lit,lit*vec3(.32,.42,.58)+base*vec3(1.,.62,.31)*local*2.4,interior);
  }
  lit+=base*vec3(.67,.76,.86)*.47*pool(W,vec3(57.,76.,-2.36),vec3(2.5,3.,2.9));
  if(W.z<-4.77){
   // Ground the caster assemblies and joinery even where the sun cannot reach.
   float a=0.;
   for(int i=0;i<5;i++){
    vec2 c=i==0?vec2(73.03,72.52):i==1?vec2(62.23,72.52):i==2?vec2(66.23,72.52):i==3?vec2(66.23,80.67):vec2(70.23,80.67);
    vec2 ds=(W.xy-c)/vec2(.5,.48);
    vec2 dt=(W.xy-c+vec2(.07,.56))/vec2(1.3,.63);
    a+=.44*exp(-dot(ds,ds))+.31*exp(-dot(dt,dt));
   }
   vec2 di=max(vec2(0.),abs(W.xy-vec2(68.48,77.995))-vec2(1.89,.39));
   a+=.55*exp(-dot(di,di)*10.);
   lit*=1.-min(.69,a);
  }
 }
 if(room<.5&&W.x>1.42&&W.x<10.6&&W.y>66.64&&W.y<76.51&&W.z>-.9&&W.z<2.39){
  float window=exp(-max(W.x-1.5,0.)*.24)*sat(.63-.6*n.x+.32*n.z);
  float table=pool(W,vec3(6.,71.51,.52),vec3(3.6,1.62,1.58));
  float screen=pool(W,vec3(10.24,71.51,.6),vec3(1.72,2.8,1.82));
  lit+=base*(vec3(.59,.77,1.)*(window*.99*(1.-night*.9)+screen*.28)+vec3(1.,.82,.63)*(.16+table*.76));
  if(W.z<-.797)lit*=1.-table*.63;
 }
 // Ceiling wash, window fill and contact beneath the fixed work bays.
 if(room<.5&&W.z>20.91&&W.z<24.56){
  vec2 t=W.xy-vec2(53.,77.);
  vec2 orbit=vec2(dot(t,vec2(.942755,.333487)),dot(t,vec2(-.333487,.942755)));
  float r=length(orbit/vec2(25.4,19.4));
  if(r<1.01){
   float daylight=exp(-3.95*max(0.,1.-r))*sat(.59+.48*n.z+.26*dot(n.xy,normalize(t+.0001)));
   float ceiling=exp(-max(0.,24.56-W.z)*1.39);
   float wash=pool(W,vec3(49.1,74.88,22.55),vec3(2.95,1.88,2.7));
   float task=0.,ground=0.;
   for(int i=0;i<5;i++){
    vec2 pos=i==0?vec2(64.3,78.46):i==1?vec2(59.6,83.23):i==2?vec2(41.29,73.83):i==3?vec2(43.,80.85):vec2(58.9,68.66);
    vec2 d=W.xy-pos;
    if(i<3)d=vec2(dot(d,vec2(.967,.255)),dot(d,vec2(-.255,.967)));
    vec2 q=max(vec2(0.),abs(d)-vec2(1.55,.63));
    task+=exp(-dot(q,q)*.49-.51*pow(abs(W.z-22.08),2.));
    if(i>=3)q=max(vec2(0.),abs(vec2(d.x,abs(d.y)-1.26))-vec2(1.7,.34));
    ground+=exp(-4.75*dot(q,q))*(i>=3?.63:.42);
   }
   vec2 e=max(abs(W.xy-vec2(49.1,77.2))-vec2(2.31,1.59),vec2(0.));
   ground+=.56*exp(-12.*dot(e,e));
   lit+=base*(vec3(.58,.78,1.)*daylight*(1.-night*.94)*1.49+vec3(1.,.81,.6)*(.19+.44*ceiling+.61*task+.52*wash));
   if(W.z<21.05)lit*=1.-min(.68,ground);
  }
 }
 if(room<.5&&W.x>46.&&W.x<52.&&W.y>72.&&W.y<79.1&&W.z<23.7){
  float canopy=pool(W,vec3(49.1,75.,-3.39),vec3(2.43,2.,2.1));
  float carLight=pool(W,vec3(49.1,77.17,W.z),vec3(1.37,1.47,1.));
  lit+=base*vec3(1.,.86,.67)*(.58*canopy+1.19*carLight);
 }
 if(room<.5&&W.x<14.&&W.x> -16.&&W.y>62.&&W.y<80.&&W.z<6.){
  float gallery=pool(W,vec3(5.61,65.24,.87),vec3(4.,1.48,1.92));
  float key=pool(W,vec3(-1.9,73.42,.13),vec3(2.46,3.16,3.21))
          +pool(W,vec3(-2.7,67.52,1.49),vec3(2.41,2.52,2.73));
  float solar=pool(W,vec3(-9.7,71.2,1.96),vec3(3.46,5.78,1.91));
  float cold=key*sat(.41+.42*n.x+.64*n.z+.13*n.y);
  lit+=base*(vec3(1.,.81,.62)*(.48*gallery+key*sat(.26-.41*n.y+.4*n.z)*.64)+
     vec3(.62,.8,1.)*(1.34*cold+solar*sat(.54+.53*n.x+.67*n.z)*1.31));
  if(W.z<-.79&&W.z>-.91)lit*=1.-.68*pool(W,vec3(-3.25,68.15,-.86),vec3(1.83,1.83,.31));
 }
 if(room>0.5){
  float north=pool(W,vec3(2.51,6.1,1.5),vec3(2.9,2.7,2.13));
  lit+=base*vec3(.45,.63,.85)*north*(1.-night*.9);
 }
 if(room<.5&&W.z<-.93&&W.z> -4.95&&W.x>7.&&W.x<15.6&&W.y>62.&&W.y<75.){
  float play=pool(W,vec3(12.35,68.91,-3.4),vec3(3.2,4.38,2.65));
  float side=exp(-max(0.,W.y-62.)*.17)*sat(.68-.43*n.y+.16*n.z);
  lit+=base*(vec3(1.,.82,.64)*play*(.81+.38*max(0.,n.z))+vec3(.74,.86,1.)*side*(1.-night)*1.27);
  if(W.z < -4.8){
   vec2 ds=(abs(W.xy-vec2(12.32,69.))-vec2(1.,.98))/.293;
   lit*=1.-.43*exp(-dot(ds,ds))-.37*pool(W,vec3(12.33,69.,-4.85),vec3(1.1,1.95,.25));
  }
 }
 if(room<.5&&W.z<.5&&W.x>54.&&W.x<81.&&W.y>103.&&W.y<126.){
  float bench=pool(W,vec3(69.41,105.55,-3.54),vec3(2.5,1.9,1.88));
  float plants=pool(W,vec3(69.7,112.42,-3.57),vec3(5.8,1.03,1.81));
  float grow=pool(W,vec3(67.34,119.91,-3.84),vec3(9.5,1.34,1.65));
  float task=bench+.68*plants+grow;
  lit+=base*(vec3(.99,.87,.72)*task*(.24+.18*max(0.,n.z)));
  if(W.z < -4.81){
   vec2 edge=max(vec2(0.),abs(W.xy-vec2(68.15,119.9))-vec2(7.09,.73));
   vec2 desk=max(vec2(0.),abs(W.xy-vec2(67.35,112.38))-vec2(1.43,.28));
   lit*=1.-.59*exp(-dot(edge,edge)*12.)-.38*exp(-dot(desk,desk)*3.7)-.32*plants;
  }
 }
 if(room<.5&&W.z< -4.8&&W.y>62.&&W.y<68.&&W.x< -29.&&W.x> -37.){
  lit*=1.-.66*pool(W,vec3(-32.,65.2,-4.86),vec3(.563,.71,.26))-.51*pool(W,vec3(-32.877,64.675,-4.86),vec3(.181,.22,.11));
 }
 if(reception>.5&&room<.5&&W.z< -4.73&&W.y>35.&&W.y<42.&&W.x> -11.&&W.x< -2.){
  vec2 p=W.xy-vec2(-5.63,38.72);
  p=vec2(.949*p.x+.315*p.y,.949*p.y-.315*p.x);
  vec2 a=max(abs(p+vec2(1.5,.1))-vec2(.39,.3),vec2(0.));
  vec2 b=(abs(p)-vec2(.93,.35))/.128;
  vec2 c=(abs(p-vec2(-.15,1.817))-vec2(.96,.04))/.146;
  lit*=1.-min(.62,.43*exp(-dot(a,a)*21.)+.45*exp(-dot(b,b))+.43*exp(-dot(c,c))+.17*exp(-dot(p,p)));
 }
 if(interior&&polished>.5&&passClip<.5&&n.z>.83&&abs(W.z-mirrorLevel)<.03&&(kind==14.||kind==15.||kind==17.)){
  vec4 proj=mirrorVP*vec4(W,1.);
  vec2 q=.5+.5*proj.xy/proj.w;
  float ripple=noise(W.xy*15.)-.5;
  float blur=kind==14.?.0019:.005+.004*patina;
  q+=vec2(.002,.008)*(kind==14.?ripple:grit+.48*patina);
  vec2 a=vec2(.33,.9)*blur,b=vec2(-.51,.79)*blur;
  vec3 r=texture(reflection,q).rgb*.32+.17*(texture(reflection,q-a).rgb+texture(reflection,q+a).rgb+texture(reflection,q-b).rgb+texture(reflection,q+b).rgb);
  r=.82*r*r/max(vec3(.05),1.-r*r);
  float weight=kind==14.?.47+.44*fres:(.081+.61*fres)*(.88+.26*patina);
  lit=mix(lit,r,weight);
 }
 if(kind==14.&&W.z> -4.825){
  float r=noise(W.xy*33.);
  lit=mix(lit,vec3(.38,.59,.71),.14+.14*fres)+vec3(.64,.83,1.)*(smoothstep(.73,.89,r)*.21+pow(1.-abs(dot(n,v)),3.));
 }
 if(kind==10.)lit=base*(interior?.69+shaded*.52:1.19+.38*night);
 if(interior){
  lit*=vec3(1.05,.98,.916);
  lit+=vec3(.92,.75,.55)*min(.065,pow(depth*.018,1.8))*(1.-night);
 }
 lit*=occ;
 float density=mix(.0018,.0029,warm)*mix(.76,1.52,smoothstep(95.,430.,depth));
 density*=1.-.72*smoothstep(65.,245.,eye.z);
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
 // Depth-aware contact shading. Rotate the horizon taps per pixel to avoid
 // making multiple hard copies of each silhouette on the wall behind it.
 float ao=0.;
 if(z<130.&&quality>.5){
  float r=clamp(.255*focal/z,2.,28.);
  float seed=fract(52.982*fract(dot(gl_FragCoord.xy,vec2(.06711,.005837))));
  float angle=seed*6.28318;
  vec2 delta=vec2(cos(angle),sin(angle));
  for(int i=0;i<12;i++){
   float f=(float(i)+.52+.32*seed)/12.;
   vec2 stepUV=delta*px*(1.+(r-1.)*f*f);
   float z1=z-depthAt(st+stepUV),z2=z-depthAt(st-stepUV);
   float band=max(.008,z*length(stepUV/px)/focal*.72);
   vec2 dz=vec2(z1,z2);
   vec2 score=clamp((dz-.0015)/band,-1.,1.)*(1.-smoothstep(.065,.58,abs(dz)));
   ao+=max(0.,score.x+score.y);
   delta=mat2(-.737,.676,-.676,-.737)*delta;
  }
 }
 c*=1.-.052*min(7.,ao);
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
