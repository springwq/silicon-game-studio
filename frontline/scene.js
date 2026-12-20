import * as T from 'three'
import {raster} from './raster.js'
import {world} from './world.js'
import {model} from './models.js'
import {weapon} from './gun.js'
import {rocks,live,isHidden,dist} from './rules.js'

const v=(x=0,y=0,z=0)=>new T.Vector3(x,y,z)
export const blue='#43eaff',red='#ff5436',gold='#ffd273'
export const reduced=matchMedia('(prefers-reduced-motion: reduce)').matches
const flat=(color,opacity=1)=>new T.MeshBasicMaterial({color,transparent:opacity<1,opacity,depthWrite:opacity===1})
const cube=new T.BoxGeometry(1,1,1)
const particle=new T.IcosahedronGeometry(1,0)
const ring=new T.RingGeometry(.93,1,48).rotateX(-Math.PI/2)
const shape=(geometry,material,parent)=>{const mesh=new T.Mesh(geometry,material);parent.add(mesh);return mesh}
export function visuals(canvas){
 const context=canvas.getContext('webgl2',{antialias:true,powerPreference:'high-performance'})
 const renderer=context?new T.WebGLRenderer({canvas,context,antialias:true}):raster(canvas)
 canvas.dataset.render=context?'webgl2':'cpu'
 renderer.shadowMap.enabled=true
 renderer.shadowMap.type=T.PCFShadowMap
 const scene=new T.Scene(),overview=new T.OrthographicCamera(-70,70,48,-48,.08,500)
 const eye=new T.PerspectiveCamera(70,1,.08,500),intro=new T.PerspectiveCamera(52,1,.08,500)
 const gunCam=new T.PerspectiveCamera(70,1,.025,20),hands=new T.Scene()
 hands.add(new T.HemisphereLight(0xfff5dd,0x9294ae,2.1))
 const sun=new T.DirectionalLight(0xffddab,2.3);sun.position.set(-4,6,-2);hands.add(sun)
 const update=world(scene,rocks)
 const template=new Map(),guns=new Map(),pieces=new Map(),fx=[],poles=[],flags=[]
 const aim=new T.Raycaster(),ground=new T.Plane(v(0,1,0),0)
 let cam=intro,gun,fade=0,kick=0,aspect=1
 const glide=new T.PerspectiveCamera(65,1,.06,500)
 const origin=v(),fromRotation=new T.Quaternion()
 const haze=document.createElement('canvas')
 haze.width=haze.height=128
 const ctx=haze.getContext('2d')
 const gradient=ctx.createRadialGradient(64,64,0,64,64,64)
 for(const [stop,opacity] of [[0,1],[.23,.92],[.52,.48],[1,0]])gradient.addColorStop(stop,'rgba(255,255,255,'+opacity+')')
 ctx.fillStyle=gradient;ctx.fillRect(0,0,128,128)
 const plume=new T.CanvasTexture(haze)
 const ember=new T.SpriteMaterial({map:plume,color:0xff8624,blending:T.AdditiveBlending,depthWrite:false})
 const smoke=new T.SpriteMaterial({map:plume,color:0x30314b,opacity:.63,transparent:true,depthWrite:false})
 const flare=new T.SpriteMaterial({map:plume,color:0xffcb67,blending:T.AdditiveBlending,depthWrite:false})
 const puff=(mat,point,r,life,vel)=>{
   if(!context)return
   const sprite=new T.Sprite(mat);sprite.position.copy(point);sprite.scale.setScalar(r);scene.add(sprite);add(sprite,life,vel)
 }
 const mats=new Map()
 function paint(color,alpha=1){
   const key=color+'-'+alpha
   if(!mats.has(key))mats.set(key,flat(color,alpha))
   return mats.get(key)
 }
 function clone(kind,team){
   const id=kind+team
   if(!template.has(id)){
     const root=model(kind,team)
     root.traverse(c=>{if(c.isMesh)c.castShadow=c.receiveShadow=true})
     template.set(id,root)
   }
   return template.get(id).clone()
 }
 for(const sign of [-1,1]){
   const pole=new T.Group();pole.position.set(22*sign,0,0);scene.add(pole)
   const flag=shape(ring,paint(gold),pole);flag.scale.setScalar(6);flag.position.y=.08
   const inner=shape(ring,paint(gold),pole);inner.scale.setScalar(1.55);inner.position.y=.09
   const shard=shape(new T.OctahedronGeometry(.9),paint(gold),pole);shard.position.y=2;shard.scale.y=1.6
   poles.push({flag,inner,shard})
 }
 function size(){
   aspect=innerWidth/innerHeight
   renderer.setPixelRatio(Math.min(1.5,devicePixelRatio))
   renderer.setSize(innerWidth,innerHeight,false)
   for(const c of [intro,eye,gunCam,glide]){c.aspect=aspect;c.updateProjectionMatrix()}
 }
 size()
 function camera(s,state,time,dt){
   const u=s.player

   if(state.menu){
     cam=intro
     const wave=reduced?0:Math.sin(time*.18)
     cam.position.set(4.7+wave*.52,1.54+wave*.1,9.85)
     cam.lookAt(-.56,1.74,1.8)
   }else if(u){
     cam=eye
     const bob=reduced?0:Math.sin(u.walk*2.5)*.046
     cam.position.set(u.x,(u.kind==='drone'?4:u.kind==='tank'?2.38:u.h*.86)+bob+u.rise,u.z)
     cam.rotation.order='YXZ'
     cam.rotation.set(state.pitch+kick*.04,-u.yaw,0)
     cam.fov=T.MathUtils.damp(cam.fov,state.zoom?40:70,18,dt)
     cam.updateProjectionMatrix()
     if(!guns.has(u.kind))guns.set(u.kind,weapon(u.kind,0))
     if(gun!==guns.get(u.kind)){if(gun)hands.remove(gun);gun=guns.get(u.kind);hands.add(gun)}
     const ads=state.zoom&&u.kind==='assault'
     const drop=u.reload?Math.sin(Math.min(1,u.reload/1.55)*Math.PI):0
     gun.position.lerp(v(ads?-.21:0,(ads?.06:0)+bob*.28-drop*.14,kick*.075),1-Math.exp(-dt*22))
     const spin=gun.getObjectByName('spin')
     if(spin&&u.fire)spin.rotation.z+=dt*13
     gun.rotation.set(kick*.075,ads?-.117:0,-drop*.8)
   }else{
     cam=overview
     const {x,z,scale}=state.look
     cam.left=-scale*aspect;cam.right=scale*aspect;cam.top=scale;cam.bottom=-scale
     cam.position.set(x,129,z+78);cam.lookAt(x,0,z);cam.updateProjectionMatrix()
   }
   cam.updateMatrixWorld()
 }
 function project(x,y,z){
    const pos=v(x,y,z).project(cam)
    return {x:innerWidth*(pos.x+1)/2,y:innerHeight*(1-pos.y)/2,inside:pos.z<1&&pos.z>-1&&Math.abs(pos.x)<1.12&&Math.abs(pos.y)<1.12}
 }
 function floor(x,y){
   aim.setFromCamera({x:x/innerWidth*2-1,y:1-y/innerHeight*2},cam)
   return aim.ray.intersectPlane(ground,v())
 }
 function trace(s){
   const ray=aim.ray
   aim.setFromCamera({x:0,y:0},eye)
   let end=ray.intersectPlane(ground,v())||ray.at(140,v()),target,crit=false
   let best=Math.min(140,end.distanceTo(eye.position))
   for(const b of [...rocks,...s.units]){
     if(b===s.player||b.hp<=0)continue
     const d=b.kind==='drone'?3.2:0
     const height=b.h+ (b.rise||0)
     const hit=ray.intersectBox(new T.Box3(v(b.x-b.r,d,b.z-b.r),v(b.x+b.r,height,b.z+b.r)),v())
     if(hit&&hit.distanceTo(eye.position)<best){
       best=hit.distanceTo(eye.position);end=hit;target=b.team===1?b:null
       crit=!!(target?.speed&&hit.y>height*.78&&target.r<.8)
     }
   }
   return {at:end,target,crit}
 }
 function add(mesh,life,vel,gravity=0){
   fx.push({mesh,life,max:life,vel,gravity,scale:mesh.scale.clone()})
   if(fx.length>150)scene.remove(fx.shift().mesh)
 }
 function boom(p,r=1){
   const at=v(p.x,p.y??1.35,p.z)
   const burst=shape(particle,paint('#fff8c4'),scene);burst.position.copy(at);burst.scale.setScalar(.9*r)
   add(burst,.19)
   puff(flare,at,7.6*r,.41,v(0,1,0))
   const wave=shape(ring,paint('#ffb658',.48),scene);wave.position.set(p.x,.24,p.z)
   wave.scale.setScalar(r*3.6);add(wave,.44)
   for(let i=0;i<(reduced?5:16);i++){
     const d=Math.random()*Math.PI*2
     const vel=v(Math.cos(d)*5,Math.random()*10,Math.sin(d)*5)
     if(i%2===0){
       const pt=at.clone().addScaledVector(vel,r*.075)
       puff(smoke,pt,r*(1.7+Math.random()),1.5+Math.random()*.56,vel.clone().multiplyScalar(.52))
       puff(ember,pt,3.1*r,.48+Math.random()*.57,vel.clone().multiplyScalar(.42))
     }
     const m=shape(cube,paint(i%3?'#ffbd49':'#394556'),scene)
     m.position.copy(at);m.scale.set(.08*r,.064*r,.36*r);m.lookAt(at.clone().add(vel))
     add(m,.32+Math.random()*.67,vel.multiplyScalar(1.35),21)
   }
 }
 function event(s,e){
   if(e.type==='shot'){
     const a=e.u
     const nozzle=(a===s.player?gun:pieces.get(a))?.getObjectByName('muzzle')
     const start=nozzle?nozzle.getWorldPosition(v()):v(a.x,a.h*.72,a.z)
     if(a===s.player)start.applyQuaternion(eye.quaternion).add(eye.position)
     const end=v(e.v.x,e.v.y,e.v.z)
     const line=shape(cube,paint(a.team?'#ff6731':'#c6faff'),scene)
     line.position.lerpVectors(start,end,.5);line.lookAt(end)
     const w=a.kind==='tank'?.13:a===s.player?.018:.056
     line.scale.set(w,w,start.distanceTo(end));add(line,.086)
     const flash=shape(particle,paint('#ffe898'),scene);flash.position.copy(start);flash.scale.setScalar(a===s.player?.069:.37);add(flash,.072)
     puff(flare,start,a===s.player?.34:1.6,.095)
     if(a===s.player)kick=reduced?0:1
     if(a.kind==='tank')boom(end,.46)
     else{
       const spark=shape(particle,paint('#ffbc6e'),scene);spark.position.copy(end);spark.scale.setScalar(.2);add(spark,.15)
     }
   }
   if(e.type==='blast')boom(e.u,e.u.slot?2.7:e.u.speed?1:2)
   if(e.type==='switch'){
     fade=reduced?0:.47
     origin.copy(cam.position)
     fromRotation.copy(cam.quaternion)
   }
 }
 function draw(s,state,t,dt){
   if(state.menu)return 0
   camera(s,state,t,dt)
   kick=Math.max(0,kick-dt*7);fade=Math.max(0,fade-dt)
   for(const [u,root] of pieces)if(!live(u)||!s.units.includes(u)){scene.remove(root);pieces.delete(u)}
   for(const u of s.units){
     if(!live(u))continue
     let root=pieces.get(u)
     if(!root){
       root=clone(u.kind,u.team);scene.add(root);pieces.set(u,root)
       root.userData.parts=['legL','legR','turret','scarf'].map(n=>root.getObjectByName(n))
       root.userData.parts.forEach(p=>{if(p)p.userData.rest=p.rotation.x})
     }
     const [l,r,turret,scarf]=root.userData.parts
     if(scarf){
       scarf.rotation.y=.22*Math.sin(t*4+u.id)
       scarf.rotation.x=.2*Math.sin(t*5+u.walk)
     }
     const moving=u.walk!==root.userData.lastWalk
     root.userData.lastWalk=u.walk
     const stride=moving?Math.sin(u.walk*2.2)*.62:.13
     if(l)l.rotation.x=l.userData.rest+stride
     if(r)r.rotation.x=r.userData.rest-stride
     root.visible=u!==s.player&&(!state.menu||Math.abs(u.z)>13)
     root.position.set(u.x,u.rise+(u.kind==='drone'?3.6+Math.sin(t*3+u.id)*.19:0),u.z)
     if(u.kind==='tower'&&turret){
       turret.rotation.y=-u.yaw
       turret.visible=!s.blackout[u.team]
     }else root.rotation.y=-u.yaw
     if(isHidden(u))root.visible=root.visible&&Math.sin(t*12)>-.6
   }
   poles.forEach(({flag,inner,shard},i)=>{
     const owner=s.posts[i].owner
     flag.material=inner.material=shard.material=paint(owner<0?gold:owner?red:blue)
     shard.rotation.y=t;shard.position.y=2+Math.sin(t*2.4)*.24
   })
   for(const flag of flags)scene.remove(flag)
   flags.length=0
   for(const q of s.shots){
     const m=shape(ring,paint('#ffbf29'),scene);m.position.set(q.at.x,.13,q.at.z)
     m.scale.setScalar((q.air?11:6.5)*(.84+.16*Math.cos(t*22)));flags.push(m)
     const f=q.time/q.total
     const shell=shape(particle,paint('#ffe8a5'),scene)
     shell.scale.setScalar(q.air?.7:.26)
     shell.position.set(q.air?q.at.x:q.at.x*(1-f)+q.from.x*f,q.air?f*56:2*f+6*Math.sin(Math.PI*f),q.air?q.at.z:q.at.z*(1-f)+q.from.z*f);flags.push(shell)
   }
   for(let i=fx.length-1;i>=0;i--){
     const a=fx[i];a.life-=dt
     if(a.life<=0||state.menu){scene.remove(a.mesh);fx.splice(i,1);continue}
     if(a.vel){a.vel.y-=a.gravity*dt;a.mesh.position.addScaledVector(a.vel,dt)}
     if(a.mesh.geometry!==cube){
       const f=a.life/a.max
       a.mesh.scale.copy(a.scale).multiplyScalar(a.mesh.geometry===ring?1-f*f:Math.sqrt(f))
     }
   }
   if(fade>0&&context){
     const f=fade/.47
     // Match the orthographic field width at altitude, then level into the visor.
     const travel=s.player?Math.pow(f,3):1-Math.pow(1-f,3)
     glide.position.lerpVectors(cam.position,origin,travel)
     glide.quaternion.slerpQuaternions(cam.quaternion,fromRotation,f*f*(3-2*f))
     glide.fov=T.MathUtils.lerp(70,2*Math.atan(state.look.scale/151)*180/Math.PI,s.player?f:1-f)
     glide.updateProjectionMatrix();glide.updateMatrixWorld()
     cam=glide
   }
   update?.(reduced?0:t,cam)
   renderer.autoClear=true;renderer.render(scene,cam)
   if(s.player&&!state.menu&&fade<.08){
     renderer.autoClear=false;renderer.clearDepth()
     renderer.render(hands,gunCam)
   }
   return fade
 }
 return {size,project,floor,trace,draw,event,camera}
}
