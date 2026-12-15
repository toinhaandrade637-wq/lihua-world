// All thresholds have a centre, a tangent (X or Y), a finished clear width and a
// separate plane for sliding leaves. An open leaf remains physically on its rail.
const passages={};
function opening(id,label,origin,axis,width,height,offset,side=0,finish='glazed',place='campus',lift=null){
 const p={id,label,origin,axis,width,height,offset,side,finish,place,lift};
 p.xyz=(u,d,z)=>plus(origin,axis?[d,u,z]:[u,d,z]);
 p.size=(w,b,h)=>axis?[b,w,h]:[w,b,h];
 p.sides=side?[side]:[-1,1];
 p.travel=width/(side?1:2)+.043;
 passages[id]=p;
}
opening('studio','科研办公室',[58.09,76,-4.838],1,1.88,2.32,-.263,0,'blue');
opening('schedule','排班室',[60.7,77.975,-4.838],0,1.28,2.22,-.16,1,'wood');
opening('south','科研楼南门',[53,65,-4.845],0,3.24,3.08,-.19);
opening('north','科研楼北门',[53.65,89,-4.845],0,2.44,2.41,.23);
opening('labDoor','温室员工入口',[56.05,103.15,-4.86],0,2.36,2.4,-.26,1,'blue');
opening('farmDoor','仿真火星农场',[58,115,-4.848],1,1.99,2.29,-.186);
opening('isolation','温室隔离区',[77,116.1667,-4.848],1,2.154,2.246,.188);
opening('gardenW','温室西门',[54.15,123.975,-4.86],1,2.50,2.68,-.32,-1);
opening('gardenN','温室北门',[55.725,126.35,-4.86],0,2.21,2.72,.25,1);
opening('hall','科普馆正门',[0,62,-4.86],0,3.32,2.89,.19);
opening('hallW','科普馆西门',[-13,62,-4.86],0,2.2,2.89,.19);
opening('prep','二层布展工作间',[13.795,85.98,-.86],0,1.264,2.21,-.19);
opening('meeting','二层会议室',[5.61,66.6,-.848],0,1.30,2.29,0,1,'pocket');
opening('moon','小展厅南门',[-30.25,57,-4.86],0,2.34,2.42,.24,0,'blue');
opening('moonN','小展厅北门',[-25.65,73,-4.86],0,3.64,2.42,.24,-1);
opening('lift1','楼内电梯 · 一层',[49.1,75.90,-4.86],0,1.82,2.28,-.17,0,'elevator','campus',0);
opening('lift7','楼内电梯 · 七层',[49.1,75.90,20.98],0,1.82,2.28,-.17,0,'elevator','campus',25.84);
opening('home','住宅入户',[4.88,1.16,0],1,1.16,2.25,.159,1,'ochre','home');
opening('past','老家入户',[3.37,-.075,0],0,1.02,2.19,-.159,1,'wood','past');
opening('school','教室后门',[6.35,8.68,0],0,1.13,2.22,.16,-1,'wood','school');
const roomFor=k=>k.startsWith('home')?'home':k.endsWith('classroom')?'school':k.startsWith('child')?'past':'campus';
const doorList=k=>Object.values(passages).filter(d=>d.place===roomFor(k));
function proximity(p,eye){
 const v=minus(eye,p.origin);
 return hypot(max(0,abs(v[p.axis])-p.width/2),v[1-p.axis]-p.offset,max(0,-v[2],v[2]-p.height));
}
function doorFraction(p,s,eye){
 if(p.lift!==null && abs(p.lift-(s.lift||0))>.025)return 0;

 const dist=proximity(p,eye);
 if(dist<.42)return 1;
 if(s.doors?.[p.id]!==undefined)return s.doors[p.id];
 if(p.lift!==null)return ease((2.82-dist)/1.27);
 if(p.id==='meeting')return ease((1.68-dist)/.94);
 return ease((2.22-dist)/1.32);
}
function pose(o,s,eye){
 if(o.group==='lift'){
  const h=s.lift||0;
  if(o.move==='levelBar')return [0,0,h+.62*h/25.84];
  if(!o.move?.startsWith('carGate/'))return [0,0,h];
  const [,sign,row]=o.move.split('/'),p=h<13?passages.lift1:passages.lift7;
  // Interlocking panels stack behind the return, within the cab width.
  return [sign*(.923-.13*row)*doorFraction(p,s,eye),0,h];
 }
 if(!o.move?.startsWith('leaf/'))return motion(o.move,s.time??18);
 const [,key,side]=o.move.split('/'),p=passages[key];
 const delta=[0,0,0];delta[p.axis]=p.travel*(+side)*doorFraction(p,s,eye);
 return delta;
}
function installPassages(place,put){
 const black=paint('recessed track',0x203541,0,.38,.54),blue=paint('midnight blue enamel',0x345468,0,.34,.34);
 const anodized=paint('extruded champagne',0xcead83,0,.33,.72);
 const oak=paint('white oak',0xc1986e,8,.48,.05),yellow=paint('mustard enamel',0xe3b459,0,.34,.18);
 const seal=paint('silicone',0x182932),stripe=paint('safety frit',0xe9e6d7,0,.47,0);
 const transparent=paint('sliding glass',0xa5cede,1,.15,.11,.39);
 for(const p of Object.values(passages).filter(p=>p.place===place)){
  if(p.id==='meeting'){meetingPocket(p,put);continue}
  const {id,xyz,size,side,width:w,height:h,offset:d,finish,axis}=p;
  const opaque=finish!=='glazed',frame=id==='farmDoor'||id==='isolation'?inox:id==='moon'||id==='labDoor'?oxide:finish==='elevator'?midnight:finish==='wood'?oak:finish==='ochre'?yellow:opaque?blue:black;
  const facade=place!=='campus',sg=Math.sign(d);
  const shape=(s,u,b,z,a,l,t)=>s.box(xyz(u,b,z),size(a,l,t));
  const set=(key,s,m,move='')=>put(id+' / '+key,s,m,'rooms',facade,0,move);
  const jamb=new Shape(),track=new Shape(),guide=new Shape(),strip=new Shape();
  const railLength=w+2*(p.side?.5:1)*p.travel;
  const mid=p.side*p.travel/2;
  shape(track,mid,d,h+.069,railLength+.08,.146,.145);
  shape(jamb,0,d*.28,h+.029,w+.14,abs(d)+.09,.062);
  shape(guide,mid,d+.075*sg,h+.051,railLength-.06,.006,.012);
  for(const a of [-1,1]){
   shape(jamb,a*(w/2+.029),0,h/2,.058,2*abs(d)-.096,h);
   shape(guide,a*(w/2+.018),d-sg*.045,h/2,.029,.014,h);
   shape(strip,a*(w/2+.03),d*.15,h/2,.009,abs(d)*1.23,h);
  }
  shape(guide,0,0,.002,w,.155,.006);
  shape(strip,0,d+.075*sg,h+.085,.44,.012,.014);
  set('jamb',jamb,frame);set('top rail',track,black);set('sill and reveal',guide,anodized);set('indicator',strip,ice);
  if(['south','hall','hallW'].includes(id)){
   const reach={south:3.724,hall:3.50,hallW:2.30}[id];
   const fixed=new Shape(),stile=new Shape(),etch=new Shape();
   for(let a of [-1,1]){
    const l=reach-w/2-.05,u=a*(w/2+.05+l/2);
    shape(fixed,u,0,h/2,l,.028,h);shape(stile,a*(reach-.02),0,h/2,.092,.163,h);
    shape(stile,u,0,.085,l,.122,.17);shape(stile,u,0,h-.04,l,.122,.08);
    shape(etch,u,0,1.08,l,.031,.045);
   }
   if(id==='south'){
    shape(fixed,0,0,3.37,7.41,.03,.58);
    shape(stile,0,0,3.62,7.45,.18,.096);shape(stile,0,0,h+.035,7.44,.16,.07);
    for(const a of [-1,1])shape(stile,a*3.68,0,3.37,.1,.19,.58);
   }
   set('sidelights',fixed,transparent);set('sidelight frames',stile,black);set('sidelight frit',etch,stripe);
  }
  for(const sign of p.sides){
   const m='leaf/'+id+'/'+sign,L=side?w+.044:w/2+.022,u=side?0:sign*(L/2+.001);
   const b=new Shape(),g=new Shape(),edge=new Shape(),inlay=new Shape(),pull=new Shape();
   const bottom=opaque?.88:.149,top=h-.085;
   for(const a of [-1,1])shape(b,u+a*(L/2-.032),d,h/2,.064,.058,h-.016);
   shape(b,u,d,(bottom+.013)/2,L-.124,.054,bottom-.013);
   shape(b,u,d,h-.045,L-.124,.058,.09);
   shape(edge,u-sign*(L/2-.004),d,h/2,.009,.061,h-.016);
   if(finish==='elevator'){
    shape(b,u,d,(top+bottom)/2,L-.126,.055,top-bottom);
    shape(inlay,u+sign*(L*.5-.09),d,h/2,.012,.061,h-.098);
   }else if(id==='moon'||id==='labDoor'){
    const zc=1.53,r=.265,bw=r+.035;
    for(let s of [-1,1]){
     shape(b,u+s*(L/2+bw)/2,d,zc,L/2-bw,.052,bw*2);
     shape(pull,u,d+s*.082,.913,L-.158,.041,.037);
    }
    shape(b,u,d,(bottom+zc-bw)/2,L,.052,zc-bw-bottom);
    shape(b,u,d,(top+zc+bw)/2,L,.052,top-zc-bw);
    const point=(a,R,depth)=>xyz(u+cos(a)*R,d+depth,zc+sin(a)*R);
    g.grid(48,1,(t,v)=>point(t*TAU,r*v,0));
    for(const s of [-1,1]){
     b.grid(48,1,(t,v)=>{
      const a=t*TAU;
      return point(a,mix(r,bw/max(abs(cos(a)),abs(sin(a))),v),s*.026);
     });
     pull.grid(48,1,(t,v)=>point(t*TAU,r+.032*v,s*.039));
    }
    edge.grid(48,1,(t,v)=>point(t*TAU,r,.081*(v-.5)));
   }else if(finish==='ochre'){
    shape(b,u,d,(top+bottom)/2,L-.128,.055,top-bottom);
    shape(inlay,u,d,1.03,L,.06,.019);
   }else{
    const rail=opaque?.164:.064,span=L-2*rail;
    if(opaque)for(let a of [-1,1])shape(b,u+a*(L/2-.114),d,(top+bottom)/2,.10,.053,top-bottom);
    shape(g,u,d,(bottom+top)/2,span,.018,top-bottom);
    shape(inlay,u,d,bottom+.013,L-.126,.062,.026);
    for(const z of [1.08,1.14])shape(inlay,u,d,z,span,.024,z===1.08?.037:.011);
    if(opaque)shape(b,u,d,top-.094,L-.124,.056,.19);
   }
   if(opaque&&finish!=='elevator'){
    const handle=u-sign*(L*.5-.104);
    for(const a of [-1,1]){
     shape(edge,handle,d+a*.03,1.06,.055,.006,.405);
     shape(pull,handle,d+a*.035,1.06,.022,.009,.337);
    }
   }
   const add=(key,s,mat)=>set(key+' '+sign,s,mat,m);
   add('leaf',b,frame);add('pane',g,transparent);add('seal',edge,seal);
   add('pull',pull,anodized);add('band',inlay,opaque?anodized:stripe);
  }
 }
}

