// Ground plane uses metres, the blue army advances towards negative Z.
export const rocks=[
  [-14,17,5,5],[14,17,5,4],[-14,-17,5,4],[14,-17,5,5],
  [-32,7,4,5],[32,-7,4,5],[-32,-29,4.6,5.5],[32,29,4.6,5.5],
  [-29,32,3.4,3],[29,-32,3.4,3],[-7,0,2.1,2],[7,0,2.1,2]
].map(([x,z,r,h])=>({x,z,r,h}))
// hp, speed, radius, height, range, damage, fire interval, magazine, price, build time
const rows={
  assault:[190,9,.62,2.1,17,13,.105,32,75,4],
  engineer:[220,8,.64,2.1,16,16,.14,26,90,5],
  heavy:[330,6.6,.74,2.2,20,21,.145,50,120,6],
  tank:[600,5.8,1.85,2.4,24,92,1.45,5,185,9],
  drone:[105,10,.85,4.2,18,10,.24,35,95,5],
  hq:[2000,0,5,7,0,0,1,0,0,0],
  power:[460,0,3.2,7,0,0,1,0,0,0],
  tower:[650,0,2,4,26,48,.39,0,140,6],
  barracks:[620,0,3.5,4,0,0,1,0,115,5],
  factory:[800,0,3.5,5,0,0,1,0,160,6]
}
export const kinds=Object.keys(rows)
export const spec=Object.fromEntries(kinds.map(k=>{
  const [max,speed,r,h,range,power,period,clip,cost,build]=rows[k]
  return [k,{max,speed,r,h,range,power,period,clip,cost,build}]
}))
export const slots={hq:[0,53],power:[-26,48],barracks:[12,47],factory:[-12,47],tower:[7,32],guard:[-7,32]}
export const dist=(a,b)=>Math.hypot(a.x-b.x,a.z-b.z)
export const clamp=(n,a,b)=>Math.min(b,Math.max(a,n))
export const dir=(a,b)=>Math.atan2(b.x-a.x,a.z-b.z)
export const live=u=>u&&u.hp>0
export const inRange=(a,b)=>dist(a,b)<a.range+b.r
const spot=(x,z)=>({x,z})
export function slide(p,blocks,gap=p.r){
  for(let pass=0;pass<2;pass++){
    for(const b of blocks){
      if(b===p||b.hp<=0)continue
      const d=dist(p,b),t=b.r+gap+.08
      if(d<t){p.x=b.x+t*(d?(p.x-b.x)/d:1);p.z=b.z+t*(d?(p.z-b.z)/d:0)}
    }
    p.x=clamp(p.x,-43+gap,43-gap);p.z=clamp(p.z,-62+gap,62-gap)
  }
  return p
}
export function clear(a,b,blocks,pad=0){
  const dx=b.x-a.x,dz=b.z-a.z,len=dx*dx+dz*dz||1
  for(const c of blocks){
    if(c===a||c===b||c.hp<=0)continue
    const t=clamp(((c.x-a.x)*dx+(c.z-a.z)*dz)/len,0,1)
    if((a.x+t*dx-c.x)**2+(a.z+t*dz-c.z)**2<(c.r+pad)**2)return false
  }
  return true
}
// A small visibility graph cached for each chassis clearance; rebuild on construction.
function route(s,u,to){
  const gap=u.r>1?1.85:.75
  const dest=slide({...to},s.blocks,gap+.2)
  if(clear(u,dest,s.blocks,gap))return [dest]
  if(!s.paths.has(gap)){
    const nodes=[]
    for(const c of s.blocks){
      for(let i=0;i<10;i++){
        const a=i*Math.PI/5,d=(c.r+gap+.25)*1.06
        const n=spot(c.x+Math.cos(a)*d,c.z+Math.sin(a)*d)
        if(Math.abs(n.x)<43-gap&&Math.abs(n.z)<62-gap&&clear(n,n,s.blocks,gap+.05))nodes.push(n)
      }
    }
    for(const n of nodes)n.links=nodes.filter(m=>m!==n&&clear(n,m,s.blocks,gap))
    s.paths.set(gap,nodes)
  }
  const nodes=s.paths.get(gap), open=new Set(),cost=new Map(),prev=new Map()
  for(const n of nodes)if(clear(u,n,s.blocks,gap-.18)){open.add(n);cost.set(n,dist(u,n))}
  while(open.size){
    let n,score=Infinity
    for(const t of open){const f=cost.get(t)+dist(t,dest);if(f<score){n=t;score=f}}
    if(clear(n,dest,s.blocks,gap)){
      const path=[dest]
      while(n){path.unshift(n);n=prev.get(n)}
      return path
    }
    open.delete(n)
    for(const m of n.links){
      const next=cost.get(n)+dist(n,m)
      if(next<(cost.get(m)??Infinity)){open.add(m);prev.set(m,n);cost.set(m,next)}
    }
  }
  return [dest]
}
function emit(s,type,u,v,value){s.events.push({type,u,v,value})}
function spawn(s,kind,team,x,z,slot){
  const data=spec[kind]
  const u={...data,kind,team,x,z,slot,id:s.serial++,hp:data.max,yaw:team?Math.PI:0,
    fire:0,ammo:data.clip,reload:0,q:0,buff:0,flash:0,walk:0,path:[],rise:0,vy:0}
  if(u.speed)slide(u,s.blocks)
  else {s.blocks.push(u);s.paths.clear()}
  s.units.push(u)
  return u
}
export const building=(s,t,k)=>s.units.find(u=>u.team===t&&u.slot===k&&live(u))
function addBase(s,k,t){
  const sign=t?-1:1,[x,z]=slots[k]
  return spawn(s,k==='guard'?'tower':k,t,x*sign,z*sign,k)
}
export function match(hard=false){
  const s={t:0,hard,serial:0,units:[],blocks:[...rocks],paths:new Map(),events:[],shots:[],coins:[420,320],
    blackout:[0,0],grenade:0,strike:28,score:0,queue:[],wave:0,next:22,over:null,
    posts:[-1,1].map(sign=>({x:22*sign,z:0,owner:-1,progress:0})),income:[5,5]}
  for(const team of [0,1]){
    const sign=team?-1:1
    for(const k of ['hq','power','tower','barracks',...(team?['factory','guard']:[])])addBase(s,k,team)
    for(const [k,x,z] of [['assault',-5,22],['engineer',-9,25],['heavy',4,23],['tank',0,27],['tank',-5,29]]){
      const u=spawn(s,k,team,x*sign,z*sign)
      if(team){u.home=spot(u.x,u.z);u.yaw=Math.PI}
    }
  }
  if(hard){
    spawn(s,'heavy',1,31,-43)
    spawn(s,'drone',1,20,-47)
  }
  return s
}
export function issue(s,units,point,focus=null){
  const cols=Math.ceil(Math.sqrt(units.length))
  units.forEach((u,i)=>{
    const x=point.x+(i%cols-(cols-1)/2)*4,z=point.z+Math.floor(i/cols)*4*(u.team?-1:1)
    u.dest=spot(x,z);u.focus=focus;u.path=route(s,u,u.dest);u.travel=0;u.checkpoint=spot(u.x,u.z)
  })
}
export const isHidden=u=>u.kind==='assault'&&u.buff>0
export function purchase(s,k,team=0){
  const data=spec[k==='guard'?'tower':k]
  if(s.over!==null||!data)return 'invalid'
  if(!data.speed&&(building(s,team,k)||s.queue.some(q=>q.kind===k&&q.team===team)))return 'exists'
  if(data.speed){
    const factory=k==='tank'||k==='drone'
    if(!building(s,team,factory?'factory':'barracks'))return factory?'factory':'barracks'
    if(s.units.filter(u=>u.team===team&&u.speed).length+s.queue.filter(q=>q.team===team&&spec[q.kind]?.speed).length>=22)return 'limit'
  }
  if(s.coins[team]<data.cost)return 'funds'
  if(s.queue.filter(q=>q.team===team).length>=4)return 'full'
  s.coins[team]-=data.cost;s.queue.push({team,kind:k,time:data.build,total:data.build})
  return 'ok'
}
export const repairRadius=16
export function ability(s,u){
  if(u.q>0)return
  u.q=16
  if(u.kind==='engineer'){
    const restored=[]
    for(const v of s.units){
      if(v.team!==u.team||dist(v,u)>=repairRadius)continue
      const before=v.hp
      v.hp=Math.min(v.max,v.hp+(v.speed?160:280))
      if(v.hp>before)restored.push(v)
    }
    emit(s,'skill',u,null,restored)
  }else{
    u.buff=6
    emit(s,'skill',u)
  }
}
export function hurt(s,u,n,from,crit=false){
  if(!live(u)||from?.team===u.team||s.over!==null)return
  if(u.kind==='heavy'&&u.buff>0)n*=.22
  if(u.kind==='hq'&&!s.blackout[u.team])n*=.26
  u.hp=Math.max(0,u.hp-n);u.flash=.15
  if(from&&from===s.player)emit(s,'hit',u,from,u.hp===0?'kill':crit?'head':'hit')
  if(u===s.player)emit(s,'hurt',u,from)
  if(u.team===1&&u.kind==='power'&&!s.alert){
    s.alert=s.t+(s.hard?1.5:4.5)
  }
  if(u.hp)return
  emit(s,'blast',u)
  if(u.team){s.score++;s.coins[0]+=u.speed?20:60}
  if(!u.speed){
    s.blocks=s.blocks.filter(b=>b!==u);s.paths.clear()
    if(u.kind==='power'){s.blackout[u.team]=32;emit(s,'blackout',u)}
    if(u.kind==='hq'){s.over=1-u.team;emit(s,s.over?'defeat':'victory',u)}
  }
}
export function reload(u){
  if(!u.reload&&u.ammo<u.clip)u.reload=u.kind==='tank'?2.4:1.55
}
export function shoot(s,u,target,at,crit=false){
  if(u.fire>0||u.reload>0||!live(u)||s.over!==null)return false
  if(u.speed&&!u.ammo){reload(u);return false}
  const controlled=u===s.player
  if(u.speed)u.ammo--
  if(isHidden(u))u.buff=0
  u.fire=u.period*(u.buff>0&&['tank','drone'].includes(u.kind)?.48:1)
  emit(s,'shot',u,at)
  const power=u.power*(controlled?1.75:1)*(crit?1.7:1)
  if(controlled&&dist(u,at)>u.range*1.8)target=null
  if(target)hurt(s,target,power,u,crit)
  if(u.kind==='tank'&&(!controlled||dist(u,at)<=u.range*1.8)){
    for(const v of s.units)if(v!==target&&v.team!==u.team&&dist(at,v)<4)hurt(s,v,power*.4,u)
  }
  if(!u.ammo&&u.speed)reload(u)
  return true
}
export function strike(s,at,air=false){
  if(air?s.strike>0:!s.player||s.grenade>0)return
  if(air)s.strike=47;else s.grenade=9
  const from=s.player||building(s,0,'hq')
  s.shots.push({from,at,air,time:air?1.75:.8,total:air?1.75:.8})
  emit(s,'grenade',from,at)
}

