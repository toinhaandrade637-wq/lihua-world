// Compare actual moving meshes on both sides of the opening. A through-route
// alone cannot distinguish a working door from an unmodelled hole.
function inspectDoors(k,models,hit,report){
 const check=(p,ok,why)=>{
  if(!ok){
   report.errors++;
   console.error(k,p.id,why);
   (report.openings[p.id].errors??=[]).push([k,why]);
  }
 };
 for(const p of doorList(k)){
  const entry=report.openings[p.id]??={name:p.label,clear:[p.width,p.height],phases:0};
  const leaves=models.filter(o=>o.move?.startsWith('leaf/'+p.id+'/'));
  const shut=makeProbe(leaves.map(o=>translateNode(o,pose(o,{lift:p.lift},p.xyz(0,-4,1.62)))));
  const delta=p.size(0,.15,0);
  let closed=0;
  for(const u of [-.45,-.24,-.075,.075,.24,.45])for(const h of [.09,.62,1.36,1.63,p.height-.06]){
   const origin=p.xyz(u*p.width,p.offset-.075,h);
   if(shut(...origin,...delta)||shut(...plus(origin,delta),...times(delta,-1)))closed++;
  }
  check(p,closed===30,'closed '+closed+'/30');
  check(p,leaves.length>0&&p.sides.every(sign=>leaves.some(o=>o.move.endsWith('/'+sign))),'missing leaf');
  for(const direction of [-1,1]){
   const a=p.xyz(0,-direction*.7,0),b=p.xyz(0,direction*.7,0);
   const q=checkPath(hit,[a,b],.29,1.92);
   check(p,!Object.keys(q.fail).length,'blocked '+direction+' '+JSON.stringify(q.fail));
  }
  if(p.lift!==null){
   const car=models.filter(o=>o.group==='lift');
   for(const dz of [0,4,12.92,21.13,25.84]){
    const state={lift:dz},eye=[46,63.1,dz-4.86+1.62];
    const carHit=makeProbe(car.map(o=>translateNode(o,pose(o,state,eye))));
    check(p,!!carHit(46,63.1,dz-4.78,0,0,-.15)&&!carHit(46,63.1,dz-4.62,0,0,1.72),'cabin '+dz);
    check(p,doorFraction(p,state,p.xyz(0,0,1.6))===(p.lift===dz?1:0),'misaligned stop '+dz);
   }
  }
  entry.phases++;
 }
}
