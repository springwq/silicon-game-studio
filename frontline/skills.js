import * as T from 'three'
import {canopy} from './defense.js'
import {live,repairRadius} from './rules.js'

const mint='#39ffac',ice='#56eaff'
const cross=new Path2D('M-2-7H2V-2H7V2H2V7H-2V2H-7V-2H-2Z')
const crest=new Path2D('M0-10L9-7V0Q8 6 0 11Q-8 6-9 0V-7Z')
const plate=new Path2D('M0-133L15-118L15-54L34-32L34 32L15 54L15 118L0 133Z')
const segment=new Path2D('M3-9L11-5V8L3 4Z')

// Keep the centre of the visor clear. Each illuminated pair of plates
// represents one remaining second of protection.
function visor(g,w,h,seconds,opacity=1){
 const shield=seconds>0,color=shield?ice:mint
 for(const side of [1,-1]){
   g.save()
   g.globalAlpha=opacity
   g.translate(side===1?0:w,h/2)
   const scale=Math.min(1.35,h/780)
   g.scale(side*scale,scale)
   const glow=g.createRadialGradient(0,0,0,0,0,186)
   glow.addColorStop(0,color+'68');glow.addColorStop(1,color+'00')
   g.fillStyle=glow;g.fillRect(0,-186,186,372)
   g.fillStyle='#071b32cd';g.fill(plate)
   g.lineWidth=2;g.strokeStyle=color;g.stroke(plate)
   g.shadowBlur=6;g.shadowColor=color
   g.save();g.translate(16,0)
   if(shield){
     g.stroke(crest)
     g.scale(.62,.62);g.fillStyle=color;g.fill(crest)
   }else{
     g.scale(1.55,1.55);g.fillStyle=color;g.fill(cross)
   }
   g.restore()
   g.shadowBlur=0
   for(let i=0;i<6;i++){
     const y=i<3?103-i*20:-3-i*20
     g.fillStyle=shield&&i>=seconds?'#214661':color
     if(shield){
       g.save();g.translate(0,y);g.fill(segment);g.restore()
     }else{
       g.fillRect(4,y-1.5,7,3)
     }
   }
   g.restore()
 }
}

function healed(g,x,y,color){
 g.save();g.translate(x,y)
 g.strokeStyle='#071e2b';g.lineWidth=4;g.stroke(cross)
 g.fillStyle=color;g.fill(cross);g.restore()
}

export function skillEffects(scene,webgl,reduced,project,exposed){
 const waves=[],guards=new Map()
 const material=color=>new T.MeshBasicMaterial({color})
 const disc=(inner,outer)=>new T.RingGeometry(inner,outer,80).rotateX(-Math.PI/2)
 const front=disc(.965,1),echo=disc(.876,.89),rim=disc(.8,1)
 const friendly=material(mint),enemy=material('#ff7157'),light=material('#ddfff8'),armor=material(ice)
 const template=new T.Group()
 template.add(new T.Mesh(rim,armor))
 if(webgl){
   const dome=canopy(ice)
   dome.scale.set(1,1.68,1)
   template.add(dome)
 }else{
   // Open ribs use depth-tested opaque geometry in the software rasterizer.
   const arch=new T.TorusGeometry(1,.023,4,22,Math.PI)
   for(let i=0;i<3;i++){
     const rib=new T.Mesh(arch,armor)
     rib.scale.y=1.68;rib.rotation.y=i*Math.PI/3
     template.add(rib)
   }
 }
 function event(s,{type,u,value}){
   if(type!=='skill'||u.kind!=='engineer')return
   const root=new T.Group()
   root.add(new T.Mesh(front,u.team?enemy:friendly),new T.Mesh(echo,light))
   root.position.set(u.x,.16,u.z)
   scene.add(root)
   waves.push({root,owner:u,targets:value,start:s.t})
 }
 function clear(){
   for(const w of waves)scene.remove(w.root)
   for(const shell of guards.values())scene.remove(shell)
   waves.length=0;guards.clear()
 }
 function draw(s){
   for(let i=waves.length-1;i>=0;i--){
     const {root,start}=waves[i],age=s.t-start
     if(age>=1.35){scene.remove(root);waves.splice(i,1);continue}
     // The effect expands from the cast location, even if the caster runs on.
     const t=reduced?1:Math.min(1,age/.72)
     root.scale.setScalar(repairRadius*t*(2-t))
   }
   for(const [u,shell] of guards){
     if(live(u)&&u.buff>0)continue
     scene.remove(shell);guards.delete(u)
   }
   if(webgl)template.children[1].material.uniforms.time.value=reduced?0:s.t
   for(const u of s.units){
     if(u.kind!=='heavy'||!live(u)||!u.buff)continue
     if(!guards.has(u)){
       const shell=template.clone()
       guards.set(u,shell);scene.add(shell)
     }
     const shell=guards.get(u)
     shell.visible=u!==s.player
     shell.position.set(u.x,u.rise+.13,u.z)
     shell.scale.setScalar(s.player?1.65:2.45)
   }
 }
 function overlay(g,s,w,h){
   const player=s.player
   const shield=player?.kind==='heavy'&&player.buff>0
   if(shield)visor(g,w,h,player.buff)
   for(const {owner,targets,start} of waves){
     const age=s.t-start
     if(player&&(player===owner||targets.includes(player))&&age<.9){
       if(shield){
         healed(g,59,h/2,mint);healed(g,w-59,h/2,mint)
       }else visor(g,w,h,0,reduced?1:Math.min(1,(.9-age)*3))
     }
     for(const u of targets){
       if(!live(u)||u===player||player&&(Math.hypot(u.x-player.x,u.z-player.z)>28||!exposed(s,u)))continue
       const p=project(u.x,u.h+u.rise+.45,u.z)
       if(!p.inside)continue
       const x=p.x+18,y=p.y-6-(reduced?0:age*11)
       if(player&&Math.hypot(x-w/2,y-h/2)<52)continue
       healed(g,x,y,owner.team?'#ff7157':mint)
     }
   }
 }
 return {event,draw,overlay,clear}
}