// The meeting-room door slides into the hollow right portion of the partition.
// Neither face has a surface-mounted housing. The porthole is an actual cutout.
function meetingPocket(p,put){
 const {xyz,size,width:w,height:h}=p;
 const navy=paint('navy anodized leaf',0x224460,0,.39,.36),nickel=paint('nickel reveal',0xc4c7c4,0,.31,.61);
 const wall=new Shape(),frame=new Shape(),gasket=new Shape(),strip=new Shape(),oat=new Shape();
 const leaf=new Shape(),seal=new Shape(),satin=new Shape(),golden=new Shape(),pane=new Shape();
 const box=(s,u,d,z,W,D,H)=>s.box(xyz(u,d,z),size(W,D,H));
 const add=(label,s,m,moves=false)=>put('meeting / '+label,s,m,'rooms',false,0,moves?'leaf/meeting/1':'');
 const a=w/2,lo=-4.12,hi=5.045,stop=a+p.travel+.115;
 const panel=(u,v,d,D)=>box(wall,(u+v)/2,d,1.574,v-u,D,3.148);
 panel(lo,-a-.042,0,.222);panel(stop,hi,0,.222);
 for(const side of [-1,1]){
  panel(a+.042,stop,side*.088,.046);
  box(frame,a+.022,side*.093,h/2,.044,.082,h+.025);
  box(gasket,a+.023,side*.0505,h/2,.029,.011,h);
  box(oat,-a-.045,side*.121,1.021,.014,.028,1.998);
 }
 box(wall,(stop-a)/2,0,(3.148+h+.062)/2,stop+a+.09,.222,3.148-h-.062);
 box(frame,-a-.021,0,h/2,.042,.24,h);
 box(frame,p.travel/2,0,h+.033,w+p.travel+.085,.113,.061);
 box(gasket,-a-.008,0,h/2,.014,.112,h);
 box(frame,0,0,.002,w,.23,.004);
 for(const s of [-1,1]){
  const r=.16;
  function edge(u,t,d){
   const ang=PI*.5*u,R=r+.082*t;
   return xyz(s*(a-r+R*cos(ang)),d,h-r+R*sin(ang));
  }
  for(const sign of [-1,1]){
   frame.grid(24,1,(u,v)=>edge(u,0,sign*(.056+.107*v)));
   frame.grid(24,1,(u,v)=>edge(u,v,.163*sign));
   // The curved jamb returns into each wall face, leaving a central track.
   frame.grid(24,1,(u,v)=>edge(u,v,.057*sign));
   box(frame,s*(a+.041),.14*sign,(h-r)/2,.082,.046,h-r);
   box(frame,0,.14*sign,h+.04,w-2*r,.046,.08);
   box(gasket,s*(a+.077),.165*sign,(h-r)/2,.011,.009,h-r);
  }
  box(strip,0,.166*s,h+.029,.48,.007,.009);
  box(frame,-a-.217,s*.134,1.171,.153,.036,.31);
  box(gasket,-a-.217,s*.157,1.171,.126,.014,.282);
  box(strip,-a-.217,s*.166,1.232,.072,.006,.013);
 }
 add('pocket partition',wall,paint('warm ash plaster',0xddd6c9,0,.89,.02));
 add('rounded jamb',frame,nickel);add('track seals',gasket,inset);add('reader',strip,ice);add('marker',oat,bronze);
 const b=w/2+.019,windowZ=1.548,R=.239,B=.354;
 for(const s of [-1,1]){
  box(leaf,s*(b+B)/2,0,windowZ,b-B,.06,B*2);
  box(seal,s*(b-.006),0,h/2,.013,.062,h-.026);
  leaf.grid(64,1,(u,v)=>{
   let c=cos(u*TAU),t=sin(u*TAU),r=v?B/max(abs(c),abs(t)):R;
   return xyz(c*r,.03*s,windowZ+t*r);
  });
  for(const [u,v]of [[.015,windowZ-B],[windowZ+B,h-.008]])if(s===1)box(leaf,0,0,(u+v)/2,b*2,.06,v-u);
  const rim=(m,r0,r1,z0,z1)=>m.grid(76,1,(u,v)=>{
   const r=mix(r0,r1,v);return xyz(r*cos(TAU*u),s*mix(z0,z1,v),windowZ+r*sin(TAU*u));
  });
  rim(seal,.237,.309,.031,.031);
  rim(satin,.239,.252,.016,.042);rim(satin,.252,.292,.042,.042);
  rim(satin,.292,.302,.042,.032);rim(seal,.219,.239,.021,.021);
  rim(golden,.233,.239,.023,.023);
  box(seal,-b+.123,s*.031,1.035,.067,.005,.351);
  box(satin,-b+.123,s*.038,1.035,.033,.011,.294);
  box(satin,0,s*.031,.109,b*2-.056,.004,.129);
  box(golden,-b+.121,s*.033,1.293,.058,.006,.015);
 }
 satin.grid(72,1,(u,v)=>xyz(R*cos(u*TAU),.059*(v-.5),windowZ+R*sin(u*TAU)));
 pane.grid(72,1,(u,v)=>xyz(R*v*cos(TAU*u),0,windowZ+R*v*sin(u*TAU)));
 add('navy leaf',leaf,navy,true);add('flush hardware',satin,nickel,true);
 add('porthole seal',seal,inset,true);add('alignment tab',golden,bronze,true);
 add('porthole pane',pane,paint('smoked porthole',0x7daac3,1,.13,.17,.52),true);
}