function reinforce(s,t,k){
  const base=building(s,t,k==='tank'||k==='drone'?'factory':'barracks')||building(s,t,'hq')
  const u=spawn(s,k,t,base.x,base.z+(t?7:-7))
  if(t)u.home=spot(u.x,u.z)
  return u
}
function economy(s,dt){
  for(const t of [0,1]){
    const captured=s.posts.filter(p=>p.owner===t).length
    s.income[t]=(s.blackout[t]>0?2:5)+captured*4+(s.hard&&t?2:0)
    s.coins[t]+=s.income[t]*dt
    if(s.blackout[t]>0){
      const n=s.blackout[t]-=dt
      if(n<=3&&n+dt>3)emit(s,'warning',building(s,t,'hq'),null,'power')
      if(n<=0){s.blackout[t]=0;emit(s,'restore',addBase(s,'power',t))}
    }
  }
  for(const q of [...s.queue]){
    q.time-=dt
    if(q.time>0)continue
    const {kind:k,team:t}=q
    const u=spec[k]?.speed?reinforce(s,t,k):addBase(s,k,t)
    s.queue.splice(s.queue.indexOf(q),1)
    if(!t)emit(s,'ready',u)
  }
  for(const p of s.posts){
    const blue=s.units.some(u=>u.speed&&!u.team&&dist(p,u)<6)
    const red=s.units.some(u=>u.speed&&u.team&&dist(p,u)<6)
    if(blue!==red){
      p.progress=clamp(p.progress+dt*(blue?1:-1)/4,-1,1)
      const owner=p.progress===1?0:p.progress===-1?1:-1
      if(owner!==-1&&owner!==p.owner){p.owner=owner;emit(s,'capture',p)}
    }
  }
  const hasArmy=t=>s.units.some(u=>u.team===t&&u.speed&&live(u))
  if(!hasArmy(0)&&!s.queue.some(q=>!q.team&&spec[q.kind]?.speed)){
    s.queue.push({team:0,kind:'assault',time:5,total:5})
  }
  if(s.alert&&s.t>=s.alert){
    s.alert=Infinity
    const defenders=s.units.filter(u=>u.team&&u.speed&&live(u)&&!u.sent)
      .sort((a,b)=>dist(a,spot(22,-45))-dist(b,spot(22,-45)))
      .slice(0,s.hard?5:2)
    issue(s,defenders,spot(21,-48))
    for(const u of defenders)u.defendUntil=s.t+22
  }
  if(s.t>=s.next){
    s.wave++
    const ready=s.units.filter(u=>u.team&&u.speed&&live(u)&&!u.dest&&!u.sent&&!(u.defendUntil>s.t))
    const target=building(s,0,'hq')
    const bias=s.wave%3
    const count=Math.min(ready.length,2+Math.floor(s.wave/2)+(s.hard?1:0))
    for(const [i,u] of ready.slice(0,count).entries()){
      u.sent=true
      const post=s.posts[(s.wave+i)%2]
      if(i===0&&post.owner!==1){issue(s,[u],post);u.post=post}
      else if(target){
        const flank=bias===0&&i===1&&building(s,0,'power')
        issue(s,[u],flank||target,flank||target)
      }
    }
    for(const k of ['factory','barracks','tower','guard'])if(!building(s,1,k))purchase(s,k,1)
    const order=['tank','assault',s.wave%2?'drone':'heavy','engineer']
    for(const k of order.slice(0,s.hard?4:3))purchase(s,k,1)
    s.next=s.t+(s.hard?21:28)
    emit(s,'warning',target,null,'wave')
  }
}
function agent(s,u,dt){
  if(u.speed&&u.vy){u.vy-=18*dt;u.rise=Math.max(0,u.rise+u.vy*dt);if(!u.rise)u.vy=0}
  if(!u.range||(u.kind==='tower'&&s.blackout[u.team]>0))return
  if(!live(u.focus))u.focus=null
  if(u.post&&u.post.owner===1){
    u.post=null
    const hq=building(s,0,'hq')
    if(hq)issue(s,[u],hq,hq)
  }
  const visible=v=>live(v)&&!isHidden(v)&&inRange(u,v)&&(u.kind==='drone'||clear(u,v,s.blocks))
  let target=visible(u.focus)?u.focus:null
  if(!target){
    let best=Infinity
    for(const v of s.units){
      if(v.team===u.team||!visible(v))continue
      const n=dist(u,v)+(v.speed?0:v.kind==='tower'?1:7)
      if(n<best){best=n;target=v}
    }
  }
  if(target){
    u.yaw=dir(u,target)
    if(!u.fire&&!u.reload){
      const at={x:target.x,y:target.h*.65,z:target.z}
      shoot(s,u,target,at)
    }
  }
  if(!u.speed)return
  if(u.kind==='engineer'&&!u.q&&s.units.some(v=>v.team===u.team&&v.hp<v.max*.55&&dist(u,v)<10))ability(s,u)
  if(target&&(u.focus===target||!u.dest||u.sent||u.defendUntil>s.t))return
  if(!u.dest)return
  if(u.focus&&dist(u.dest,u.focus)>5){u.dest=spot(u.focus.x,u.focus.z);u.path=route(s,u,u.dest)}
  if(!u.path.length){u.dest=null;return}
  // A convoy can share a tangent waypoint. Skip it as soon as the next leg is clear.
  if(u.path.length>1&&clear(u,u.path[1],s.blocks,u.r))u.path.shift()
  if(u.travel>=1.35){
    if(u.checkpoint&&dist(u,u.checkpoint)<1){
      if(!u.focus&&dist(u,u.dest)<5){u.dest=null;u.path=[];return}
      u.path=route(s,u,u.dest)
      u.yieldUntil=s.t+.95
    }
    u.travel=0
    u.checkpoint=spot(u.x,u.z)
  }
  const next=u.path[0],d=dist(u,next)
  if(d<(u.path.length>1?u.r*.72+.42:.45)){u.path.shift();return}
  if(!target)u.yaw=dir(u,next)
  const step=Math.min(d,u.speed*(u.kind==='tank'?.8:.68)*dt)
  u.x+=(next.x-u.x)*step/d;u.z+=(next.z-u.z)*step/d
  u.walk+=step
  u.travel+=dt

}
export function tick(s,dt){
  if(s.over!==null)return
  s.t+=dt
  s.grenade=Math.max(0,s.grenade-dt);s.strike=Math.max(0,s.strike-dt)
  s.units=s.units.filter(live)
  economy(s,dt)
  for(const shot of [...s.shots]){
    shot.time-=dt
    if(shot.time>0)continue
    s.shots.splice(s.shots.indexOf(shot),1)
    const radius=shot.air?11:6.5
    emit(s,'blast',shot.at)
    for(const u of s.units){
      const d=Math.max(0,dist(shot.at,u)-u.r)
      if(d<radius)hurt(s,u,(shot.air?410:200)*(1-.78*d/radius),shot.from)
    }
  }
  for(const u of s.units){
    if(!live(u))continue
    for(const k of ['buff','q','fire','flash'])u[k]=Math.max(0,u[k]-dt)
    if(u.reload&&(u.reload=Math.max(0,u.reload-dt))===0)u.ammo=u.clip
    if(u!==s.player)agent(s,u,dt)
    if(!u.speed)continue
    for(const v of s.units){
      if(v===u||!v.speed||!live(v)||(u.kind==='drone')!==(v.kind==='drone'))continue
      const d=dist(u,v),sep=u.r+v.r+.35
      if(d<sep){
        const sharing=u.dest&&v.team===u.team
        const factor=sharing?(u.yieldUntil>s.t?.08:u.id<v.id?.25:.8):1
        const push=(sep-d)*Math.min(.5,dt*6)*factor
        u.x+=d?(u.x-v.x)/d*push:(u.id<v.id?push:-push)
        u.z+=d?(u.z-v.z)/d*push:0
      }
    }
    slide(u,s.blocks)
  }
  if(s.t>=480&&s.over===null){
    s.over=building(s,0,'hq')?.hp>building(s,1,'hq')?.hp?0:1
    emit(s,s.over?'defeat':'victory',building(s,0,'hq'))
  }
}
