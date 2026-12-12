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
opening('gardenW','温室西门',[54.15,123.975,-4.86],1,2.50,2.68,-.32,-1);
opening('gardenN','温室北门',[55.725,126.35,-4.86],0,2.21,2.72,.25,1);
opening('hall','科普馆正门',[0,62,-4.86],0,3.32,2.89,.19);
opening('hallW','科普馆西门',[-13,62,-4.86],0,2.2,2.89,.19);
opening('meeting','二层会议室',[5.61,66.6,-.848],0,1.16,2.21,.18,1,'marine');
opening('moon','小展厅南门',[-30.25,57,-4.86],0,2.34,2.42,.24,0,'blue');
opening('moonN','小展厅北门',[-25.65,73,-4.86],0,3.64,2.42,.24,-1);
opening('lift1','直达梯 · 一层',[46,61.84,-4.86],0,2.3,2.3,-.17,0,'glazed','campus',0);
opening('lift7','直达梯 · 七层',[46,61.84,20.98],0,2.3,2.29,-.17,0,'glazed','campus',25.84);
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
 return ease((2.22-dist)/1.32);
}
function pose(o,s,eye){
 if(o.group==='lift')return [0,0,s.lift||0];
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
  const {id,xyz,size,side,width:w,height:h,offset:d,finish,axis}=p;
  const opaque=finish!=='glazed',frame=finish==='wood'?oak:finish==='ochre'?yellow:opaque?blue:black;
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
   if(finish==='marine'){
    // Annular pane between a cut opening in two solid skins. No opaque disc behind it.
    const z=1.52,R=.236,B=.32;
    for(const a of [-1,1]){
     shape(b,u+a*(L/2+B)/2,d,z,L/2-B,.056,2*B);
     b.grid(56,1,(t,v)=>{
      const c=cos(t*TAU),s=sin(t*TAU),r=v?B/max(abs(c),abs(s)):R;
      return xyz(u+r*c,d+a*.028,z+r*s);
     });
     inlay.grid(56,1,(t,v)=>xyz(u+(R-.015+.041*v)*cos(t*TAU),d+a*.034,z+(R-.015+.041*v)*sin(t*TAU)));
    }
    b.grid(56,1,(t,v)=>xyz(u+R*cos(TAU*t),d+.056*(v-.5),z+R*sin(TAU*t)));
    g.grid(56,1,(t,v)=>xyz(u+R*v*cos(TAU*t),d,z+R*v*sin(TAU*t)));
    for(const [lo,hi] of [[bottom,z-B],[z+B,top]])shape(b,u,d,(lo+hi)/2,L-.125,.056,hi-lo);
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
   if(opaque){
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
