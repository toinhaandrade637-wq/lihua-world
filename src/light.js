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
 vec3 top=mix(mix(vec3(.058,.164,.347),vec3(.072,.18,.37),warm),vec3(.006,.02,.085),night);
 vec3 clr=mix(h,top,smoothstep(.0,.84,c));
 if(weather&&hz>.008){
  vec2 p=vec2(2.8,3.2)*d.xy/(hz+.085)+vec2(51.,31.);
  float f=vapor(p),b=vapor(p+.09*sun.xy);
  float den=smoothstep(.50,.719,f)*smoothstep(.018,.155,hz)*.645;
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
uniform sampler2D finishMap,visibility,paneMap;
uniform mat4 glassVP;
uniform float paneSide;
uniform vec3 fieldMin;
uniform float fieldScale,carriage;
vec3 layer(vec2 p,float z){
 vec2 tile=vec2(mod(z,8.),floor(z*.125));
 return textureLod(visibility,(tile+p/vec2(144.,120.))/vec2(8.,6.),0.).rgb;
}
vec3 field(vec3 p){
 vec2 xy=clamp(p.xy,vec2(.5),vec2(143.5,119.5));
 float z=clamp(p.z-.5,0.,46.999);
 vec3 a=layer(xy,floor(z)),b=layer(xy,floor(z)+1.);
 return mix(a,b,fract(z));
}
float coneVisibility(vec3 normal){
 if(fieldScale==0.)return 1.;
 vec3 p=(W-fieldMin)*fieldScale;
 vec3 edge=min(p,vec3(144.,120.,48.)-p);
 float fade=smoothstep(.5,6.,min(edge.x,min(edge.y,edge.z)));
 if(fade<=0.)return 1.;
 float slope=dot(abs(normal),vec3(1.));
 float first=field(p+normal*(1.24+.92*slope)).r;
 float mid=field(p+normal*(1.31+2.94*slope)).g;
 float far=field(p+normal*(1.36+6.48*slope)).b;
 return mix(1.,exp(-.418*first-.418*mid-.404*far),fade);
}
// Reflected solid angle of a window. Feather grows with roughness, distance
// and the projected width of a pixel. The frame follows the glazing in metres.
float openingAt(vec2 q,vec2 halfSize,vec2 spacing,float feather){
 vec2 d=halfSize-abs(q);
 float box=smoothstep(-feather,feather,min(d.x,d.y));
 vec2 s=abs(fract(q/spacing+.5)-.5)*spacing;
 float muntin=1.-smoothstep(.018,.044+feather,min(s.x,s.y));
 return box*(1.-muntin*.95/(1.+feather*10.));
}
vec3 horizon(vec3 ray,vec3 env,float smoothness){
 vec2 v=normalize(ray.xy+vec2(.0001));
 float axis=abs(v.x)>.7?v.y:v.x;
 float sector=floor(axis*27.);
 float rise=.012+.173*hash(vec2(sector,sign(v.y)));
 float yaw=fract(axis*27.);
 float horizon=smoothstep(rise-.014,rise+.009,ray.z);
 float horizon2=smoothstep(-.24,.028,ray.z);
 float mull=1.-.52*(1.-smoothstep(.01,.067,abs(yaw-.47)));
 vec3 skyline=vec3(.104,.145,.174)*(.29+.73*hash(vec2(sector,5.)))*mull*(1.-.77*night);
 return mix(env,mix(mix(env*.66,skyline,horizon2),env,horizon),smoothness);
}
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
 if(W.z>cutZ||(passClip==1.&&W.z<mirrorLevel+.035))discard;
 if(passClip==2.&&(W.x-58.)*paneSide<.055)discard;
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
 float occ=1.;
 if(kind==6.){
  vec4 leaf=texture(leaves,uv);
  if(leaf.a<.202)discard;
  base*=.53+leaf.g*.94;
  n=normalize(N+.26*vec3(leaf.r-.45,leaf.b-.5,leaf.g));occ=.8+.31*leaf.g;
 }
 // Every map uses metre coordinates, with the train's translation removed.
 vec3 geom=n;
 vec3 pos=W-vec3(tram*carriage,0.,0.);
 vec2 matUV=abs(n.z)>.58?pos.xy:vec2(abs(n.x)>.64?pos.y:pos.x,pos.z);
 vec3 axis=abs(n.z)>.58||abs(n.x)<.64?vec3(1.,0.,0.):vec3(0.,1.,0.);
 vec3 other=abs(n.z)>.58?vec3(0.,1.,0.):vec3(0.,0.,1.);
 float foot=max(length(dFdx(matUV)),length(dFdy(matUV)));
 bool lab=W.x>49.96&&W.x<81.1&&W.y>102.95&&W.y<126.51&&W.z<2.16;
 bool lunar=W.x>-39.86&&W.x<-23.16&&W.y>56.87&&W.y<73.14&&W.z<1.3;
 bool interior=(lab||lunar)&&room<.5;
 bool office=room<.5&&W.z<.2&&W.x>57.64&&W.x<75.1&&W.y>70.3&&W.y<83.63;
 bool meeting=room<.5&&W.z>-.9&&W.z<2.39&&W.x>1.42&&W.x<10.6&&W.y>66.64&&W.y<76.51;
 bool car=carriage>.5;
 bool trans=kind==1.;
 float occlusion=1.;
 if(kind!=4.&&kind!=6.&&kind!=9.&&kind!=10.&&!trans&&kind!=3.&&passClip<.5)occlusion=coneVisibility(geom);
 vec2 uvM=matUV;
 vec4 pores=texture(finishMap,uvM*.855)-.5;
 vec4 chips=texture(finishMap,uvM*.196+vec2(.142,.471))-.5;
 vec4 grainMap=texture(finishMap,uvM*.0497+vec2(.715,.291))-.5;
 float grit=pores.b+.39*chips.b,patina=grainMap.a*.60+chips.a*.36+pores.a*.22;
 float fine=1.-smoothstep(.003,.024,foot);
 float roll=rough;
 float coat=metal;
 bool polishedMetal=kind==16.||coat>.55;
 float relief=.016;
 vec2 slope=pores.rg+.33*chips.rg;
 if(kind==0.||kind==5.||kind==15.||kind==17.||kind==18.||kind==19.){
  float matt=smoothstep(.40,.85,rough);
  relief=.016+.088*matt;
  base*=1.+(.12+.36*matt)*patina+(.125+.17*matt)*grit;
  roll+=.104*patina+.08*pores.a;
  if(kind==0.&&metal<.14&&rough>.62){
   base*=1.+.129*chips.a+.128*pores.a;
  }
 }
 if(kind==20.){
  float seam=gridline(uv,.81);
  float bay=hash(floor(uv)+.117);
  base*=.962+.073*bay+.11*grainMap.a-.45*seam;
  roll+=.065*patina+.063*(bay-.5)+.14*seam;
  slope+=.52*grainMap.rg;
  relief=.026;
 }
 if(polishedMetal){
  vec2 brush=matUV*vec2(.076,1.84);
  vec4 ribbons=texture(finishMap,brush)-.5;
  float grain=ribbons.b+.45*ribbons.a;
  float streak=texture(finishMap,matUV*vec2(.54,.028)).a-.5;
  float scuffs=smoothstep(.27,.53,pores.b-.42*chips.b);
  roll=clamp(rough-.073+.24*patina+.22*grain+.085*streak+.37*scuffs,.125,.71);
  base*=.91+.28*patina+.33*grain+.22*streak+.36*scuffs;
  slope=vec2(.23*pores.r+.075*chips.r,.15*pores.g+1.3*ribbons.g)+.12*vec2(streak,patina);
  relief=.105;
 }
 if(kind==13.){
  float clods=texture(finishMap,matUV*.36).a-.5;
  float stone=smoothstep(.25,.48,pores.b+.46*chips.b);
  base*=vec3(.85,.755,.697)*exp(.95*patina+.99*chips.b+.83*clods+1.38*pores.b);
  base+=vec3(.124,.082,.061)*stone;
  slope=pores.rg+chips.rg+grainMap.rg*.62;relief=.78;
 }
 if(kind==8.){
  vec2 grain=abs(n.z)>.68?pos.xy:(abs(n.x)>.7?pos.zy:pos.zx);
  grain.y+=.047*grainMap.a+.008*chips.a+.0007*sin(grain.x*25.);
  vec4 streak=texture(finishMap,grain*vec2(.29,4.8))-.5;
  vec2 uvW=grain*vec2(.16,1.92);
  float band=texture(finishMap,uvW).a-.5;
  float vein=sin(grain.y*132.+band*7.+grain.x*1.6);
  float fibres=streak.a*.38+streak.b*.56+band*.54+.082*vein*(1.-smoothstep(.01,.043,foot));
  base*=vec3(.91,.84,.775)*exp(vec3(.68,.83,.98)*(fibres+.36*patina));
  roll+=.18*band+.21*streak.a;
  slope=vec2(.28*pores.r,streak.g+.31*vein*fine);
  relief=.109;
 }
 if(kind==11.||kind==12.){
  vec2 tile=floor(matUV*2.);
  vec2 yarn=mod(tile.x+tile.y,2.)>.5?matUV.yx:matUV;
  vec4 nap=texture(finishMap,yarn*vec2(1.64,.58))-.5;
  float weave=sin(matUV.x*1147.)*sin(matUV.y*1719.)*(1.-smoothstep(.001,.003,foot));
  base*=.965+.127*hash(tile)+.41*grit+.4*nap.b+.29*patina+weave*.165;
  relief=.285;
  if(kind==11.)base*=1.-.13*gridline(matUV*2.,.66);
 }
 if(kind==5.&&abs(n.z)>.8){
  vec2 p=pos.xy/vec2(2.6,1.3);
  p.x+=.5*mod(floor(p.y),2.);
  base*=.85+.14*hash(floor(p))+.09*grainMap.b+.08*chips.a;
  base*=1.-.41*gridline(p,.95);
  relief=.14;
 }
 if(kind==15.||kind==17.){
  float cut=gridline(matUV/vec2(2.32,3.16),.87);
  float fleck=smoothstep(.175,.435,grit);
  base*=1.-.265*cut-.52*fleck+.51*smoothstep(.29,.55,-grit);
  roll+=.12*chips.a+.27*fleck+.11*cut;
  relief=.084;
 }
 if(kind==17.){
  relief=.55;
  base*=exp(.74*patina+.6*chips.b+.46*grit);
  if(W.z< -4.84){
   vec2 q=W.xy+vec2(31.87,-65.27);
   for(int i=0;i<11;i++){
    float k=float(i);
    vec2 centre=vec2((2.3+.71*cos(k))*cos(k*3.76),2.69*sin(k*3.76));
    vec2 vec=q-centre;
    float d=length(vec)/(.17+.14*mod(k,3.))+.22*patina;
    float rim=exp(-abs(d-1.)*8.);
    base*=1.-.42*(1.-smoothstep(.63,1.07,d))+.39*rim;
    slope+=normalize(vec+.001)*rim*(1.-d)*7.;
   }
  }
 }
 if(kind==18.){
  float haze=smoothstep(.31,.61,.39+grainMap.a+.45*chips.a);
  base*=1.-.14*haze-.31*exp(-abs(W.z+4.83)*2.6);
  relief=.141;
 }
 if(kind==19.){
  vec2 holes=fract(matUV*43.)-.5;
  base*=1.-.66*(1.-smoothstep(.114,.27,length(holes)))*fine;
 }
 if(kind==7.){
  float veins=abs(uv.y-.5);
  float leaf=abs(fract(uv.x*9.-veins*1.59)-.5);
  float ribs=1.-smoothstep(.01,.076,min(leaf,veins));
  base*=.79+.41*chips.a+.35*pores.a+.27*fine*ribs+.21*uv.x;
  relief=.12;roll=.51;
 }
 if(trans){
  slope=vec2(grainMap.b,grainMap.a)*.57+chips.rg*.16;
  relief=.023;
 }
 n=normalize(n+relief*(slope.x*axis+slope.y*other));
 roll=clamp(roll,.109,1.);
 vec3 ref=reflect(-v,n);
 float nv=max(.001,abs(dot(n,v))),fres=pow(1.-sat(nv),5.);
 float nl=dot(n,sun),inc=sat(nl);
 float shaded=lightAt(geom,dot(geom,sun));
 bool foliage=kind==6.||kind==7.;
 if(foliage)inc=.15+.85*abs(nl);
 vec3 sCol=mix(vec3(3.54,3.05,2.49),vec3(3.36,1.72,.945),warm);
 vec3 nCol=mix(vec3(.302,.418,.572),vec3(.34,.361,.527),warm);
 vec3 diffuse=mix(vec3(.185,.147,.121),nCol,.5+.5*n.z);
 diffuse*=.465+.535*shaded;
 vec3 direct=sCol*inc*shaded*(1.-night);
 vec3 ambient=diffuse*mix(1.,.13,night);
 vec3 env=mix(vec3(.179,.157,.137)*(1.-.86*night),sky(ref,false),smoothstep(-.18,.25,ref.z));
 if(kind==1.||kind==2.||kind==3.||polishedMetal){
  env=horizon(ref,env,1.-roll*.84);
  env*=.84+.42*noise(ref.xy*9.+W.z*.018);
 }
 if(interior||meeting||office){
  float wx=lab?50.18:lunar?-39.72:meeting?1.52:74.8;
  float west=office?1.:-1.;
  float dist=max(.0,(wx-W.x)*west);
  float daylight=exp(-.164*dist)*(1.-night);
  float fill=sat(.425+.465*n.x*west+.334*n.z);
  float roof=lab?.296*exp(-.051*abs(W.y-115.)):.069;
  vec3 bounce=vec3(1.,.799,.64)*(.134+.109*max(-n.z,0.));
  vec3 skylight=vec3(.752,.865,1.)*(daylight*1.075+roof)*fill;
  ambient=(bounce+skylight)*(1.-night*.875);
  direct*=vec3(1.62,1.471,1.328);
  float travel=dist/max(.005,ref.x*west);
  vec2 wall=W.yz+ref.yz*travel;
  vec2 middle=lab?vec2(113.4,-2.2):lunar?vec2(62.1,-2.101):meeting?vec2(71.52,.68):vec2(76.9,-2.93);
  vec2 extent=lab?vec2(7.7,1.86):lunar?vec2(5.1,1.52):meeting?vec2(3.3,1.29):vec2(6.25,1.41);
  float feather=.009+travel*(.002+.153*roll*roll);
  float opening=openingAt(wall-middle,extent,vec2(lab?.9625:.85,1.61),feather);
  opening*=smoothstep(0.,.13,ref.x*west)*(1.-smoothstep(21.,47.,travel));
  vec3 interiorEnv=mix(vec3(.126,.097,.071),vec3(.278,.276,.244),smoothstep(.052,.32,ref.z));
  interiorEnv*=.55+.65*smoothstep(.017,.31,abs(ref.z));
  float glassAbove=0.;
  if(lab){
   vec2 q=W.xy+ref.xy*(1.98-W.z)/max(.01,ref.z);
   glassAbove=openingAt(q-vec2(63.,115.),vec2(12.8,5.8),vec2(3.16,1.43),.03+.67*roll*roll)*smoothstep(.04,.4,ref.z);
  }
  env=interiorEnv*(1.-night*.89)+vec3(1.,.977,.912)*(opening*3.28+glassAbove*.83)*(1.-night);
  // Long support tubes crossing the reflected skylight, with softer
  // edges on bead-blasted alloy than on polished end caps.
  if(polishedMetal||trans){
   float glint=abs(ref.z-.375-.09*ref.y);
   env+=vec3(1.,.858,.667)*(.67+1.71*(1.-night))*exp(-glint/(.015+.24*roll*roll))*(.95-.62*roll);
  }
 }
 if(car){
  float side=abs(pos.y);
  float uplight=exp(-abs(pos.z-.601)*5.7)*smoothstep(.78,1.47,side);
  float crown=exp(-abs(pos.z-1.975)*6.)*(.5+.5*cos(pos.y*8.9));
  float light=(1.-.68*night)*sat(.38+n.z*.36-.32*n.x+.29*abs(n.y));
  ambient=vec3(1.,.718,.492)*(.098+1.89*uplight+.69*crown)+vec3(.79,.88,1.)*light*.51;
  env=mix(vec3(.152,.125,.097),env,smoothstep(.2,.69,abs(ref.y)))*(1.-night*.68);
  env+=vec3(1.,.685,.384)*1.35*exp(-abs(ref.z-.56)*18.);
 }
 if(foliage){
  base*=vec3(.93,.89,.85);
  ambient*=.76+.26*n.z;
  direct+=vec3(1.,.81,.26)*pow(sat(dot(ref,sun)),5.)*shaded*(1.-night);
 }
 // Energy partition between dielectric diffuse and conductor response.
 // GGX distribution, Schlick Fresnel and Smith visibility.
 vec3 h=normalize(v+sun);
 float nh=sat(dot(h,n)),lh=sat(dot(h,sun));
 float aa=roll*roll,aa2=aa*aa;
 float denom=nh*nh*(aa2-1.)+1.;
 float distribution=aa2/max(.000007,3.14159*denom*denom);
 float k=(roll+1.)*(roll+1.)*.125;
 float visibilityTerm=inc/(max(.0001,(nv*(1.-k)+k)*(inc*(1.-k)+k))*4.);
 vec3 f0=mix(vec3(.037),base,coat);
 vec3 F=f0+(1.-f0)*pow(1.-lh,5.);
 vec3 spec=F*min(15.,distribution*visibilityTerm)*sCol*shaded*(1.-night);
 vec3 reflected=mix(f0,max(vec3(1.-roll),f0),fres)*env*(1.-roll*.65);
 if(kind==11.||kind==12.)reflected+=vec3(.17,.175,.19)*(fres+.045)*(1.-.94*night)*(.47+pores.a);
 vec3 lit=base*(ambient*occlusion+direct*mix(occlusion,1.,.85))*(1.-.695*coat)+spec+reflected*occlusion;
 if(trans){
  // Thin dusty coating, two-sided panes, more reflective at grazing angles.
  float salt=smoothstep(.17,.39,grit+patina*.31);
  float energy=dot(env,vec3(.23,.68,.09));
  opacity=clamp(opacity*(.292+.2*sat(energy))+.485*fres+.038*salt+.174*smoothstep(.35,2.41,energy),.026,.78);
  lit=env*(.77+.54*fres)+base*.049;
  if(car){
   float outside=smoothstep(2.1,4.3,length((eye-vec3(tram,0.,1.))*vec3(.61,1.,1.)));
   // A neutral lamination and a dark perimeter keep the windows readable
   // both at seated eye height and from the platform.
   opacity=clamp(opacity+.085+outside*(.211+.154*fres),.218,.824);
   lit=mix(lit,vec3(.028,.056,.072)+env*smoothstep(-.07,.284,ref.z)*.62,.23+outside*.72);
   if(pos.x< -2.018){
    float seal=1.-smoothstep(.018,.047,min(pos.z-.592,1.954-pos.z));
    lit=mix(lit,vec3(.021,.028,.032),seal);
    opacity=mix(opacity,.967,seal);
   }
  }
  lit+=vec3(1.,.89,.69)*pow(sat(dot(ref,sun)),81.)*shaded*2.7*(1.-night);
 }
 if(trans&&paneSide!=0.&&passClip==0.&&abs(W.x-58.)<.235&&abs(geom.x)>.97){
  vec4 gp=glassVP*vec4(W,1.);
  vec2 q=.5+.5*gp.xy/gp.w;
  vec3 r=texture(paneMap,clamp(q+slope*.002,.001,.999)).rgb;
  r=.82*r*r/max(vec3(.05),1.-r*r);
  float dust=clamp(patina*.56+.52*grit,-.14,.19);
  lit=r*(1.21+dust)+vec3(.035,.041,.043);
  float light=dot(r,vec3(.218,.71,.072));
  opacity=clamp(.067+.4*fres+.14*smoothstep(.15,1.06,light)+.064*dust,.03,.65);
 }
 if(kind==2.){
  vec2 module=fract(uv),cell=floor(uv);
  float r=hash(cell+vec2(6.9,2.));
  float shade=smoothstep(.33,.67,r);
  float spandrel=smoothstep(.69,.73,module.y)*(1.-smoothstep(.938,.969,module.y));
  float seam=gridline(uv,1.4);
  // Recessed blinds and different depths behind adjacent facade panes.
  float face=dot(v,vec3(-n.y,n.x,0.));
  float inside=fract(uv.x+.24*face/max(.3,nv));
  float blind=step(.761,r)*smoothstep(1.-.79*r,.99,module.y);
  float jamb=1.-smoothstep(.02,.109,abs(inside-.333));
  float glassLight=(.54+.54*shade)*(.65+.35*module.y);
  vec3 reflectionC=env*(.51+.52*fres+.22*shaded)*glassLight;
  lit=mix(base*(.27+.61*inc*shaded)*(1.-night*.82),reflectionC,.61);
  lit*=1.-.51*spandrel-.14*jamb;
  lit+=vec3(.149,.145,.127)*blind*(1.-night)*(.91-.67*spandrel);
  lit+=vec3(.788,.725,.638)*pow(sat(dot(ref,sun)),140.)*(1.-night)*.78;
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
 vec3 physical=lit;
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
   lit+=base*(vec3(.69,.798,.94)*windowFill*.48+vec3(1.,.79,.57)*work*.34);
  }
  if(lunar)lit+=base*vec3(1.,.73,.42)*.52*pool(W,vec3(-29.54,71.03,-3.1),vec3(1.97,2.6,2.22));
  float hot=pool(W,vec3(-25.87,29.3,-2.39),vec3(2.65,3.,2.35));
  float platform=pool(W,vec3(0.,5.,2.),vec3(16.,11.,5.3));
  float greenhouse=pool(W,vec3(66.,114.,-2.),vec3(16.,12.,3.8));
  float office=pool(W,vec3(62.,77.,-1.6),vec3(16.,13.,4.2));
  float window=pool(W,vec3(-1.,61.,-.9),vec3(13.,5.5,5.));
  vec3 yellow=vec3(1.,.61,.295),neutral=vec3(.79,.79,.75);
  lit+=base*(yellow*((gallery*.57+window*.72)*(.44+night*1.29)+hot*(.93+night*1.26)*(.78-.26*n.x+.31*n.z))+neutral*(west*.61+office*mix(.39,.045,night)+greenhouse*.076+platform*(.34+.51*night)))*roof;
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
   lit=mix(lit,lit*vec3(.19,.276,.49)+base*vec3(1.,.62,.31)*local*2.18,interior);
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
  vec3 work=vec3(14.74,clamp(W.y,67.28,69.38),-2.57)-W;
  float beam=pool(W,vec3(12.32,68.98,-3.9),vec3(2.34,2.36,1.66));
  lit+=base*vec3(1.,.831,.61)*(.78*beam*sat(.59*n.z+.36-.39*n.x)+1.37*sat(dot(n,normalize(work)))*max(0.,work.z+.3)/(dot(work,work)+.55));
  if(W.z < -4.8){
   vec2 ds=(abs(W.xy-vec2(12.32,69.))-vec2(1.06,.77))/.293;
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
 if(reception>.5&&room<.5&&W.z< -4.73&&W.y>42.&&W.y<50.&&W.x> -11.&&W.x< -2.){
  vec2 p=W.xy-vec2(-7.04,46.55);
  p=vec2(-.91*p.x+.415*p.y,-.91*p.y-.415*p.x);
  vec2 a=max(abs(p+vec2(1.5,.1))-vec2(.39,.3),vec2(0.));
  vec2 b=(abs(p)-vec2(.93,.35))/.128;
  vec2 c=(abs(p-vec2(-.15,1.817))-vec2(.96,.04))/.146;
  lit*=1.-min(.62,.43*exp(-dot(a,a)*21.)+.45*exp(-dot(b,b))+.43*exp(-dot(c,c))+.17*exp(-dot(p,p)));
 }
 // Practical fill remains local and is itself occluded by furniture.
 if(!trans&&kind!=4.&&kind!=10.){
  vec3 added=lit-physical;
  float weight=interior?.78:meeting?.67:office?.78:room>.5?.79:.88;
  if(night>.5&&office)weight=1.;
  lit=physical+min(added,vec3(0.))+max(added,vec3(0.))*weight*(1.-.57*coat)*mix(occlusion,1.,.225);
  if(night>.5&&office){
   vec3 bulb=vec3(72.06,71.65,-3.63)-W;
   float lampCone=smoothstep(.05,.66,normalize(bulb).z);
   float lamp=(.111+lampCone*1.25)/(.29+dot(bulb,bulb));
   lit+=base*(vec3(1.,.605,.247)*lamp*(.34+sat(dot(n,normalize(bulb)))*.59)+vec3(.021,.039,.078)*occlusion);
   lit+=base*vec3(.136,.294,.542)*pool(W,vec3(73.,71.71,-3.39),vec3(.92,.84,.65));
  }
  if(car)lit+=base*vec3(.082,.063,.045)*occlusion;

 }
 bool galleryFloor=room<.5&&W.x> -19.6&&W.x<15.7&&W.y>61.9&&W.y<92.;
 if((interior||galleryFloor)&&polished>.5&&passClip<.5&&n.z>.83&&abs(W.z-mirrorLevel)<.03&&(kind==14.||kind==15.||kind==17.)){
  vec4 proj=mirrorVP*vec4(W,1.);
  vec2 q=.5+.5*proj.xy/proj.w;
  float ripple=noise(W.xy*15.)-.5;
  float blur=kind==14.?.0016:.005+.004*patina+.006*roll*roll;
  q+=vec2(.004,.016)*(kind==14.?ripple:grit+.39*patina);
  vec2 a=vec2(.33,.9)*blur,b=vec2(-.51,.79)*blur;
  vec3 r=texture(reflection,q).rgb*.32+.17*(texture(reflection,q-a).rgb+texture(reflection,q+a).rgb+texture(reflection,q-b).rgb+texture(reflection,q+b).rgb);
  r=.82*r*r/max(vec3(.05),1.-r*r);
  float weight=kind==14.?.47+.44*fres:(.067+.64*fres)*(.88+.41*patina)*occlusion*(kind==17.?.25:1.);
  lit=mix(lit,r,galleryFloor?.6*weight:weight);
 }
 if(kind==14.&&W.z> -4.825){
  float r=noise(W.xy*33.);
  lit=mix(lit,vec3(.38,.59,.71),.14+.14*fres)+vec3(.64,.83,1.)*(smoothstep(.73,.89,r)*.21+pow(1.-abs(dot(n,v)),3.));
 }
 if(kind==10.)lit=base*(interior?.63+shaded*.57:office?.95+1.7*night:1.06+.47*night);
 if(interior){
  // Single scattering along the view ray. Only sunlit segments of
  // the room contribute. Window bars and branches cut the shafts of light.
  if(passClip==0.&&detail>.5&&night<.5&&!trans){
   float span=min(depth,15.);
   float offset=.28+.44*hash(floor(gl_FragCoord.xy));
   vec3 a=(localSun*vec4(eye,1.)).xyz*.5+.5;
   vec3 b=(localSun*vec4(-v*span,0.)).xyz*.5;
   float sum=0.;
   int taps=detail>1.5?24:12;
   for(int i=0;i<24;i++){
    if(i>=taps)break;
    float t=(float(i)+offset)/float(taps);
    vec3 p=a+b*t;
    vec3 d=eye-v*(span*t);
    float nearWindow=max(0.,d.x-(lab?50.3:-39.6));
    float falloff=exp(-.205*nearWindow);
    if(abs(p.x-.5)<.499&&abs(p.y-.5)<.499)sum+=texture(localDepth,p)*falloff;
   }
   float scattering=span*sum/float(taps)*(.015+.034*pow(sat(dot(-v,sun)),3.));
   lit+=vec3(1.,.826,.609)*scattering;
  }
  lit*=vec3(1.037,.997,.957);
  lit+=vec3(.905,.847,.795)*min(.073,pow(depth*.0149,2.12))*(1.-night);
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
 c*=1.-.042*min(7.,ao);
 if(bloom>.0){
  vec3 glow=vec3(0.);
  for(int i=0;i<6;i++){
   float t=float(i)*1.0472;
   glow+=max(vec3(0.),textureLod(imageTex,st+vec2(cos(t),sin(t))*px*7.,3.).rgb-.655);
  }
  vec3 spread=textureLod(imageTex,st,5.).rgb;
  c+=(glow*.106+max(spread-.585,vec3(0.))*.207)*bloom;
 }
 // Gentle S response with a toe above zero and headroom in the whites.
 c=clamp(c,0.,1.);
 c=mix(c,smoothstep(vec3(.015),vec3(.951),c),.41);
 c=mix(vec3(lum(c)),c,1.026);
 c=c*.996+.022;
 c+=vec3(.004,.002,-.006)*(1.-night);
 vec2 p=st-.5;
 c*=1.024-.314*dot(p,p);
 float grain=fract(52.982*fract(dot(gl_FragCoord.xy,vec2(.06711,.005837))));
 frag=vec4(c+(grain-.5)*.017,1.);
}`;
